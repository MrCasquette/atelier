#!/usr/bin/env bun
// Ce qu'un scaffolder livre doit se vérifier et se construire CHEZ L'UTILISATEUR.
//
//   bun run template-check     (demande le réseau : une vraie installation est faite)
//
// Le template vit hors des workspaces : ni `type-check` ni `contracts:check` ne le voient. Quand
// `featuredImage` est passé d'un identifiant à un objet, la boutique d'exemple a suivi et le template
// non — toute boutique neuve naissait avec des types faux et des images cassées.
//
// Chaque scaffolder est donc LANCÉ pour de vrai, puis le projet généré est installé avec les paquets
// du dépôt empaquetés (et non ceux de npm, en retard d'une release), vérifié et construit.
//
// Il DÉCOUVRE : les scaffolders sont les workspaces `create-*` qui portent un `template/`, les
// paquets substitués sont les workspaces publiables.

import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { allWorkspaces, isRecord, ROOT } from './lib/release-units';

function run(command: readonly string[], cwd: string): void {
  const result = Bun.spawnSync([...command], { cwd, stdio: ['ignore', 'inherit', 'inherit'] });
  if (!result.success) {
    throw new Error(`\`${command.join(' ')}\` a échoué dans ${cwd}`);
  }
}

const workspaces = [...allWorkspaces().values()];
const scaffolders = workspaces.filter(
  (w) => w.name.startsWith('create-') && existsSync(join(ROOT, w.dir, 'template')),
);
if (scaffolders.length === 0) {
  console.error('✗ Aucun scaffolder à template trouvé — la vérification ne mesurerait rien.');
  process.exit(1);
}

run(['bun', 'run', '--filter', './packages/*', 'build'], ROOT);

const work = mkdtempSync(join(tmpdir(), 'template-check-'));
let failed = false;
try {
  // Les paquets publiables, tels que npm les recevrait.
  const tarballs: Record<string, string> = {};
  for (const w of workspaces) {
    if (w.private || w.name.startsWith('create-')) continue;
    const out = join(work, 'packs', w.name.replace(/[@/]/g, '_'));
    run(['bun', 'pm', 'pack', '--quiet', '--destination', out], join(ROOT, w.dir));
    const [file] = readdirSync(out);
    if (file === undefined) throw new Error(`rien d'empaqueté pour ${w.name}`);
    tarballs[w.name] = `file:${join(out, file)}`;
  }

  for (const scaffolder of scaffolders) {
    const project = 'essai';
    const cli = join(ROOT, scaffolder.dir, 'dist/index.js');
    run(['bun', cli, project, '--api', 'http://localhost:8100', '--yes'], work);

    const dir = join(work, project);
    const manifestPath = join(dir, 'package.json');
    const manifest: unknown = JSON.parse(readFileSync(manifestPath, 'utf8'));
    if (!isRecord(manifest)) throw new Error(`manifeste généré illisible : ${manifestPath}`);
    for (const field of ['dependencies', 'devDependencies']) {
      const block = manifest[field];
      if (!isRecord(block)) continue;
      for (const name of Object.keys(block)) {
        if (tarballs[name] !== undefined) block[name] = tarballs[name];
      }
    }
    // Les dépendances ENTRE paquets publiés doivent suivre elles aussi.
    manifest.overrides = tarballs;
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

    run(['bun', 'install'], dir);
    run(['bun', 'run', 'check'], dir);
    run(['bun', 'run', 'build'], dir);
    console.log(`✓ ${scaffolder.name} : le projet généré se vérifie et se construit.`);
    rmSync(dir, { recursive: true, force: true });
  }
} catch (error) {
  failed = true;
  console.error(`✗ ${error instanceof Error ? error.message : String(error)}`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
