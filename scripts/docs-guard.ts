#!/usr/bin/env bun
// Garde de dérive documentaire (ADR-0060 §4, ADR-0071 §2, ADR-0074 §3).
//
//   bun run docs-guard
//
// SON PÉRIMÈTRE EST CLOS, et c'est sa condition de survie. ADR-0060 §4 ne garde qu'une affirmation
// à la fois DÉRIVABLE — sa négation se détecte sans jugement — et VOLATILE. Cinq vérifications y
// sont nommées ; ADR-0071 en ajoute une sixième, ADR-0074 une septième — chacune ayant rouvert la
// liste par une décision, ce qui est le seul chemin pour en ajouter une huitième.
//
// Ce qu'on ne gardera jamais : pourquoi une frontière existe, ce qu'un paquet a le droit de faire,
// le sens d'un mot. Quand une page affirme quelque chose de volatil et non dérivable, la réponse
// est de RETIRER LA PHRASE, pas de coder un test — sans quoi la garde produit du faux positif
// jusqu'à ce qu'on la coupe.
//
// Comme toute garde du dépôt, elle DÉCOUVRE : aucune liste de paquets, de produits ni de fichiers
// en dur. Ce qu'elle sait du dépôt, elle le relit à chaque exécution.

import { Glob } from 'bun';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '..');
const rel = (p: string) => relative(ROOT, p);

// Le scope des paquets partagés, seul littéral que la garde assume — le dépôt l'a fermé (glossaire).
const SHARED_SCOPE = '@repo/';

type Problem = { check: string; where: string; message: string };
const problems: Problem[] = [];
const fail = (check: string, where: string, message: string) =>
  problems.push({ check, where, message });

// ── Ce que le dépôt est, relu à chaque exécution ────────────────────────────

const markdown = [...new Glob('**/*.md').scanSync({ cwd: ROOT })]
  .filter((p) => !p.startsWith('node_modules/') && !p.includes('/node_modules/'))
  .map((p) => join(ROOT, p));

const read = (p: string) => readFileSync(p, 'utf8');

// Un bloc de code est une ILLUSTRATION, pas une affirmation : `[Nous contacter](/contact)` dans un
// exemple Markdown ne prétend pas qu'un fichier existe. On le retire avant de chercher des liens.
const withoutCode = (source: string) =>
  source.replace(/^```[\s\S]*?^```/gm, '').replace(/`[^`\n]*`/g, '');

// Le premier groupe capturé d'une correspondance. Rendre `undefined` plutôt que l'affirmer permet
// aux appelants de passer leur chemin sans assertion.
const captured = (match: RegExpMatchArray): string | undefined => match[1];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const parse = (path: string): Record<string, unknown> => {
  const parsed: unknown = JSON.parse(read(path));
  return isRecord(parsed) ? parsed : {};
};

const keysOf = (value: unknown): readonly string[] => (isRecord(value) ? Object.keys(value) : []);

// Les workspaces se découvrent dans le manifeste racine : la garde ne sait pas que les paquets
// vivent sous `packages/`, elle le lit.
const rootManifest = parse(join(ROOT, 'package.json'));
const patterns = Array.isArray(rootManifest.workspaces)
  ? rootManifest.workspaces.filter((p): p is string => typeof p === 'string')
  : [];

type Pkg = { name: string; dir: string; published: boolean; internalDeps: ReadonlySet<string> };

const manifests = [
  join(ROOT, 'package.json'),
  ...patterns.flatMap((pattern) =>
    [...new Glob(`${pattern}/package.json`).scanSync({ cwd: ROOT, onlyFiles: true })].map((hit) =>
      join(ROOT, hit),
    ),
  ),
];

const packages: Pkg[] = manifests
  .filter((m) => m !== join(ROOT, 'package.json'))
  .map((path) => {
    const manifest = parse(path);
    const dir = dirname(path);
    const deps = [...keysOf(manifest.dependencies), ...keysOf(manifest.devDependencies)];
    return {
      name: typeof manifest.name === 'string' ? manifest.name : relative(ROOT, dir),
      dir,
      published: manifest.private !== true,
      internalDeps: new Set(deps.filter((d) => d.startsWith(SHARED_SCOPE))),
    };
  });

// Un verbe peut vivre à la racine ou dans un workspace — `bun run api-key:create` se lance depuis
// l'API. On découvre l'union, sans présumer d'où la commande est citée.
const knownScripts = new Set(manifests.flatMap((m) => keysOf(parse(m).scripts)));

// ── 1. Tout lien pointe vers un fichier existant ────────────────────────────
//
// Partout, journaux compris : un lien est un POINTEUR, et un journal est immuable dans ses
// affirmations, pas dans ses pointeurs (ADR-0068). Ce qui n'est jamais vérifié, en revanche, c'est
// un chemin cité EN PROSE dans une décision — il photographie un état daté, et le réparer
// réécrirait une affirmation.

const LINK = /\[[^\]]*\]\(([^)\s]+)\)/g;

for (const file of markdown) {
  const source = withoutCode(read(file));
  const base = dirname(file);
  // La doc publique est un site : `/sdk/usage` y désigne `docs/sdk/usage.md`, pas la racine du
  // disque. La règle de résolution est celle du générateur, et elle est dérivable.
  const site = rel(file).startsWith('docs/') ? join(ROOT, 'docs') : null;

  for (const match of source.matchAll(LINK)) {
    const target = captured(match);
    if (target === undefined || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
    const [bare] = target.split('#');
    if (bare === undefined || bare === '' || bare.endsWith('/')) continue;

    const candidates = bare.startsWith('/')
      ? site
        ? [join(site, `${bare}.md`), join(site, bare, 'index.md'), join(site, bare)]
        : []
      : [join(base, bare)];

    if (candidates.length > 0 && !candidates.some(existsSync)) {
      fail('1. liens', rel(file), `lien mort → \`${target}\``);
    }
  }
}

