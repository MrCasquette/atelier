import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { auditLog, role, user } from '@repo/auth';
import { db, eq } from '@repo/db';
import { app } from '../src/app';
import { migrate, requireDisposableDb } from './harness';

// Preuve de bout en bout de la session d'administration, sur un VRAI serveur : `app.handle()` ne
// route pas les POST de façon fiable ici, et une sonde qui ne route pas rend un vert vide.
//
// Le compte est créé et détruit par le test. Il porte une adresse qu'aucun humain ne saisirait,
// pour qu'un reliquat se voie s'il en restait un.

const EMAIL = 'test-auth-probe@prisme.invalid';
const PASSWORD = 'mot-de-passe-de-test-suffisant';
const AGENT = 'prisme-test-agent';

let baseUrl: string;
let server: ReturnType<typeof Bun.serve>;
let createdRoleId: string | null = null;
let probeUserId: string | null = null;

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
        description: 'Administrateur — tout, hors gouvernance sensible',
        scope: 'admin',
        isSystem: true,
      })
      .returning();
    createdRoleId = adminRole?.id ?? null;
  }
  if (!adminRole) throw new Error('rôle admin introuvable et non créable');

  await db.delete(user).where(eq(user.email, EMAIL));
  const [inserted] = await db.insert(user).values({
    email: EMAIL,
    passwordHash: await Bun.password.hash(PASSWORD, {
      algorithm: 'argon2id',
      memoryCost: 19456,
      timeCost: 2,
    }),
    firstName: 'Sonde',
    lastName: 'Prisme',
    role: adminRole.id,
    isOwner: false,
    isActive: true,
  }).returning({ id: user.id });
  probeUserId = inserted?.id ?? null;

  server = Bun.serve({ port: 0, fetch: app.fetch });
  baseUrl = `http://localhost:${server.port}`;
});

afterAll(async () => {
  server?.stop(true);
  if (probeUserId) await db.delete(auditLog).where(eq(auditLog.user, probeUserId));
  await db.delete(user).where(eq(user.email, EMAIL));
  if (createdRoleId) await db.delete(role).where(eq(role.id, createdRoleId));
});

/**
 * Lit une chaîne à un chemin donné dans un corps de réponse.
 *
 * `response.json()` rend `unknown`, et c'est juste : c'est une frontière. La réduire par une garde
 * plutôt que par une affirmation n'est pas du zèle — un corps qui ne porte pas ce qu'on croit fait
 * ici échouer le test en le NOMMANT, là où une affirmation aurait comparé `undefined` à `undefined`
 * et rendu un vert.
 */
function readString(payload: unknown, ...path: string[]): string {
  let current: unknown = payload;
  for (const key of path) {
    if (typeof current !== 'object' || current === null || !(key in current)) {
      throw new Error(`chemin « ${path.join('.')} » absent du corps : ${JSON.stringify(payload)}`);
    }
    current = Reflect.get(current, key);
  }
  if (typeof current !== 'string') {
    throw new Error(`« ${path.join('.')} » n'est pas une chaîne : ${JSON.stringify(current)}`);
  }
  return current;
}

const post = (path: string, body: unknown, cookie?: string) =>
  fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'user-agent': AGENT,
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });

describe('la session d’administration', () => {
  it('refuse des identifiants faux SANS dire lequel des deux', async () => {
    // ADR-0050 : distinguer « adresse inconnue » de « mot de passe faux » ferait de l'endpoint un
    // oracle d'énumération. Les deux cas rendent le MÊME code.
    const unknown = await post('/auth/login', { email: 'personne@prisme.invalid', password: 'x' });
    const wrongPassword = await post('/auth/login', { email: EMAIL, password: 'pas-le-bon' });

    expect(unknown.status).toBe(401);
    expect(wrongPassword.status).toBe(401);
    expect(readString(await unknown.json(), 'fault', 'code')).toBe('invalid_credentials');
    expect(readString(await wrongPassword.json(), 'fault', 'code')).toBe('invalid_credentials');
  });

  it('refuse `/auth/me` sans session, avec le code du contrat', async () => {
    const response = await fetch(`${baseUrl}/auth/me`, { headers: { 'user-agent': AGENT } });

    expect(response.status).toBe(401);
    expect(readString(await response.json(), 'fault', 'code')).toBe('unauthenticated');
  });

  it('ouvre une session, la lit, puis la ferme', async () => {
    const login = await post('/auth/login', { email: EMAIL, password: PASSWORD });
    expect(login.status).toBe(200);
    expect(readString(await login.json(), 'user', 'email')).toBe(EMAIL);

    const setCookie = login.headers.get('set-cookie');
    expect(setCookie).toContain('prisme_admin_session=');
    // Le cookie de session ne doit jamais être lisible par un script.
    expect(setCookie?.toLowerCase()).toContain('httponly');

    const cookie = setCookie?.split(';')[0] ?? '';

    const me = await fetch(`${baseUrl}/auth/me`, { headers: { 'user-agent': AGENT, cookie } });
    expect(me.status).toBe(200);
    const body: unknown = await me.json();
    expect(readString(body, 'user', 'email')).toBe(EMAIL);
    expect(readString(body, 'role', 'name')).toBe('Administrateur');

    const logout = await post('/auth/logout', {}, cookie);
    expect(logout.status).toBe(200);

    // Le jeton ne vaut plus rien : c'est ce que « fermer » veut dire.
    const after = await fetch(`${baseUrl}/auth/me`, { headers: { 'user-agent': AGENT, cookie } });
    expect(after.status).toBe(401);
  });
});

describe('le journal d’audit', () => {
  it('retient la connexion et la déconnexion', async () => {
    // `logAudit` n'est pas attendu par la route — un journal ne doit jamais faire échouer ce qu'il
    // observe. On laisse donc l'écriture arriver, avec une borne : sans elle, un journal muet
    // rendrait un vert.
    const actions = async (): Promise<string[]> => {
      if (!probeUserId) throw new Error('compte de sonde absent');
      const rows = await db
        .select({ action: auditLog.action })
        .from(auditLog)
        .where(eq(auditLog.user, probeUserId));
      return rows.map((row) => row.action);
    };

    const login = await post('/auth/login', { email: EMAIL, password: PASSWORD });
    const cookie = login.headers.get('set-cookie')?.split(';')[0] ?? '';
    await post('/auth/logout', {}, cookie);

    let recorded: string[] = [];
    for (let attempt = 0; attempt < 40 && recorded.length < 2; attempt++) {
      await Bun.sleep(25);
      recorded = await actions();
    }

    expect(recorded).toContain('user.login');
    expect(recorded).toContain('user.logout');
  });
});
