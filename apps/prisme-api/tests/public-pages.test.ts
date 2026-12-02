import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { db, eq } from '@repo/db';
import { legalEntity, site } from '@repo/identity';
import { invalidateRegistryCache, syncRegistry } from '@repo/pages';
import { page, section } from '@repo/pages/schema';
import { migrate, type OwnerSession, requireDisposableDb, signInAsOwner } from './harness';

// La lecture PUBLIQUE des pages de Prisme, sur un vrai serveur et sans aucune connexion : qui voit
// quoi, et la substitution des variables d'une mention légale (ADR-0035). Le détail du mécanisme est
// éprouvé côté Échoppe ; ici on prouve que Prisme l'a relié à SON identité.

const EMAIL = 'test-public-probe@prisme.invalid';
const SUFFIX = crypto.randomUUID().slice(0, 8);
const PUBLISHED = `mentions-${SUFFIX}`;
const DRAFT = `brouillon-${SUFFIX}`;

let session: OwnerSession;

const anonymous = (path: string) => fetch(`${session.baseUrl}${path}`);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Le `data` de la première section de la page publiée à cette adresse. */
async function dataAt(slug: string): Promise<Record<string, unknown>> {
  const response = await anonymous(`/pages/by-slug/${slug}`);
  expect(response.status).toBe(200);
  const body: unknown = await response.json();
  if (!isRecord(body) || !Array.isArray(body.sections)) throw new Error('page inattendue');
  const first: unknown = body.sections[0];
  if (!isRecord(first) || !isRecord(first.data)) throw new Error('section inattendue');
  return first.data;
}

async function publishWith(slug: string, data: Record<string, unknown>): Promise<void> {
  const [created] = await db
    .insert(page)
    .values({ slug, title: 'Mentions légales', status: 'published' })
    .returning();
  if (!created) throw new Error('page non créée');
  await db.insert(section).values({ page: created.id, type: 'legal', sort: 0, data });
}

beforeAll(async () => {
  requireDisposableDb();
  await migrate();
  session = await signInAsOwner(EMAIL);

  // `siren` reste VIDE : c'est le cas « variable non renseignée ».
  await db.delete(legalEntity);
  await db.delete(site);
  await db.insert(site).values({ name: 'Atelier *Étoile*', publicEmail: 'bonjour@atelier.test' });
  await db.insert(legalEntity).values({ name: 'Atelier [Étoile] SASU', city: 'Nantes' });

  const pushed = await syncRegistry(
    {
      version: 1,
      components: {},
      sections: {
        legal: {
          name: 'legal',
          fields: [
            { name: 'titre', kind: 'text' },
            { name: 'corps', kind: 'richText' },
          ],
        },
      },
    },
    [],
  );
  if (pushed.outcome !== 'synced') throw new Error(`registre refusé : ${pushed.outcome}`);
  invalidateRegistryCache();

  await publishWith(PUBLISHED, {
    titre: 'Mentions légales de {{ site.name }}',
    corps: 'Éditeur : {{ legal.name }}, à {{ legal.city }}. SIREN {{ legal.siren }}.',
  });

  const [draft] = await db
    .insert(page)
    .values({ slug: DRAFT, title: 'Brouillon', status: 'draft' })
    .returning();
  if (!draft) throw new Error('brouillon non créé');
  await db.insert(section).values({ page: draft.id, type: 'legal', sort: 0, data: { titre: 'secret' } });
});

afterAll(async () => {
  await db.delete(page).where(eq(page.slug, PUBLISHED));
  await db.delete(page).where(eq(page.slug, DRAFT));
  await syncRegistry({ version: 1, sections: {}, components: {} }, []);
  invalidateRegistryCache();
  await db.delete(legalEntity);
  await db.delete(site);
  await session?.stop();
});

describe('qui voit quelles pages', () => {
  it('ne liste que les pages publiées, sans connexion', async () => {
    const response = await anonymous('/pages');
    expect(response.status).toBe(200);
    const slugs = JSON.stringify(await response.json());
    expect(slugs).toContain(PUBLISHED);
    expect(slugs).not.toContain(DRAFT);
  });

  it('rend un brouillon introuvable — il n’existe pas pour un visiteur', async () => {
    expect((await anonymous(`/pages/by-slug/${DRAFT}`)).status).toBe(404);
  });

  it('rend introuvable une adresse inconnue', async () => {
    expect((await anonymous('/pages/by-slug/nexiste-pas')).status).toBe(404);
  });
});

describe('la substitution des variables, depuis l’identité de Prisme', () => {
  it('résout dans un champ texte, sans échapper', async () => {
    expect((await dataAt(PUBLISHED)).titre).toBe('Mentions légales de Atelier *Étoile*');
  });

  it('échappe la valeur dans un texte enrichi, pour qu’elle ne fabrique pas de balisage', async () => {
    expect((await dataAt(PUBLISHED)).corps).toContain('Éditeur : Atelier \\[Étoile\\] SASU, à Nantes.');
  });

  it('laisse le littéral d’une variable non renseignée — jamais un trou blanc', async () => {
    expect((await dataAt(PUBLISHED)).corps).toContain('SIREN {{ legal.siren }}.');
  });

  it('se met à jour avec l’identité : la mention ne se périme pas', async () => {
    await db.update(legalEntity).set({ city: 'Lyon' });
    expect((await dataAt(PUBLISHED)).corps).toContain('à Lyon.');
  });
});

describe('substituer, jamais évaluer', () => {
  it.each(['{{ 1 + 1 }}', '{{ legal.name | upper }}', '{{ constructor.constructor("return 1")() }}'])(
    'laisse %s intact',
    async (raw) => {
      const slug = `expr-${crypto.randomUUID().slice(0, 8)}`;
      await publishWith(slug, { titre: raw });
      expect((await dataAt(slug)).titre).toBe(raw);
      await db.delete(page).where(eq(page.slug, slug));
    },
  );
});
