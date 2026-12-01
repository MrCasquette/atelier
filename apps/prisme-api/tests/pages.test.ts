import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { db, inArray } from '@repo/db';
import {
  createPage,
  findPublishedPageBySlug,
  listPublishedPages,
  replaceSections,
  syncRegistry,
  updatePage,
  validateSectionData,
} from '@repo/pages';
import { page } from '@repo/pages/schema';
import { migrate, requireDisposableDb } from './harness';

// Ce que `@repo/pages` garantit, éprouvé sur les tables de Prisme : un brouillon ne sort pas, et un
// bloc invalide n'entre pas. Les services seuls — Prisme ne monte pas encore leurs routes.

const SLUGS = ['sonde-brouillon', 'sonde-publiee'];
const ids: Record<string, string> = {};

beforeAll(async () => {
  requireDisposableDb();
  await migrate();

  await syncRegistry(
    {
      version: 1,
      sections: {
        hero: { name: 'hero', fields: [{ name: 'titre', kind: 'text', required: true }] },
      },
      components: {},
    },
    [],
  );

  for (const slug of SLUGS) {
    const created = await createPage({
      slug,
      title: slug,
      status: slug === 'sonde-publiee' ? 'published' : 'draft',
    });
    if (created.outcome !== 'created') throw new Error(`page « ${slug} » non créée`);
    ids[slug] = created.page.id;
  }
});

afterAll(async () => {
  await db.delete(page).where(inArray(page.slug, SLUGS));
  await syncRegistry({ version: 1, sections: {}, components: {} }, []);
});

const publishedSlugs = async () => (await listPublishedPages()).map((row) => row.slug);

describe('la visibilité d’une page', () => {
  it('ne rend un brouillon ni par son slug ni dans la liste', async () => {
    expect(await findPublishedPageBySlug('sonde-brouillon')).toBeNull();
    expect(await publishedSlugs()).not.toContain('sonde-brouillon');
  });

  it('rend une page publiée, sans le nom interne ni le rang de ses blocs', async () => {
    await replaceSections(ids['sonde-publiee'] ?? '', [
      { type: 'hero', name: 'interne', data: { titre: 'premier' } },
      { type: 'hero', data: { titre: 'second' } },
    ]);

    const found = await findPublishedPageBySlug('sonde-publiee');

    expect(await publishedSlugs()).toContain('sonde-publiee');
    expect(found?.sections.map((block) => block.data)).toEqual([
      { titre: 'premier' },
      { titre: 'second' },
    ]);
    expect(Object.keys(found?.sections[0] ?? {}).sort()).toEqual(['data', 'id', 'type']);
  });

  it('retire de la vue une page repassée en brouillon', async () => {
    await updatePage(ids['sonde-publiee'] ?? '', { status: 'draft' });

    expect(await findPublishedPageBySlug('sonde-publiee')).toBeNull();
    expect(await publishedSlugs()).not.toContain('sonde-publiee');

    await updatePage(ids['sonde-publiee'] ?? '', { status: 'published' });
  });
});

describe('la validation d’un bloc', () => {
  it('distingue un type inconnu d’un contenu invalide', async () => {
    expect(await validateSectionData('inconnu', {})).toMatchObject({
      ok: false,
      reason: 'unknown_type',
    });
    expect((await validateSectionData('hero', {})).ok).toBe(false);
    expect((await validateSectionData('hero', { titre: 'ok' })).ok).toBe(true);
  });

  it('laisse les blocs en place quand un seul est refusé, et désigne son rang', async () => {
    const outcome = await replaceSections(ids['sonde-publiee'] ?? '', [
      { type: 'hero', data: { titre: 'nouveau' } },
      { type: 'hero', data: {} },
    ]);

    expect(outcome.outcome).toBe('invalid');
    if (outcome.outcome === 'invalid') expect(outcome.issues[0]?.path).toStartWith('/1');

    const found = await findPublishedPageBySlug('sonde-publiee');
    expect(found?.sections).toHaveLength(2);
    expect(found?.sections[0]?.data).toEqual({ titre: 'premier' });
  });
});
