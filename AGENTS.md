# `atelier` — manuel d'opération

> **Ce fichier est la SSOT des instructions agent**, quel que soit l'outil (Claude Code, Cursor,
> Copilot, Codex…). `CLAUDE.md` n'en est qu'un pointeur (`@AGENTS.md`) — ne jamais y écrire, tout
> se modifie ici.

Ce n'est **pas** un corpus de conventions : c'est un manuel court qui dit où se trouve la vérité.
Toute règle détaillée vit ailleurs, et ce fichier y renvoie. S'il commence à décrire du code, c'est
qu'une règle est au mauvais endroit.

## Ce qu'est ce dépôt

`atelier` n'est **pas un produit**. C'est le **lieu où l'on fabrique les outils du web** — le niveau
entre l'organisation et les produits finaux, celui dont les paquets partagés portent le nom en
préfixe ([ADR-0063](docs-internal/decisions/ADR-0063-appartenance-des-paquets.md)). Il héberge deux
produits **frères** — aucun n'est le produit principal :

| Produit | Ce que c'est | Applications |
|---|---|---|
| **Échoppe** | framework e-commerce | `apps/echoppe-api`, `apps/echoppe-admin`, `apps/echoppe-store` |
| **Prisme** | CMS headless config-as-code | `apps/prisme-api`, `apps/prisme-admin` |

**La frontière est un invariant.** Les deux produits partagent des capacités par les paquets
`@repo/*`, jamais par l'autre produit : Échoppe ne dépend pas de Prisme, et réciproquement. Ce n'est
pas une intention, c'est gardé — `bun run product-isolation` refuse toute dépendance croisée,
déclarée **ou seulement importée**.

**Frères, mais pas de même périmètre** ([ADR-0058](docs-internal/decisions/ADR-0058-fraternite-des-produits.md)).
Ils le sont en dépendance et en priorité ; ils ne le sont pas en recomposition — Échoppe recompose
les mêmes paquets de contenu que Prisme, **plus** ceux du commerce. Échoppe n'empaquette pas Prisme
pour autant : aucun des deux n'est traversé par l'autre.

D'où la règle de placement : **une capacité qui ne parle que de contenu appartient aux paquets
partagés ; une capacité qui parle de commerce appartient à `echoppe-core`.** Le critère est le
vocabulaire du code, pas son lieu de naissance — le dépôt a été écrit dans l'ordre `Échoppe →
Prisme`, l'inverse de l'ordre logique.

Un chantier se découpe par **portée de décision**, pas par arborescence.

## Où vit la vérité

La documentation a **sept natures**, et une seule question mène à chacune
([ADR-0060](docs-internal/decisions/ADR-0060-natures-de-la-documentation.md),
[ADR-0068](docs-internal/decisions/ADR-0068-une-nature-se-declare-un-dossier-se-merite.md)) :

| Question | Nature | Où |
|---|---|---|
| Comment le système est fait **aujourd'hui** | architecture | [`docs-internal/architecture/`](docs-internal/architecture/overview.md) |
| **Pourquoi** une décision a été prise | décisions | [`docs-internal/decisions/`](docs-internal/decisions/README.md) |
| Ce que le système **garantit** — invariants, règles métier | specifications | *déclarée, sans dossier : naît à sa première page* |
| Comment on **écrit du code** ici | conventions | [`docs-internal/conventions.md`](docs-internal/conventions.md) |
| Ce qu'un **mot** veut dire | glossaire | [`docs-internal/glossaire.md`](docs-internal/glossaire.md) |
| Ce qu'on fait sur une **instance qui tourne** | operations | [`docs-internal/operations/`](docs-internal/operations/release.md) |
| Ce qui s'est **produit**, et pourquoi | incidents | *déclarée, sans dossier : le seul récit vit dans [`operations/release.md`](docs-internal/operations/release.md)* |
| Ce qu'on **peut en faire** (consommateur) | `docs/` | gelée jusqu'à la V1 |
| La charte d'un **paquet** | — | le `README.md` de ce paquet |
| Ce qu'il reste à faire (V1) | — | [`BACKLOG.md`](BACKLOG.md) → un backlog par périmètre |
| Ce qui vient après la V1 | — | [`ROADMAP.md`](ROADMAP.md) |

**Une nature se déclare, un dossier se mérite** (ADR-0068) : deux natures n'ont pas de dossier, parce
qu'aucune n'a encore d'ensemble à ranger. Un support monte d'un cran — section, fichier, dossier —
quand la navigation le réclame, jamais par envie de rangement.

**Une décision est un journal, pas une référence.** Elle ne se réécrit pas : une coquille et un
**lien mort** se corrigent, une décision qui change s'écrit dans un **nouvel** ADR. Et elle **parle
au passé daté** — elle peut montrer une arborescence ou un chemin si c'est la photographie qui rend
la décision compréhensible, jamais comme l'état courant. La règle qui tranche : **un journal est
immuable dans ses affirmations, pas dans ses pointeurs.** Ce qui décrit le présent pour qu'on s'en
serve vit dans l'architecture, qui se remplace. `backlog/` et `audits/` sont des artefacts de
travail, sans autorité.

Le préfixe `ADR-` des fichiers de `decisions/` est un **identifiant**, pas une restriction : 30 des
67 premières décisions ne relèvent pas de l'architecture. Chacune déclare son **`Type`**, qui dit
quelle nature porte son état courant — à ne pas confondre avec sa **`Portée`**, qui dit où vit le
code concerné.

Une règle générale de style ou d'idiome ne s'invente pas ici : elle vient de `~/.code-conform/docs/`
(philosophie, langages, atomic design), qui est en **lecture seule**. Si `conventions.md` contredit
cette SSOT, c'est un écart à signaler, pas à trancher seul.

## Langue

**Tout est en français** — ADR, backlogs, commentaires, messages de commit, documentation. Le code
lui-même reste en anglais (identifiants, API, noms de fichiers), et les URL du frontend sont en
français (`/produits`).

C'est une divergence assumée avec d'autres dépôts qui imposent l'anglais : le corpus d'`atelier`
compte des dizaines d'ADR en français, et les traduire n'apporterait rien.

## Commandes réelles

**Ce qui exécute un produit le nomme ; ce qui vérifie le dépôt n'en nomme aucun**
([ADR-0066](docs-internal/decisions/ADR-0066-ce-qui-execute-nomme-son-produit.md)). Quatre dispatchers
d'un côté, les vérifications de l'autre. Sans produit, un dispatcher refuse et liste — il découvre
les produits, les surfaces et les verbes, il ne les énumère pas.

```bash
# Ce qui exécute — le produit est obligatoire
bun run dev echoppe                  # pile + migrations + seed + toutes les surfaces
bun run dev echoppe api              # une surface seule, la base monte quand même
bun run db prisme migrate            # generate · migrate · push · seed · studio, selon le produit
bun run infra echoppe down           # passe la main à `docker compose`, dans infra/echoppe/
bun run integration echoppe image    # api (Postgres jetable) · image (l'artefact publié)

