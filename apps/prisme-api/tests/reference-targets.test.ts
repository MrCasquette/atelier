import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { db, eq } from '@repo/db';
import { page } from '@repo/pages/schema';
import { migrate, type OwnerSession, requireDisposableDb, signInAsOwner } from './harness';

// Ce que le sélecteur de lien de l'administration interroge, monté par Prisme. Le détail du
// mécanisme est éprouvé côté Échoppe, avec ses cibles de commerce ; ici on prouve que Prisme sert
// SON registre — `page`, et rien du commerce.

const EMAIL = 'test-references-probe@prisme.invalid';
const SLUG = `contact-${crypto.randomUUID().slice(0, 8)}`;

let session: OwnerSession;
let pageId = '';

const get = (path: string, signedIn = true) =>
  fetch(`${session.baseUrl}${path}`, { headers: signedIn ? { cookie: session.cookie } : {} });

beforeAll(async () => {
  requireDisposableDb();
  await migrate();
  session = await signInAsOwner(EMAIL);
  const [created] = await db.insert(page).values({ slug: SLUG, title: `Contact ${SLUG}` }).returning();
  if (!created) throw new Error('page non créée');
  pageId = created.id;
});

afterAll(async () => {
  await db.delete(page).where(eq(page.slug, SLUG));
  await session?.stop();
});

describe('les cibles de Prisme', () => {
  it('ne proposent que la page, sans rien du commerce', async () => {
    const response = await get('/content/reference-targets');
    expect(response.status).toBe(200);
    const targets: unknown = await response.json();
    expect(targets).toEqual([{ name: 'page', label: expect.any(String), route: expect.any(String) }]);
  });

  it('trouvent une page par un mot de son titre', async () => {
    const response = await get(`/content/reference-targets/page/options?search=${SLUG}`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([expect.objectContaining({ id: pageId, slug: SLUG })]);
  });

  it('rendent le titre d’un identifiant déjà enregistré', async () => {
    const response = await get(`/content/reference-targets/page/entities?ids=${pageId}`);
    expect(await response.json()).toEqual([expect.objectContaining({ id: pageId, name: `Contact ${SLUG}` })]);
  });

  it('disent qu’une cible inconnue n’existe pas', async () => {
    const response = await get('/content/reference-targets/product/options');
    expect(response.status).toBe(404);
  });

  it('refusent qui n’est pas connecté', async () => {
    expect((await get('/content/reference-targets', false)).status).toBe(403);
  });
});