// ── 2. Tout chemin cité dans `architecture/` existe ─────────────────────────
//
// L'architecture décrit l'état courant et se remplace : un chemin qu'elle cite doit exister
// aujourd'hui. On ne retient que ce qui est ENRACINÉ — un fragment comme `model.ts` ne désigne
// rien sans jugement, et le jugement est hors périmètre.

const roots = new Set(
  [...new Glob('*').scanSync({ cwd: ROOT, onlyFiles: false })].filter(
    (e) => !e.startsWith('.') && e !== 'node_modules',
  ),
);

const CITED = /`([A-Za-z0-9._][A-Za-z0-9._/-]*\.[a-z]{2,5})`/g;

for (const file of markdown.filter((p) => rel(p).startsWith('docs-internal/architecture/'))) {
  for (const match of read(file).matchAll(CITED)) {
    const cited = captured(match);
    if (cited === undefined) continue;
    const [first] = cited.split('/');
    const rooted = cited.includes('/') ? first !== undefined && roots.has(first) : roots.has(cited);
    if (!rooted) continue;
    if (!existsSync(join(ROOT, cited))) {
      fail('2. chemins', rel(file), `chemin cité inexistant → \`${cited}\``);
    }
  }
}

// ── 3. La liste des paquets d'`overview.md` correspond aux paquets découverts ─

const overview = join(ROOT, 'docs-internal/architecture/overview.md');
if (existsSync(overview)) {
  const source = read(overview);

  // Borné à la section qui l'annonce : la page porte d'autres tables — les gardes, par exemple —
  // dont les lignes ont la même forme.
  const section = (title: string) => {
    const start = source.indexOf(title);
    if (start < 0) return '';
    const rest = source.slice(start + title.length);
    const end = rest.search(/\n\*\*|\n## /);
    return end < 0 ? rest : rest.slice(0, end);
  };

  const declaredShared = new Set(
    [...section('**Les paquets partagés**').matchAll(/^\| `([a-z][a-z0-9-]*)` \|/gm)].map(
      ([, n]) => `${SHARED_SCOPE}${n}`,
    ),
  );
  const discoveredShared = new Set(
    packages.filter((p) => p.name.startsWith(SHARED_SCOPE)).map((p) => p.name),
  );

  // Une LISTE, pas une phrase : la garde ne sait pas lire « celui-ci reste privé », et n'a pas à
  // l'apprendre — interpréter une négation est un jugement. C'est à l'affirmation de prendre une
  // forme vérifiable, pas à la garde de deviner (ADR-0060 §4).
  const declaredPublished = new Set(
    [...section('**Les paquets publiés**').matchAll(/^\| `([^`]+)` \|/gm)].flatMap((match) => {
      const name = captured(match);
      return name === undefined ? [] : [name];
    }),
  );
  const discoveredPublished = new Set(
    packages.filter((p) => p.published).map((p) => p.name),
  );

  const compare = (label: string, declared: Set<string>, discovered: Set<string>) => {
    for (const name of discovered) {
      if (!declared.has(name)) fail('3. paquets', rel(overview), `${label} absent de la page → \`${name}\``);
    }
    for (const name of declared) {
      if (!discovered.has(name)) fail('3. paquets', rel(overview), `${label} annoncé mais introuvable → \`${name}\``);
    }
  };

  compare('paquet partagé', declaredShared, discoveredShared);
  compare('paquet publié', declaredPublished, discoveredPublished);
}

