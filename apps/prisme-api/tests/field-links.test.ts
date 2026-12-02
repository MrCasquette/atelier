import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { db, eq, inArray } from '@repo/db';
import { media } from '@repo/assets';
import { legalEntity, site } from '@repo/identity';
import { invalidateRegistryCache, syncRegistry } from '@repo/pages';
import { page } from '@repo/pages/schema';
import { migrate, type OwnerSession, requireDisposableDb, signInAsOwner } from './harness';

// Un champ image désigne une image de la médiathèque — dans un bloc comme pour le logo du site —, et
// un champ lien une entité existante de sa cible. L'écran ne propose que celles-là ; ces tests
// écrivent par l'API, sans lui, ce qui est le seul cas où le contrôle sert. Le type contrôlé est celui que l'envoi a lu dans le contenu du fichier : les
// médias sont donc insérés directement, avec le type qu'ils auraient reçu.

const EMAIL = 'test-field-links-probe@prisme.invalid';
const SLUG = `galerie-${crypto.randomUUID().slice(0, 8)}`;
const UNKNOWN = '00000000-0000-4000-8000-0000000000ff';

let session: OwnerSession;
let pageId = '';
let imageId = '';
let pdfId = '';

const call = (path: string, method: string, body: unknown) =>
  fetch(`${session.baseUrl}${path}`, {
    method,
    headers: { 'content-type': 'application/json', cookie: session.cookie },
    body: JSON.stringify(body),
  });

const putSections = (data: Record<string, unknown>) =>
  call(`/content/pages/${pageId}/sections`, 'PUT', [{ type: 'galerie', data }]);

async function refusedPaths(response: Response): Promise<unknown> {
  expect(response.status).toBe(422);
  const body: unknown = await response.json();
  if (typeof body !== 'object' || body === null || !('fault' in body)) throw new Error('corps inattendu');
  const { fault } = body;
  if (typeof fault !== 'object' || fault === null || !('details' in fault)) throw new Error('faute inattendue');
  return fault.details;
}

async function insertMedia(name: string, mimeType: string): Promise<string> {
  const [row] = await db
    .insert(media)
    .values({ filenameDisk: `${crypto.randomUUID()}.bin`, filenameOriginal: name, mimeType, size: 10 })
    .returning();
  if (!row) throw new Error('média non créé');
  return row.id;
}

beforeAll(async () => {
  requireDisposableDb();
  await migrate();
  session = await signInAsOwner(EMAIL);

  const pushed = await syncRegistry(
    {
      version: 1,
      components: { carte: { name: 'carte', fields: [{ name: 'visuel', kind: 'image' }] } },
      sections: {
        galerie: {
          name: 'galerie',
          fields: [
            { name: 'photo', kind: 'image' },
            { name: 'cartes', kind: 'list', of: 'carte' },
            { name: 'suite', kind: 'ref', to: 'page' },
          ],
        },
      },
    },
    ['page'],
  );
  if (pushed.outcome !== 'synced') throw new Error(`registre refusé : ${pushed.outcome}`);
  invalidateRegistryCache();

  const [created] = await db.insert(page).values({ slug: SLUG, title: 'Galerie' }).returning();
  if (!created) throw new Error('page non créée');
  pageId = created.id;
  imageId = await insertMedia('photo.png', 'image/png');
  pdfId = await insertMedia('cgv.pdf', 'application/pdf');
});

afterAll(async () => {
  await db.delete(page).where(eq(page.slug, SLUG));
  await db.delete(legalEntity);
  await db.delete(site);
  await db.delete(media).where(inArray(media.id, [imageId, pdfId].filter(Boolean)));
  await session?.stop();
});

describe('un champ image de bloc', () => {
  it('accepte une image de la médiathèque, à toute profondeur', async () => {
    const response = await putSections({ photo: imageId, cartes: [{ visuel: imageId }] });
    expect(response.status).toBe(200);
  });

  it('accepte un champ image laissé vide', async () => {
    expect((await putSections({ cartes: [{}] })).status).toBe(200);
  });

  it('refuse un PDF et un identifiant inconnu, chacun à son chemin', async () => {
    const details = await refusedPaths(await putSections({ photo: pdfId, cartes: [{ visuel: imageId }, { visuel: UNKNOWN }] }));
    expect(details).toEqual([
      { path: '/0/photo', reason: 'not_allowed' },
      { path: '/0/cartes/1/visuel', reason: 'not_allowed' },
    ]);
  });
});

describe('un champ lien de bloc', () => {
  it('accepte une page qui existe', async () => {
    expect((await putSections({ suite: pageId })).status).toBe(200);
  });

  it('refuse une page qui n’existe pas, au chemin du champ', async () => {
    const details = await refusedPaths(await putSections({ suite: UNKNOWN }));
    expect(details).toEqual([{ path: '/0/suite', reason: 'not_allowed' }]);
  });

  it('rend les refus d’images et de liens dans l’ordre de la page', async () => {
    const details = await refusedPaths(await putSections({ photo: UNKNOWN, suite: UNKNOWN }));
    expect(details).toEqual([
      { path: '/0/photo', reason: 'not_allowed' },
      { path: '/0/suite', reason: 'not_allowed' },
    ]);
  });
});

describe('le logo du site', () => {
  it('accepte une image', async () => {
    const response = await call('/identity', 'PUT', { site: { name: 'Atelier', logo: imageId } });
    expect(response.status).toBe(200);
  });

  it('refuse un PDF, et un identifiant inconnu sans erreur serveur', async () => {
    for (const logo of [pdfId, UNKNOWN]) {
      const details = await refusedPaths(await call('/identity', 'PUT', { site: { name: 'Atelier', logo } }));
      expect(details).toEqual([{ path: '/site/logo', reason: 'not_allowed' }]);
    }
  });

  it('se retire', async () => {
    const response = await call('/identity', 'PUT', { site: { name: 'Atelier', logo: null } });
    expect(response.status).toBe(200);
  });
});
