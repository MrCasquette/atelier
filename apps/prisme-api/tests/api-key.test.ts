import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { apiKey } from '@repo/auth';
import { db, eq } from '@repo/db';
import { migrate, type OwnerSession, requireDisposableDb, signInAsOwner } from './harness';

// Preuve de bout en bout des clés machine, sur un vrai serveur, connecté en propriétaire (voir
// `signInAsOwner`).

const EMAIL = 'test-apikey-probe@prisme.invalid';

let session: OwnerSession;
let baseUrl: string;
let cookie = '';

/** Réduit un corps `unknown` — une réponse est une frontière — en nommant ce qui manque. */
function readString(payload: unknown, ...path: string[]): string {
  let current: unknown = payload;
  const root = current;
  for (const key of path) {
    if (typeof current !== 'object' || current === null || !(key in current)) {
      throw new Error(`chemin « ${path.join('.')} » absent : ${JSON.stringify(root)}`);
    }
    current = Reflect.get(current, key);
  }
  if (typeof current !== 'string') {
    throw new Error(`« ${path.join('.')} » n'est pas une chaîne : ${JSON.stringify(current)}`);
  }
  return current;
}

beforeAll(async () => {
  requireDisposableDb();
  await migrate();
  session = await signInAsOwner(EMAIL);
  ({ baseUrl, cookie } = session);
});

afterAll(async () => {
  await session?.stop();
});

const createKey = (body: unknown) =>
  fetch(`${baseUrl}/api-keys`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie },
    body: JSON.stringify(body),
  });

describe('les clés machine', () => {
  it('offre les portées que la personne peut déléguer, jamais celles des clés', async () => {
    const response = await fetch(`${baseUrl}/api-keys/scopes`, { headers: { cookie } });
    expect(response.status).toBe(200);

    const scopes: unknown = await response.json();
    expect(Array.isArray(scopes)).toBe(true);
    // Le propriétaire peut tout donner : le vocabulaire entier, moins les clés elles-mêmes.
    expect(scopes).toContain('read:content');
    expect(scopes).toContain('write:media');
    expect(JSON.stringify(scopes)).not.toContain('api_key');

    // Ce que la liste propose, la création l'accepte.
    const created = await createKey({ name: 'offerte', scopes: ['write:content'] });
    expect(created.status).toBe(200);
    await fetch(`${baseUrl}/api-keys/${readString(await created.json(), 'id')}`, {
      method: 'DELETE',
      headers: { cookie },
    });
  });

  it('refuse la liste des portées sans session', async () => {
    const response = await fetch(`${baseUrl}/api-keys/scopes`);
    expect(response.status).toBe(403);
  });

  it('refuse un scope hors vocabulaire, en le NOMMANT', async () => {
    const response = await createKey({ name: 'mauvaise', scopes: ['write:product'] });

    // `product` est du commerce : il n'existe pas dans le vocabulaire RBAC de Prisme.
    expect(response.status).toBe(422);
    const body: unknown = await response.json();
    expect(readString(body, 'fault', 'code')).toBe('unknown_scopes');
    expect(JSON.stringify(body)).toContain('write:product');
  });

  it('refuse de scoper une clé sur les clés elles-mêmes', async () => {
    // Garanti par construction : `api_key` est retiré du vocabulaire de scopes, donc une clé ne
    // peut jamais gérer d'autres clés — ni elle-même.
    const response = await createKey({ name: 'récursive', scopes: ['write:api_key'] });
    expect(response.status).toBe(422);
  });

  it('crée une clé, la rend UNE fois, et la fait résoudre un principal', async () => {
    const created = await createKey({ name: 'sonde', scopes: ['read:content'] });
    expect(created.status).toBe(200);

    const body: unknown = await created.json();
    const plaintext = readString(body, 'key');
    const id = readString(body, 'id');
    // Le préfixe distingue une clé de Prisme de celle d'Échoppe (`eck_`).
    expect(plaintext.startsWith('prk_')).toBe(true);

    // La liste ne rend JAMAIS la clé en clair : seule son empreinte a survécu.
    const list = await fetch(`${baseUrl}/api-keys`, { headers: { cookie } });
    expect(list.status).toBe(200);
    expect(JSON.stringify(await list.json())).not.toContain(plaintext);

    // Le TÉMOIN de la résolution : `lastUsedAt` n'est écrit que par le résolveur de principal.
    const before = await db.select({ at: apiKey.lastUsedAt }).from(apiKey).where(eq(apiKey.id, id));
    expect(before[0]?.at).toBeNull();

    await fetch(`${baseUrl}/api-keys`, { headers: { authorization: `Bearer ${plaintext}` } });

    const after = await db.select({ at: apiKey.lastUsedAt }).from(apiKey).where(eq(apiKey.id, id));
    expect(after[0]?.at).not.toBeNull();

    // Et elle n'obtient rien sur les clés, faute de scope possible.
    const denied = await fetch(`${baseUrl}/api-keys`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${plaintext}` },
      body: JSON.stringify({ name: 'par la clé', scopes: ['read:content'] }),
    });
    expect(denied.status).toBe(403);

    const revoked = await fetch(`${baseUrl}/api-keys/${id}`, { method: 'DELETE', headers: { cookie } });
    expect(revoked.status).toBe(200);
  });
});