// ── 4. Toute commande citée existe dans les `scripts` ───────────────────────
//
// `bun run <verbe>` cité dans la documentation interne ou à la racine. Les dispatchers prennent un
// produit en argument (`bun run dev echoppe`) : c'est le premier mot qui est le script.

const COMMAND = /`bun run ([a-z][a-z0-9:-]*)/g;

// JAMAIS dans `decisions/` : un journal cite au passé daté la commande qu'il a supprimée — ADR-0066
// parle de `bun run db:push` pour dire ce qu'il a remplacé. Vérifier là reviendrait à demander à
// une décision de décrire le présent.
for (const file of markdown.filter((p) => {
  const r = rel(p);
  if (r.startsWith('docs-internal/decisions/')) return false;
  return r.startsWith('docs-internal/') || !r.includes('/');
})) {
  for (const match of read(file).matchAll(COMMAND)) {
    const verb = captured(match);
    if (verb === undefined || verb === '--cwd' || verb === '--filter') continue;
    if (!knownScripts.has(verb)) {
      fail('4. commandes', rel(file), `commande citée sans script → \`bun run ${verb}\``);
    }
  }
}

// ── 5. Une dépendance annoncée absente l'est vraiment ───────────────────────
//
// Deux formes seulement, les seules qui se vérifient sans interpréter : « sans `@repo/x` » dans la
// ligne d'un paquet, et « ne dépend de personne ».

const ROW = /^\| `([a-z][a-z0-9-]*)` \| (.+?) \|$/gm;

for (const file of markdown.filter((p) => rel(p).startsWith('docs-internal/architecture/'))) {
  for (const row of read(file).matchAll(ROW)) {
    const [, short, claim] = row;
    if (short === undefined || claim === undefined) continue;
    const pkg = packages.find((p) => p.name === `${SHARED_SCOPE}${short}`);
    if (!pkg) continue;

    for (const match of claim.matchAll(/sans `(@repo\/[a-z0-9-]+)`/g)) {
      const absent = captured(match);
      if (absent !== undefined && pkg.internalDeps.has(absent)) {
        fail('5. dépendances', rel(file), `\`${pkg.name}\` est annoncé sans \`${absent}\`, qu'il déclare pourtant`);
      }
    }

    if (/ne dépend de personne/.test(claim) && pkg.internalDeps.size > 0) {
      fail(
        '5. dépendances',
        rel(file),
        `\`${pkg.name}\` est annoncé sans dépendance, il en déclare ${pkg.internalDeps.size} — ` +
          [...pkg.internalDeps].join(', '),
      );
    }
  }
}

// ── 6. Le champ `Statut` n'emploie que le vocabulaire déclaré ────────────────
//
// ADR-0071. L'union est CLOSE, et sa seule source est le tableau de `docs-internal/README.md` : la
// garde l'y lit à chaque exécution plutôt que d'en tenir une copie. Ajouter une forme se fait à un
// seul endroit. Une liste noire de synonymes connus ne fermerait rien — un verbe inventé passerait.
//
// Elle gouverne DEUX endroits : le champ `Statut` d'une décision et sa cellule dans l'index. Pas la
// prose — « cet ADR amende le précédent » dit quelque chose de vrai dans un texte qui ne se réécrit
// pas.

// Une ligne du tableau peut porter plusieurs formes — une réciprocité en tient deux, séparées par ⇄.
const VOCABULARY_ROW = /^\|([^|]+)\|[^|]+\|$/gm;

const METHOD = join(ROOT, 'docs-internal/README.md');