# Ce qui vérifie — sans produit, jamais
bun run lint             # eslint
bun run type-check       # tsc --noEmit sur tous les workspaces
bun run test             # tous les workspaces
```

`dev` et `db` **garantissent les prérequis du produit avant de bouger** : une variable déclarée vide
dans `.env.<produit>` est un prérequis, générée si elle n'admet qu'un tirage aléatoire (marqueur
`# @genere`), refusée en la nommant si elle exige un choix
([ADR-0067](docs-internal/decisions/ADR-0067-un-prerequis-se-declare.md)). Rien à créer à la main, et
aucun `.env` à la racine.

`db <produit> push` ne fait **jamais** partie de `dev` : sur une base qui porte des entités, il
détruit leurs tables ([architecture/entites](docs-internal/architecture/entites.md)). Celui qui
édite un schéma l'appelle sciemment.

Le runtime est **Bun**, jamais Node ni npm. Un `.env` **n'est pas hérité** : Bun ne lit que le cwd,
donc tout script de sous-paquet énumère ses fichiers. Il en lit **deux**, par produit
([ADR-0065](docs-internal/decisions/ADR-0065-configuration-par-nature.md)) :
`--env-file=../../.env.<produit> --env-file=../../.env.<produit>.local`. Le premier est **versionné**
et porte des défauts qui marchent ; le second est ignoré par git, facultatif, et porte les secrets et
les écarts de la machine. Rien à copier pour démarrer.

Avant de committer : `bun run lint && bun run type-check`.

## Les gardes

Huit scripts refusent une dérive plutôt que de la documenter — `drift-guard`,
`product-isolation`, `core-passthrough`, `reserved-space`, `image-manifests`, `release-coverage`,
`registry-gap`, `docs-guard`, plus `contracts:check` pour le SDK. Chacun se lance par
`bun run <nom>`.

`docs-guard` a un périmètre **clos** : cinq vérifications nommées par
[ADR-0060 §4](docs-internal/decisions/ADR-0060-natures-de-la-documentation.md) et une sixième par
[ADR-0071](docs-internal/decisions/ADR-0071-une-decision-peut-en-corriger-une-autre.md). L'élargir
demande une décision : gardée sans frontière, une affirmation non dérivable produit du faux positif
jusqu'à ce qu'on coupe la garde.

**Leur invariant : une garde découvre, elle n'énumère pas.** Elle ne contient jamais la liste des
paquets ou des produits qu'elle traite, elle la reconstitue à chaque exécution. En ajouter une, ou en
modifier une, se fait sous cette règle — détail et table de correspondance dans
[conventions § L'outillage découvre](docs-internal/conventions.md#loutillage-découvre-il-nénumère-pas).

## Politique de commit (CRITIQUE)

**Attribution : l'auteur humain, et lui seul.** Aucun agent ne co-signe, quel qu'il soit — pas de
`Co-Authored-By` d'un assistant, pas de `Generated with`, aucune mention d'IA, d'outil ou de modèle
dans le message. Historique Git propre.

**Format** : `type(portée): description` — `feat`, `fix`, `docs`, `refactor`, `test`, `ci`, `chore`.
Un `!` avant le `:` marque une rupture.

## Méthode de travail

Décider avant de coder : question → explication → réponse construite à deux → ADR si la décision
mérite d'être figée → action. Ne pas deviner un choix métier ou technique non inférable — demander.
Demander confirmation avant tout changement d'approche.
