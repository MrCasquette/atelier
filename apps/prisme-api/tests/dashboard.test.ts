import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { db, eq } from '@repo/db';
import { site } from '@repo/identity';
import { invalidateRegistryCache, syncRegistry } from '@repo/pages';
import { page } from '@repo/pages/schema';
import { migrate, type OwnerSession, requireDisposableDb, signInAsOwner } from './harness';

// L'accueil de l'administration. La base est partagée entre les fichiers de test : les comptes de
// pages et de médias s'y lisent en écart, jamais en valeur absolue. Le registre, lui, est poussé ici.

const EMAIL = 'test-dashboard-probe@prisme.invalid';
const SLUG = `accueil-${crypto.randomUUID().slice(0, 8)}`;

let session: OwnerSession;

type Dashboard = {
  siteUrl: string | null;
  counts: { pages: number; media: number | null; blocks: number; components: number };
};

async function readDashboard(): Promise<Dashboard> {
  const response = await fetch(`${session.baseUrl}/dashboard`, { headers: { cookie: session.cookie } });
  expect(response.status).toBe(200);
  const body: unknown = await response.json();
  if (typeof body !== 'object' || body === null || !('counts' in body) || !('siteUrl' in body)) {
    throw new Error('corps inattendu');
  }
  const { counts, siteUrl } = body;
  if (typeof counts !== 'object' || counts === null) throw new Error('comptes inattendus');
  if (!('pages' in counts) || typeof counts.pages !== 'number') throw new Error('pages inattendu');
  if (!('media' in counts) || (typeof counts.media !== 'number' && counts.media !== null)) throw new Error('media inattendu');
  if (!('blocks' in counts) || typeof counts.blocks !== 'number') throw new Error('blocks inattendu');
  if (!('components' in counts) || typeof counts.components !== 'number') throw new Error('components inattendu');
  if (typeof siteUrl !== 'string' && siteUrl !== null) throw new Error('siteUrl inattendu');
  return {
    siteUrl,
    counts: { pages: counts.pages, media: counts.media, blocks: counts.blocks, components: counts.components },
  };
}

beforeAll(async () => {
  requireDisposableDb();
  await migrate();
  session = await signInAsOwner(EMAIL);

  const pushed = await syncRegistry(
    {
      version: 1,
      components: { carte: { name: 'carte', fields: [{ name: 'titre', kind: 'text' }] } },
      sections: {
        hero: { name: 'hero', fields: [{ name: 'titre', kind: 'text' }] },
        grille: { name: 'grille', fields: [{ name: 'cartes', kind: 'list', of: 'carte' }] },
      },
    },
    [],
  );
  if (pushed.outcome !== 'synced') throw new Error(`registre refusé : ${pushed.outcome}`);
  invalidateRegistryCache();
});

afterAll(async () => {
  await db.delete(page).where(eq(page.slug, SLUG));
  await db.delete(site);
  await session?.stop();
});

describe('l’accueil de l’administration', () => {
  it('compte les blocs et les composants déclarés au registre', async () => {
    const { counts } = await readDashboard();
    expect(counts.blocks).toBe(2);
    expect(counts.components).toBe(1);
  });

  it('compte les pages, brouillons compris, et les médias pour qui lit la médiathèque', async () => {
    const before = await readDashboard();
    await db.insert(page).values({ slug: SLUG, title: 'Accueil', status: 'draft' });
    const after = await readDashboard();

    expect(after.counts.pages).toBe(before.counts.pages + 1);
    expect(after.counts.media).toEqual(expect.any(Number));
  });

  it('rend l’adresse du site, ou rien tant qu’elle n’est pas renseignée', async () => {
    await db.delete(site);
    expect((await readDashboard()).siteUrl).toBeNull();

    await db.insert(site).values({ name: 'Atelier', url: 'https://atelier.example' });
    expect((await readDashboard()).siteUrl).toBe('https://atelier.example');
  });

  it('est réservé à l’administration', async () => {
    const response = await fetch(`${session.baseUrl}/dashboard`);
    expect(response.status).toBe(403);
  });
});
