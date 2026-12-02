import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runMigrations } from '@repo/db';

// Les fichiers téléversés par les tests vont dans un dossier jetable, jamais dans celui de
// développement. Posé AVANT le premier import de l'application, qui lit `UPLOAD_DIR` en se montant :
// tous les fichiers de test partagent le même processus, donc le premier import décide pour tous.
process.env.UPLOAD_DIR ??= mkdtempSync(join(tmpdir(), 'prisme-uploads-'));

// ⚠️ Tout ce qui migre/écrit ici suppose la base JETABLE de `bun run integration prisme api`.

/** Refuse l'exécution hors base jetable balisée (`DISPOSABLE_DB=1`). */
export function requireDisposableDb(): void {
  if (process.env.DISPOSABLE_DB !== '1') {
    throw new Error(
      'Test à lancer via `bun run integration prisme api` (base jetable). Refus hors base balisée.',
    );
  }
}

const migrationsFolder = fileURLToPath(
  new URL('../../../packages/prisme-core/drizzle', import.meta.url),
);

/** Migre la base jetable depuis `packages/prisme-core/drizzle` (idempotent). */
export const migrate = (): Promise<void> => runMigrations(migrationsFolder);

export type OwnerSession = {
  readonly baseUrl: string;
  /** Le cookie de session, prêt à poser dans un en-tête `cookie`. */
  readonly cookie: string;
  /** Rend tout ce que la session a créé : le serveur, le compte, ses lignes d'audit et ses clés. */
  readonly stop: () => Promise<void>;
};

/**
 * Sert l'application sur un port libre et s'y connecte en PROPRIÉTAIRE.
 *
 * La session est écrite en base, sans passer par `/auth/login` : la connexion est limitée à dix
 * tentatives par quart d'heure, et tous les fichiers de test tournent dans le même processus. Un
 * fichier de plus suffisait à faire refuser la connexion du dernier — dont toutes les requêtes
 * tombaient alors en 403. La connexion elle-même est éprouvée par `auth-admin.test.ts`. Sans
 * navigateur ni adresse enregistrés, la session n'est rattachée à aucun client.
 *
 * Le propriétaire est le seul moyen d'avoir l'autorité complète sans dépendre d'un seed de rôles que
 * Prisme n'a pas encore. La contrainte `user_single_owner` garantit qu'il n'y en a qu'un : la base de
 * test en compte zéro au départ, et la session le rend.
 */
export async function signInAsOwner(email: string): Promise<OwnerSession> {
  const [{ apiKey, auditLog, role, session, user }, { db, eq }, { app }, { COOKIE_NAME }] = await Promise.all([
    import('@repo/auth'),
    import('@repo/db'),
    import('../src/app'),
    import('../src/modules/auth/session'),
  ]);

  let [adminRole] = await db.select().from(role).where(eq(role.key, 'admin'));
  let createdRoleId: string | null = null;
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
  const leftovers = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
  for (const leftover of leftovers) {
    await db.delete(apiKey).where(eq(apiKey.createdBy, leftover.id));
    await db.delete(auditLog).where(eq(auditLog.user, leftover.id));
  }
  await db.delete(user).where(eq(user.email, email));

  const [inserted] = await db
    .insert(user)
    .values({
      email,
      // Jamais vérifié : la session est écrite directement.
      passwordHash: 'x',
      firstName: 'Sonde',
      lastName: 'Prisme',
      role: adminRole.id,
      isOwner: true,
      isActive: true,
    })
    .returning({ id: user.id });
  const userId = inserted?.id ?? null;

  const server = Bun.serve({ port: 0, fetch: app.fetch });
  const baseUrl = `http://localhost:${server.port}`;

  if (!userId) throw new Error('propriétaire non créé');
  const token = crypto.randomUUID().replace(/-/g, '');
  await db.insert(session).values({ token, user: userId, expiresAt: new Date(Date.now() + 60 * 60 * 1000) });
  const cookie = `${COOKIE_NAME}=${token}`;

  return {
    baseUrl,
    cookie,
    stop: async () => {
      server.stop(true);
      if (userId) {
        await db.delete(apiKey).where(eq(apiKey.createdBy, userId));
        // La connexion a journalisé : ces lignes référencent le compte, et le supprimer sans elles
        // échoue sur la clé étrangère.
        await db.delete(auditLog).where(eq(auditLog.user, userId));
        await db.delete(user).where(eq(user.id, userId));
      }
      if (createdRoleId) await db.delete(role).where(eq(role.id, createdRoleId));
    },
  };
}