const statusForms = [...read(METHOD).matchAll(VOCABULARY_ROW)]
  .flatMap((match) => {
    const cell = captured(match);
    if (cell === undefined) return [];
    return [...cell.matchAll(/`([^`]+)`/g)].flatMap((token) => {
      const form = captured(token);
      return form === undefined ? [] : [form];
    });
  });

// `<cible>` accepte une liste et ses parenthèses de portée ; `<date>` tolère la précision qui suit.
const asPattern = (form: string): RegExp => {
  const body = form
    .split(/(<cible>|<date>)/)
    .map((part) =>
      part === '<cible>'
        ? '[^·]*\\d{4}[^·]*'
        : part === '<date>'
          ? '\\d{4}-\\d{2}-\\d{2}[^·]*'
          : part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    )
    .join('');
  return new RegExp(`^${body}$`);
};

const accepted = statusForms.map(asPattern);

if (accepted.length === 0) {
  console.error(
    `✗ Le tableau du vocabulaire \`Statut\` est introuvable dans ${rel(METHOD)} — la garde n'a plus de source.`,
  );
  process.exit(1);
}

const auditStatus = (where: string, cell: string) => {
  for (const segment of cell.split('·').map((s) => s.trim()).filter(Boolean)) {
    if (!accepted.some((pattern) => pattern.test(segment))) {
      fail(
        '6. statut',
        where,
        `segment hors du vocabulaire déclaré → « ${segment} » ` +
          `(formes admises : docs-internal/README.md, § Une décision)`,
      );
    }
  }
};

for (const file of markdown.filter((p) => rel(p).startsWith('docs-internal/decisions/'))) {
  const source = read(file);
  const name = rel(file);

  if (name.endsWith('README.md')) {
    for (const line of source.split('\n')) {
      if (!line.startsWith('| [00')) continue;
      const [, id, , , cell] = line.split('|');
      if (id !== undefined && cell !== undefined) auditStatus(`${name} (${id.trim()})`, cell);
    }
    continue;
  }

  const statut = source.split('\n').find((l) => l.startsWith('Statut :'));
  if (statut) auditStatus(name, statut.slice('Statut :'.length));
}

// ── 7. Une relation s'écrit des deux côtés ──────────────────────────────────
//
// ADR-0074. Fermer une union rend correct ce qui est ÉCRIT ; elle ne dit rien de ce qui manque —
// `accepté · 2026-08-04` est un statut valide auquel il manque pourtant `corrige <cible>`. Une
// relation est UN fait recopié à quatre endroits : les deux `Statut` et les deux cellules d'index.
//
// La garde ne connaît aucun couple de verbes : le tableau du vocabulaire les DÉCLARE par `⇄`, à
// gauche la forme de la décision visée, à droite celle de la décision qui agit. Ajouter une relation
// reste une ligne de tableau, comme pour l'union elle-même. `déprécié` n'a pas de `⇄`, donc pas de
// réciproque, et la garde n'a pas à l'apprendre.

const RECIPROCAL_ROW = /^\|([^|]*⇄[^|]*)\|[^|]+\|$/gm;

// La part littérale d'une forme, avant sa cible : `précisé par <cible>` → `précisé par `.
const lead = (form: string): string => form.split('<cible>')[0] ?? form;

type Relation = { readonly passive: string; readonly active: string; readonly verb: string };

const relations: Relation[] = [...read(METHOD).matchAll(RECIPROCAL_ROW)].flatMap((match) => {
  const cell = captured(match);
  if (cell === undefined) return [];
  const forms = [...cell.matchAll(/`([^`]+)`/g)].flatMap((token) => {
    const form = captured(token);
    return form === undefined ? [] : [form];
  });
  const [passive, active] = forms;
  if (passive === undefined || active === undefined || forms.length !== 2) return [];
  return [{ passive: lead(passive), active: lead(active), verb: active.split(' ')[0] ?? active }];
});

if (relations.length === 0) {
  console.error(
    `✗ Aucune réciprocité déclarée dans ${rel(METHOD)} — la garde n'a plus de source (ADR-0074 §3).`,
  );
  process.exit(1);
}

// Une décision se désigne par son numéro, sous les deux écritures du dépôt : `[ADR-0059](…)` dans un
// fichier, `[0059](…)` dans l'index.
const TARGET = /\[(?:ADR-)?(\d{4})\]/g;

// Une arête orientée, écrite telle que la porte la décision qui agit.
const edgeKey = (from: string, verb: string, to: string) => `${from} ${verb} ${to}`;

// Les arêtes qu'une cellule `Statut` déclare, vues depuis la décision `self`. Une forme passive
// nomme celle qui agit, une forme active nomme celle qui est visée : les deux produisent la MÊME
// clé, et c'est ce qui rend l'asymétrie visible.
const edgesOf = (self: string, cell: string): ReadonlySet<string> => {
  const found = new Set<string>();
  for (const segment of cell.split('·').map((s) => s.trim()).filter(Boolean)) {
    for (const { passive, active, verb } of relations) {
      const backwards = segment.startsWith(passive);
      if (!backwards && !segment.startsWith(active)) continue;
      for (const target of segment.matchAll(TARGET)) {
        const other = captured(target);
        if (other === undefined) continue;
        found.add(backwards ? edgeKey(other, verb, self) : edgeKey(self, verb, other));
      }
    }
  }
  return found;
};

