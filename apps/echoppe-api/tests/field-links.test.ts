import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { db, inArray } from '@repo/db';
import { invalidateRegistryCache, page, syncRegistry } from '@repo/pages';
import { createAdminSession, ensureCategory, migrate, record, req, requireDisposableDb } from './harness';

// Un champ lien de bloc désigne une entité existante de sa cible — ici une catégorie, cible propre
// au commerce. L'écran ne propose que celles-là ; ces tests écrivent par l'API, sans lui, ce qui est
// le seul cas où le contrôle sert. Les champs image ne sont pas encore contrôlés chez Échoppe : la
// vérification vient de `@repo/assets`, qu'Échoppe n'a pas adopté.
//
// ⚠️ Base JETABLE via `bun run integration echoppe api` uniquement.
requireDisposableDb();

const SLUG = `liens-${crypto.randomUUID().slice(0, 8)}`;
const TARGET_SLUG = `${SLUG}-cible`;
const UNKNOWN = '00000000-0000-4000-8000-0000000000ff';

let adminCookie = '';
let pageId = '';
let categoryId = '';

const putSections = (data: Record<string, unknown>) =>
  req('PUT', `/content/pages/${pageId}/sections`, {
    cookie: adminCookie,
    body: [{ type: 'vitrine', data }],
  });

async function refusedPaths(response: Response): Promise<unknown> {
  expect(response.status).toBe(422);
  return record(record(await response.json()).fault, 'faute').details;
}

beforeAll(async () => {
  await migrate();
  adminCookie = await createAdminSession();
  categoryId = await ensureCategory();

  const pushed = await syncRegistry(
    {
      version: 1,
      components: {},
      sections: {
        vitrine: {
          name: 'vitrine',
          fields: [
            { name: 'rayon', kind: 'ref', to: 'category' },
            { name: 'suite', kind: 'ref', to: 'page' },
          ],
        },
      },
    },
    ['category', 'page'],
  );
  if (pushed.outcome !== 'synced') throw new Error(`registre refusé : ${pushed.outcome}`);
  invalidateRegistryCache();

  const [created] = await db.insert(page).values({ slug: SLUG, title: 'Liens' }).returning();
  if (!created) throw new Error('page non créée');
  pageId = created.id;
});

afterAll(async () => {
  await db.delete(page).where(inArray(page.slug, [SLUG, TARGET_SLUG]));
});

describe('un champ lien de bloc', () => {
  it('accepte une entité qui existe dans sa cible', async () => {
    expect((await putSections({ rayon: categoryId })).status).toBe(200);
  });

  it('refuse une entité inconnue, au chemin du champ', async () => {
    const details = await refusedPaths(await putSections({ rayon: UNKNOWN }));
    expect(details).toEqual([{ path: '/0/rayon', reason: 'not_allowed' }]);
  });
});

// La route de suppression est celle de `@repo/pages` : le refus vaut chez Échoppe comme chez Prisme.
describe('une page vers laquelle une autre renvoie', () => {
  it('ne se supprime pas tant que le lien reste', async () => {
    const [target] = await db.insert(page).values({ slug: TARGET_SLUG, title: 'Cible' }).returning();
    if (!target) throw new Error('page non créée');
    expect((await putSections({ suite: target.id })).status).toBe(200);

    const refused = await req('DELETE', `/content/pages/${target.id}`, { cookie: adminCookie });
    expect(refused.status).toBe(409);
    expect(record(await refused.json()).fault).toEqual({ code: 'in_use', resource: 'page', usedBy: 'page' });

    expect((await putSections({})).status).toBe(200);
    expect((await req('DELETE', `/content/pages/${target.id}`, { cookie: adminCookie })).status).toBe(200);
  });
});
