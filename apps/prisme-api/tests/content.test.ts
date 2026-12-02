import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { db, eq } from '@repo/db';
import { syncRegistry } from '@repo/pages';
import { page } from '@repo/pages/schema';
import { migrate, type OwnerSession, requireDisposableDb, signInAsOwner } from './harness';

// Les routes de contenu de Prisme, sur un vrai serveur : le registre des blocs et les pages. Les
// services sont éprouvés à part (`pages.test.ts`) ; ici on prouve le MONTAGE — chemins, droits et
// codes de statut.

const EMAIL = 'test-content-probe@prisme.invalid';
const SLUG = 'sonde-contenu';

let session: OwnerSession;

const registry = {
  version: 1,
  sections: {
    hero: { name: 'hero', fields: [{ name: 'titre', kind: 'text', required: true }] },
  },
  components: {},
};

const call = (path: string, init: { method?: string; body?: unknown; signedIn?: boolean } = {}) =>
  fetch(`${session.baseUrl}${path}`, {
    method: init.method ?? 'GET',
    headers: {
      'content-type': 'application/json',
      ...(init.signedIn === false ? {} : { cookie: session.cookie }),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });

async function fieldOf(response: Response, key: string): Promise<unknown> {
  const body: unknown = await response.json();
  if (typeof body !== 'object' || body === null) throw new Error(`corps inattendu : ${JSON.stringify(body)}`);
  return Reflect.get(body, key);
}

beforeAll(async () => {
  requireDisposableDb();
  await migrate();
  session = await signInAsOwner(EMAIL);
});

afterAll(async () => {
  await db.delete(page).where(eq(page.slug, SLUG));
  await syncRegistry({ version: 1, sections: {}, components: {} }, []);
  await session?.stop();
});

describe('les définitions de blocs', () => {
  it('se poussent, puis se relisent', async () => {
    const pushed = await call('/content/registry', { method: 'PUT', body: registry });
    expect(pushed.status).toBe(200);

    const read = await call('/content/registry');
    expect(read.status).toBe(200);
    expect(JSON.stringify(await read.json())).toContain('hero');
  });

  it('refusent un registre incohérent, en 422', async () => {
    const response = await call('/content/registry', {
      method: 'PUT',
      body: {
        version: 1,
        sections: {
          hero: {
            name: 'hero',
            fields: [
              { name: 'titre', kind: 'text' },
              { name: 'titre', kind: 'text' },
            ],
          },
        },
        components: {},
      },
    });
    expect(response.status).toBe(422);
    expect(JSON.stringify(await response.json())).toContain('registry_incoherent');
  });

  it('ne se lisent pas sans session', async () => {
    expect((await call('/content/registry', { signedIn: false })).status).toBe(403);
  });
});

describe('les pages', () => {
  it('se créent, se listent, et refusent un slug déjà pris', async () => {
    const created = await call('/content/pages', { method: 'POST', body: { slug: SLUG, title: 'Sonde' } });
    expect(created.status).toBe(200);

    const list = await call('/content/pages');
    expect(JSON.stringify(await list.json())).toContain(SLUG);

    const again = await call('/content/pages', { method: 'POST', body: { slug: SLUG, title: 'Doublon' } });
    expect(again.status).toBe(409);
  });

  it('enregistrent des sections valides, et refusent un bloc invalide ou inconnu', async () => {
    const created = await call('/content/pages', {
      method: 'POST',
      body: { slug: `${SLUG}-sections`, title: 'Sections' },
    });
    const id = String(await fieldOf(created, 'id'));

    const valid = await call(`/content/pages/${id}/sections`, {
      method: 'PUT',
      body: [{ type: 'hero', data: { titre: 'Bonjour' } }],
    });
    expect(valid.status).toBe(200);

    const invalid = await call(`/content/pages/${id}/sections`, {
      method: 'PUT',
      body: [{ type: 'hero', data: {} }],
    });
    expect(invalid.status).toBe(422);
    expect(JSON.stringify(await invalid.json())).toContain('validation_failed');

    const unknown = await call(`/content/pages/${id}/sections`, {
      method: 'PUT',
      body: [{ type: 'inconnu', data: {} }],
    });
    expect(unknown.status).toBe(422);

    expect((await call(`/content/pages/${id}`, { method: 'DELETE' })).status).toBe(200);
    expect((await call(`/content/pages/${id}`)).status).toBe(404);
  });

  it('refusent un corps mal formé en 422 `validation_failed`, sans la prose du validateur', async () => {
    const response = await call('/content/pages', { method: 'POST', body: { slug: '', title: 'x' } });
    const text = await response.text();
    expect(response.status).toBe(422);
    expect(text).toContain('validation_failed');
    expect(text).not.toContain('Expected');
  });

  it('ne se gèrent pas sans session', async () => {
    expect((await call('/content/pages', { signedIn: false })).status).toBe(403);
  });
});