const numberOf = (path: string): string | undefined =>
  /ADR-(\d{4})/.exec(path)?.[1];

const decisions = markdown.filter(
  (p) => rel(p).startsWith('docs-internal/decisions/') && numberOf(p) !== undefined,
);

// Qui déclare quoi. Une arête complète est déclarée par ses deux extrémités.
const declaredBy = new Map<string, Set<string>>();
const fileEdges = new Map<string, ReadonlySet<string>>();

for (const file of decisions) {
  const number = numberOf(file);
  if (number === undefined) continue;
  const statut = read(file)
    .split('\n')
    .find((l) => l.startsWith('Statut :'));
  const edges = edgesOf(number, statut === undefined ? '' : statut.slice('Statut :'.length));
  fileEdges.set(number, edges);
  for (const edge of edges) {
    declaredBy.set(edge, (declaredBy.get(edge) ?? new Set()).add(number));
  }
}

const decisionsIndex = join(ROOT, 'docs-internal/decisions/README.md');

for (const [edge, sides] of [...declaredBy].sort()) {
  if (sides.size === 2) continue;
  const [from, verb, to] = edge.split(' ');
  if (from === undefined || verb === undefined || to === undefined) continue;
  const silent = sides.has(from) ? to : from;
  // La forme qui manque se relit dans le tableau, jamais en conjuguant le verbe ici.
  const pair = relations.find((r) => r.verb === verb);
  const missing = (sides.has(from) ? pair?.passive : pair?.active)?.trim() ?? verb;
  fail(
    '7. réciprocité',
    `docs-internal/decisions (ADR-${silent})`,
    `relation écrite d'un seul côté → \`ADR-${from} ${verb} ADR-${to}\`, ` +
      `absente d'ADR-${silent} qui doit porter \`${missing}\``,
  );
}

// L'index se déclare comme une VUE — « chaque champ vit dans le fichier de la décision ». Il doit
// donc porter les mêmes relations, sans quoi la vue ment sur ce dont elle est la vue.
for (const line of read(decisionsIndex).split('\n')) {
  if (!line.startsWith('| [00')) continue;
  const [, id, , , cell] = line.split('|');
  if (id === undefined || cell === undefined) continue;
  const number = numberOf(id);
  if (number === undefined) continue;

  const seen = edgesOf(number, cell);
  const declared = fileEdges.get(number);
  if (declared === undefined) {
    fail('7. réciprocité', rel(decisionsIndex), `ligne d'index sans décision → ADR-${number}`);
    continue;
  }

  for (const edge of seen) {
    if (!declared.has(edge)) {
      fail('7. réciprocité', `${rel(decisionsIndex)} (ADR-${number})`, `l'index annonce une relation que le fichier tait → \`${edge}\``);
    }
  }
  for (const edge of declared) {
    if (!seen.has(edge)) {
      fail('7. réciprocité', `${rel(decisionsIndex)} (ADR-${number})`, `relation absente de l'index → \`${edge}\``);
    }
  }
}


// ── Verdict ────────────────────────────────────────────────────────────────

if (problems.length > 0) {
  const byCheck = new Map<string, Problem[]>();
  for (const problem of problems) {
    byCheck.set(problem.check, [...(byCheck.get(problem.check) ?? []), problem]);
  }

  console.error(`✗ Dérive documentaire — ${problems.length} affirmation(s) que le dépôt dément :\n`);
  for (const [check, list] of [...byCheck].sort()) {
    console.error(`  ${check}`);
    for (const { where, message } of list) console.error(`    • ${where} : ${message}`);
    console.error('');
  }
  console.error('Cf. docs-internal/decisions/ADR-0060-natures-de-la-documentation.md §4');
  console.error('    docs-internal/decisions/ADR-0071-une-decision-peut-en-corriger-une-autre.md §2');
  console.error('    docs-internal/decisions/ADR-0074-une-relation-s-ecrit-des-deux-cotes.md §3');
  process.exit(1);
}

console.log(
  `✓ Documentation vérifiable : ${markdown.length} fichiers, ${packages.length} paquets découverts, sept vérifications passées.`,
);
