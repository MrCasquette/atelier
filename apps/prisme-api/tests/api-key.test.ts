import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { apiKey, auditLog, role, user } from '@repo/auth';
import { db, eq } from '@repo/db';
import { app } from '../src/app';
import { migrate, requireDisposableDb } from './harness';

// Preuve de bout en bout des clés machine, sur un vrai serveur.
//
// Le compte de sonde est PROPRIÉTAIRE : c'est le seul moyen d'avoir l'autorité complète sans
// dépendre d'un seed de rôles que Prisme n'a pas encore. La contrainte `user_single_owner` garantit
// qu'il n'y en a qu'un — la base de test en compte zéro au départ, et le test le rend.

const EMAIL = 'test-apikey-probe@prisme.invalid';
const PASSWORD = 'mot-de-passe-de-test-suffisant';

let baseUrl: string;
let server: ReturnType<typeof Bun.serve>;
let probeUserId: string | null = null;
let createdRoleId: string | null = null;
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

  let [adminRole] = await db.select().from(role).where(eq(role.key, 'admin'));
  if (!adminRole) {
    [adminRole] = await db
      .insert(role)
      .values({
        key: 'admin',
        name: 'Administrateur',
        description: 'Administrateur',
        scope: 'admin',
        isSystem: true,
      })
      .returning();
    createdRoleId = adminRole?.id ?? null;
  }
  if (!adminRole) throw new Error('rôle admin introuvable');

  // Un reliquat d'exécution précédente peut porter des lignes d'audit, qui interdisent sa
  // suppression : on les retire d'abord, sinon la sonde échoue sur la clé étrangère.
  const leftovers = await db.select({ id: user.id }).from(user).where(eq(user.email, EMAIL));
  for (const leftover of leftovers) {
    await db.delete(apiKey).where(eq(apiKey.createdBy, leftover.id));
    await db.delete(auditLog).where(eq(auditLog.user, leftover.id));
  }
  await db.delete(user).where(eq(user.email, EMAIL));

  const [inserted] = await db
    .insert(user)
    .values({
      email: EMAIL,
      passwordHash: await Bun.password.hash(PASSWORD, {
        algorithm: 'argon2id',
        memoryCost: 19456,
        timeCost: 2,
      }),
      firstName: 'Sonde',
      lastName: 'Prisme',
      role: adminRole.id,
      isOwner: true,
      isActive: true,
    })
    .returning({ id: user.id });
  probeUserId = inserted?.id ?? null;

  server = Bun.serve({ port: 0, fetch: app.fetch });
  baseUrl = `http://localhost:${server.port}`;

  const login = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  cookie = login.headers.get('set-cookie')?.split(';')[0] ?? '';
});

afterAll(async () => {
  server?.stop(true);
  if (probeUserId) {
    await db.delete(apiKey).where(eq(apiKey.createdBy, probeUserId));
    // La connexion du `beforeAll` a journalisé : ces lignes référencent le compte, et le
    // supprimer sans elles échoue sur la clé étrangère.
    await db.delete(auditLog).where(eq(auditLog.user, probeUserId));
    await db.delete(user).where(eq(user.id, probeUserId));
  }
  if (createdRoleId) await db.delete(role).where(eq(role.id, createdRoleId));
});

const createKey = (body: unknown) =>
  fetch(`${baseUrl}/api-keys`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie },
    body: JSON.stringify(body),
  });

describe('les clés machine', () => {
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
