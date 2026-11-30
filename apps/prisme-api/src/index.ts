import './env'; // garde-fou config — DOIT précéder tout import de @repo/db / @prisme/core / ./app
import { MIGRATIONS_DIR } from '@prisme/core';
import { user } from '@repo/auth';
import { db, runMigrations } from '@repo/db';
import { describeRateLimit } from '@repo/http';
import { app } from './app';

// Le contrat de faute sort par la même porte que le type de l'application : une surface qui lit une
// réponse d'erreur en a besoin pour la RENDRE, et le réécrire chez elle serait exactement
// l'interface manuelle que le projet s'interdit.
export type { PrismeErrorResponse as ErrorResponse, PrismeFault as Fault } from '@prisme/core';
export type { App } from './app';

// Sous-commandes d'amorçage. L'image runtime ne porte qu'un binaire compilé — ni sources, ni
// `package.json`, ni `node_modules` —, donc `bun run <script>` n'y existe pas. Les commandes
// d'exploitation passent par le binaire lui-même :
//
//   docker compose exec -it api ./api admin:create
//
// L'argument est retiré d'`argv` avant délégation : le script voit la même ligne de commande qu'en
// local, où `bun run --cwd apps/prisme-api admin:create` reste le chemin d'appel.
const SUBCOMMANDS: Record<string, () => Promise<unknown>> = {
  'admin:create': () => import('./scripts/create-admin'),
};

const subcommand = SUBCOMMANDS[process.argv[2] ?? ''];
if (subcommand) {
  process.argv.splice(2, 1);
  await subcommand();
  process.exit(0);
}

// Rang 1 de la grille : `8200` appartient au produit installé, `8201` à `bun run dev prisme` depuis les
// sources, `8202` à la validation de l'image (ADR-0054). Le port INTERNE du conteneur vaudra
// toujours `8200` — c'est l'instance qui possède le mapping, jamais le produit.
const port = process.env.API_PORT ?? 8200;

// Migrations SQL versionnées appliquées au boot (activé en image via RUN_MIGRATIONS ; off en
// développement, où l'on utilise `db:push`). Idempotent.
if (process.env.RUN_MIGRATIONS) {
  await runMigrations(process.env.MIGRATIONS_DIR ?? MIGRATIONS_DIR);
  console.log('[Migrate] Schéma à jour');
}

// Avant le `listen` : un réglage illisible doit empêcher de servir.
console.log(describeRateLimit());

app.listen({ port: Number(port), hostname: '0.0.0.0' });

console.log(`🔷 Prisme API running at http://localhost:${port}`);

// Amorçage du propriétaire (ADR-0057) : aucun compte ne naît d'une variable d'environnement. Une
// installation vide se signale ICI, sinon elle n'aboutit qu'à un formulaire de connexion qu'aucun
// identifiant n'ouvre.
db.select({ id: user.id })
  .from(user)
  .limit(1)
  .then(([existing]) => {
    if (existing) return;
    console.log('\n⚠️  Aucun compte. Créez le propriétaire :');
    console.log('    docker compose exec -it api ./api admin:create\n');
  })
  .catch((err) => {
    console.error('[Init] Vérification du propriétaire impossible :', err);
  });

// Arrêt gracieux : SIGTERM en Docker, SIGINT en développement.
let stopping = false;

async function dispose(signal: string): Promise<void> {
  if (stopping) return;
  stopping = true;
  console.log(`[Shutdown] ${signal} reçu — arrêt gracieux`);
  await app.stop();
  process.exit(0);
}

for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => {
    dispose(signal).catch((err) => {
      console.error('[Shutdown] Error:', err);
      process.exit(1);
    });
  });
}
