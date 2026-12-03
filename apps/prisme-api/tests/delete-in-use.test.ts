import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { db, inArray } from '@repo/db';
import { media } from '@repo/assets';
import { invalidateRegistryCache, syncRegistry } from '@repo/pages';
import { page } from '@repo/pages/schema';
import { migrate, type OwnerSession, requireDisposableDb, signInAsOwner } from './harness';

// Ce qu'un bloc de page désigne ne se supprime pas : une image qu'il affiche, une page vers laquelle
// il renvoie. Refus simple — on retire le lien d'abord ; le remplacer partout où il sert est un
// autre outil. Les médias sont insérés directement, avec le type qu'un envoi leur aurait donné.

const EMAIL = 'test-delete-in-use-probe@prisme.invalid';
const SUFFIX = crypto.randomUUID().slice(0, 8);

let session: OwnerSession;
const pageIds: Record<'holder' | 'target' | 'loop', string> = { holder: '', target: '', loop: '' };
const mediaIds: string[] = [];

const call = (path: string, method: string, body?: unknown) =>
  fetch(`${session.baseUrl}${path}`, {
    method,
    headers: { 'content-type': 'application/json', cookie: session.cookie },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

const putSections = (pageId: string, data: Record<string, unknown>) =>
  call(`/content/pages/${pageId}/sections`, 'PUT', [{ type: 'carte', data }]);

async function faultOf(response: Response): Promise<unknown> {
  const body: unknown = await response.json();
  if (typeof body !== 'object' || body === null || !('fault' in body)) throw new Error('corps inattendu');
  return body.fault;
}

async function insertImage(name: string): Promise<string> {
  const [row] = await db
    .insert(media)
    .values({ filenameDisk: `${crypto.randomUUID()}.png`, filenameOriginal: name, mimeType: 'image/png', size: 10 })
    .returning();
  if (!row) throw new Error('média non créé');
  mediaIds.push(row.id);
  return row.id;
}

async function insertPage(key: keyof typeof pageIds): Promise<void> {
  const [row] = await db.insert(page).values({ slug: `${key}-${SUFFIX}`, title: key }).returning();
  if (!row) throw new Error('page non créée');
  pageIds[key] = row.id;
}

beforeAll(async () => {
  requireDisposableDb();
  await migrate();
  session = await signInAsOwner(EMAIL);

  const pushed = await syncRegistry(
    {
      version: 1,
      components: {},
      sections: {
        carte: {
          name: 'carte',
          fields: [
            { name: 'visuel', kind: 'image' },
            { name: 'suite', kind: 'ref', to: 'page' },
          ],
        },
      },
    },
    ['page'],
  );
  if (pushed.outcome !== 'synced') throw new Error(`registre refusé : ${pushed.outcome}`);
  invalidateRegistryCache();

  await insertPage('holder');
  await insertPage('target');
  await insertPage('loop');
});

afterAll(async () => {
  await db.delete(page).where(inArray(page.id, Object.values(pageIds).filter(Boolean)));
  if (mediaIds.length > 0) await db.delete(media).where(inArray(media.id, mediaIds));
  await session?.stop();
});

describe('un média qu’une page affiche', () => {
  it('ne se supprime pas seul, et le refus dit pourquoi', async () => {
    const used = await insertImage('employee.png');
    expect((await putSections(pageIds.holder, { visuel: used })).status).toBe(200);

    const response = await call(`/media/${used}`, 'DELETE');
    expect(response.status).toBe(409);
    expect(await faultOf(response)).toEqual({ code: 'in_use', resource: 'media', usedBy: 'page' });
  });

  it('est gardé d’un lot, dont le reste est supprimé', async () => {
    const used = await insertImage('gardee.png');
    const free = await insertImage('libre.png');
    expect((await putSections(pageIds.holder, { visuel: used })).status).toBe(200);

    const response = await call('/media/batch', 'DELETE', { ids: [used, free] });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ deleted: [free], count: 1, inUse: [used] });
  });

  it('se supprime une fois retiré de la page', async () => {
    const used = await insertImage('retiree.png');
    expect((await putSections(pageIds.holder, { visuel: used })).status).toBe(200);
    expect((await putSections(pageIds.holder, {})).status).toBe(200);

    expect((await call(`/media/${used}`, 'DELETE')).status).toBe(200);
  });
});

describe('une page vers laquelle une autre renvoie', () => {
  it('ne se supprime pas, et le refus dit pourquoi', async () => {
    expect((await putSections(pageIds.holder, { suite: pageIds.target })).status).toBe(200);

    const response = await call(`/content/pages/${pageIds.target}`, 'DELETE');
    expect(response.status).toBe(409);
    expect(await faultOf(response)).toEqual({ code: 'in_use', resource: 'page', usedBy: 'page' });
  });

  it('se supprime une fois le lien retiré', async () => {
    expect((await putSections(pageIds.holder, {})).status).toBe(200);
    expect((await call(`/content/pages/${pageIds.target}`, 'DELETE')).status).toBe(200);
  });

  it('n’est pas retenue par ses propres liens vers elle-même', async () => {
    expect((await putSections(pageIds.loop, { suite: pageIds.loop })).status).toBe(200);
    expect((await call(`/content/pages/${pageIds.loop}`, 'DELETE')).status).toBe(200);
  });
});
