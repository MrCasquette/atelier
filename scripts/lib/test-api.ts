/**
 * Exerce l'API ASSEMBLÉE d'un produit contre une base JETABLE : tout son `tests/`. Contrat HTTP,
 * matrice RBAC, SQL — ce que d'autres appellent des tests d'intégration ; ici une suite porte le
 * nom de ce qu'elle exerce.
 *
 * - Si TEST_DATABASE_URL est défini (CI, service Postgres), on l'utilise.
 * - Sinon, on provisionne un conteneur Postgres éphémère, détruit en fin de run.
 *
 * On N'utilise JAMAIS le DATABASE_URL ambiant : il peut pointer la base de dev, que migrer
 * serait destructeur (cf. docs-internal/operations/release.md). Le DATABASE_URL passé au
 * sous-process est explicite, et les tests refusent de tourner sans le drapeau DISPOSABLE_DB
 * posé ici.
 */
import { spawn } from 'node:child_process';

export interface DisposableTarget {
  /** Nom du produit : il nomme le conteneur, ainsi que l'utilisateur et la base éphémères. */
  readonly product: string;
  /** Port hôte du conteneur éphémère, distinct d'un produit à l'autre. */
  readonly port: number;
}

function run(cmd: string, args: string[], env?: NodeJS.ProcessEnv): Promise<number> {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { stdio: 'inherit', env: env ?? process.env });
    child.on('close', (code) => resolve(code ?? 1));
  });
}

function runQuiet(cmd: string, args: string[]): Promise<{ code: number; out: string }> {
  return new Promise((resolve) => {
    const child = spawn(cmd, args);
    let out = '';
    child.stdout?.on('data', (d) => {
      out += d.toString();
    });
    child.stderr?.on('data', (d) => {
      out += d.toString();
    });
    child.on('close', (code) => resolve({ code: code ?? 1, out }));
  });
}

// `-h 127.0.0.1` force le TCP, et ce n'est pas un détail : l'image officielle démarre un serveur
// TEMPORAIRE pendant `initdb`, qui n'écoute QUE la socket Unix. Sans `-h`, `pg_isready` répond 0 sur
// ce serveur-là, on enchaîne, et la première requête tombe sur « the database system is starting up »
// quand le vrai serveur redémarre. Le serveur temporaire n'ouvre jamais le TCP → plus de faux positif.
async function waitReady(container: string, name: string): Promise<void> {
  for (let i = 0; i < 40; i++) {
    const { code } = await runQuiet('docker', [
      'exec',
      container,
      'pg_isready',
      '-h',
      '127.0.0.1',
      '-U',
      name,
      '-d',
      name,
    ]);
    if (code === 0) return;
    await Bun.sleep(500);
  }
  throw new Error('Postgres éphémère non prêt à temps.');
}

function runTest(databaseUrl: string): Promise<number> {
  // `bun test tests/` s'exécute dans le workspace appelant.
  return run('bun', ['test', 'tests/'], {
    ...process.env,
    DATABASE_URL: databaseUrl,
    DISPOSABLE_DB: '1',
  });
}

export async function testApi({ product, port }: DisposableTarget): Promise<number> {
  // On ignore volontairement DATABASE_URL ambiant.
  const provided = process.env.TEST_DATABASE_URL;
  if (provided) {
    console.log('→ TEST_DATABASE_URL fourni, run direct.');
    return runTest(provided);
  }

  const container = `${product}-api-tests`;
  console.log(`→ provisionne un Postgres éphémère (${container}:${port})…`);
  await runQuiet('docker', ['rm', '-f', container]);
  const { code: runCode, out } = await runQuiet('docker', [
    'run',
    '-d',
    '--name',
    container,
    '-e',
    `POSTGRES_USER=${product}`,
    '-e',
    `POSTGRES_PASSWORD=${product}`,
    '-e',
    `POSTGRES_DB=${product}`,
    '-p',
    `${port}:5432`,
    'postgres:17-alpine',
  ]);
  if (runCode !== 0) {
    console.error(out);
    return runCode;
  }

  try {
    await waitReady(container, product);
    return await runTest(`postgresql://${product}:${product}@localhost:${port}/${product}`);
  } finally {
    console.log('→ nettoyage du conteneur éphémère.');
    await runQuiet('docker', ['rm', '-f', container]);
  }
}
