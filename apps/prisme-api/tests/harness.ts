import { fileURLToPath } from 'node:url';
import { runMigrations } from '@repo/db';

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
