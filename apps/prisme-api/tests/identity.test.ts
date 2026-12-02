import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { db } from '@repo/db';
import { legalEntity, site } from '@repo/identity';
import { migrate, type OwnerSession, requireDisposableDb, signInAsOwner } from './harness';

// L'identité du site de Prisme, sur un vrai serveur : le montage (chemins, droits, codes) et la
// différence avec Échoppe — ici une entité légale PARTIELLE est acceptée, parce qu'un CMS n'a pas de
// facture à émettre.

const EMAIL = 'test-identity-probe@prisme.invalid';

let session: OwnerSession;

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

// Le test possède ces lignes le temps de son exécution : la base jetable n'en a pas au départ.
async function clear(): Promise<void> {
  await db.delete(legalEntity);
  await db.delete(site);
}

beforeAll(async () => {
  requireDisposableDb();
  await migrate();
  await clear();
  session = await signInAsOwner(EMAIL);
});

afterAll(async () => {
  await clear();
  await session?.stop();
});

describe("l'identité du site", () => {
  it('se lit sans connexion, et vaut null tant que rien n’est enregistré', async () => {
    const response = await call('/identity', { signedIn: false });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ site: null, legal: null });
  });

  it('refuse une écriture sans connexion', async () => {
    const response = await call('/identity', {
      method: 'PUT',
      signedIn: false,
      body: { site: { name: 'Atelier' } },
    });
    expect(response.status).toBe(403);
  });

  it('exige un nom de site', async () => {
    const response = await call('/identity', { method: 'PUT', body: { site: { name: '' } } });
    expect(response.status).toBe(422);
  });

  it('accepte une entité légale partielle — Prisme n’impose rien', async () => {
    const response = await call('/identity', {
      method: 'PUT',
      body: { site: { name: 'Atelier' }, legal: { name: 'Jeanne Martin' } },
    });
    expect(response.status).toBe(200);
    const legal = await fieldOf(response, 'legal');
    expect(legal).toMatchObject({ name: 'Jeanne Martin', siren: null, street: null });
  });

  it('se relit publiquement après l’écriture', async () => {
    const response = await call('/identity', { signedIn: false });
    expect(await fieldOf(response, 'site')).toMatchObject({ name: 'Atelier' });
  });

  it('laisse l’entité légale inchangée quand elle est absente, la supprime quand elle vaut null', async () => {
    const kept = await call('/identity', { method: 'PUT', body: { site: { name: 'Atelier bis' } } });
    expect(await fieldOf(kept, 'legal')).toMatchObject({ name: 'Jeanne Martin' });

    const removed = await call('/identity', {
      method: 'PUT',
      body: { site: { name: 'Atelier bis' }, legal: null },
    });
    expect(await fieldOf(removed, 'legal')).toBeNull();
  });
});

describe('les pays', () => {
  it('se listent pour les sélecteurs, à qui est connecté', async () => {
    const response = await call('/identity/countries');
    expect(response.status).toBe(200);
    expect(Array.isArray(await response.json())).toBe(true);
  });

  it('ne se listent pas sans connexion', async () => {
    const response = await call('/identity/countries', { signedIn: false });
    expect(response.status).toBe(403);
  });
});
