# Conventions de code

Capture les **choix et seuils projet non dérivables du code** (cf. philosophy §9). La SSOT des
idiomes reste `~/.code-conform/docs/` ; ce fichier ne note que ce qui est **spécifique à ce repo**
ou qui **tranche un point contextuel**. Les décisions structurantes vivent dans les
[ADR](./decisions/README.md) ; ici on capture les conventions de travail et les seuils.

## Un registre, pas une union fermée

**Quand le framework doit nommer des concepts qui appartiennent au produit, il déclare un contrat et
le produit s'enregistre.** Il n'énumère pas.

Ce motif a été découvert quatre fois séparément en préparant le découpage Échoppe / Prisme, à chaque
fois comme un couplage à défaire :

| Où | Union fermée | Devient |
|---|---|---|
| `packages/content` — `RefTarget` | `'product' \| 'collection' \| 'category'` | registre de cibles référençables ([ADR-0032](./decisions/ADR-0032-cibles-referencables.md)) |
| `core/constants/resources.ts` — `RESOURCES` | 24 entrées dont 14 de commerce | espace `entity:` ouvert ([ADR-0038](./decisions/ADR-0038-ressources-ouvertes-delegation.md)) |
| `api/plugins/rbac.ts` — `RbacAuthContext` | `admin \| customer \| apikey \| public` | registre de principaux ([ADR-0037](./decisions/ADR-0037-principaux-surfaces.md)) |
| `core/db/schema/auth.ts` — `roleScopeEnum` | `['admin', 'store']` | ~~registre~~ → union fermée, valeur corrigée en `['admin', 'public']` ([ADR-0037 amendé](./decisions/ADR-0037-principaux-surfaces.md)) |

**Le signal à reconnaître** : une union, un `pgEnum` ou une constante du framework qui énumère des
valeurs nommant des concepts d'un produit. `'product'` dans un paquet de contenu, `'store'` dans un
enum d'authentification. Le mot d'un produit dans le vocabulaire du socle.

**Le gain mesuré** : ouvrir `RefTarget` à lui seul supprime cinq points de couplage, dont un dans un
paquet publié.

**Ce n'est pas une règle universelle.** Une union fermée est juste quand le vocabulaire appartient
*vraiment* au framework — les actions `create/read/update/delete`, les verbes HTTP, les statuts d'une
machine à états qu'il possède. Le critère n'est pas « est-ce que ça pourrait grandir », c'est
**« qui décide de cette liste »**. Si la réponse est « le produit » ou « le dev qui consomme », c'est
un registre.

**Corollaire de typage** : ouvrir ne veut pas dire renoncer à la vérification. `Resource |
\`entity:${string}\`` laisse passer l'espace ouvert tout en continuant de rejeter
`permissionGuard('medai', 'read')`. Préférer un espace **préfixé** à un `| string` nu — le préfixe
sert aussi à la maintenance (`LIKE 'entity:%'` pour purger).

## Fermer un vocabulaire : le dériver d'une mesure, jamais d'une documentation

**Quand une échelle de valeurs doit être close, on l'obtient en observant ce que le code produit
réellement — pas en recopiant ce que la bibliothèque sous-jacente déclare pouvoir produire.**

Le cas d'école est `ValidationReason` : le vocabulaire vit dans `@repo/shared`, la table qui y
traduit les erreurs du validateur dans `@repo/fields/src/issues.ts`, et le test qui la remesure à
côté d'elle. Le raisonnement qui l'a fermé est en
[ADR-0050 §7](./decisions/ADR-0050-exception-jamais-reponse-http.md).

Le compte, lui, ne s'écrit pas : il bouge dès que le générateur gagne une construction ou en perd
une, sans que la règle change. La règle est la logique, pas le décompte.

La méthode, en trois temps :

1. **Mesurer** — un script jetable qui exerce chaque cas que la grammaire autorise et relève ce qui
   sort. Le même travail avait déjà servi aux 401/403 et aux 409.
2. **Regrouper par le geste attendu**, pas par le mot-clé technique. Le lecteur doit savoir quoi
   corriger, pas quel prédicat a échoué.
3. **Verrouiller par un test qui remesure** — c'est lui la garantie, pas une version épinglée. Si la
   dépendance change ses codes ou si le générateur gagne une construction, le test tombe.

**Le nom de la bibliothèque n'entre pas dans le contrat** : changer de version d'un validateur ne
doit pas être un changement de contrat.

**Deux pièges rencontrés.** Un même code technique peut recouvrir deux prédicats opposés — le `Union`
de TypeBox vaut « valeur hors liste » pour un `enum` et « mauvais type » pour un entier : on le
discrimine alors par la **forme** de la donnée, jamais par un nom. Et une échelle mesurée reste
**additive** : on l'étend quand un cas neuf apparaît, on ne l'élargit pas d'avance.

**Un vocabulaire fermé se fixe à la FABRIQUE, jamais à l'appel**
([ADR-0072](./decisions/ADR-0072-un-vocabulaire-se-ferme-a-la-fabrique.md)). Dès qu'un paquet du
socle offre à un produit de fermer un vocabulaire, l'API est une fabrique instanciée une fois —
`createFaults<Ressource, Rang>()`, `createPrincipalRegistry<Identity>()` —, pas une fonction
générique appelée n fois. Le critère est mécanique : **un paramètre de type qui apparaît dans un
argument s'infère depuis cet argument**, donc ne ferme rien. Mesuré : `notFound('nawak')` compile.

## L'outillage découvre, il n'énumère pas

Une garde, un script racine ou un workflow ne doit **jamais** contenir la liste des workspaces,
des produits ou des paquets qu'il traite. Il la reconstitue à chaque exécution. Sans cela, un
paquet créé pendant un chantier n'est couvert par rien, et l'oubli ne se voit qu'au pire moment :
`@repo/fields` a manqué au `Dockerfile` des semaines, jusqu'à faire échouer une publication sur un
dépôt par ailleurs vert.

La découverte se fait par **capacité** — le fichier qui prouve qu'un workspace sait faire quelque
chose — ou par **déclaration** — le workspace le dit dans son manifeste. Jamais par convention de
nom, qui tiendrait sans que rien ne la vérifie.

| Découvre | Par quoi |
|---|---|
| `drift-guard` | les `drizzle.config.ts` du dépôt, et lit `out` dans chaque config |
| `product-isolation` | les préfixes de paquets, sur dépendances déclarées **et** imports réels |
| `core-passthrough` | les cœurs produit par leur `drizzle.config.ts`, puis leurs points d'entrée déclarés |
| `image-manifests` | les motifs de workspace du manifeste racine, croisés aux `COPY` du `Dockerfile` |
| `contract-targets` | `contract.source` / `contract.frozen`, déclarés par le client lui-même |
| `release-coverage` | les workspaces publiables, plus les groupes `fixed` de la config changesets ; et le dépôt que leur `repository` doit nommer, par `GITHUB_REPOSITORY` en CI ou le remote `origin` |
| `template-check` | les workspaces `create-*` qui portent un `template/`, et les paquets publiables qu'il leur substitue |
| `registry-gap` | l'`IMAGE_PREFIX` et la matrice de cibles de `docker-build.yml` |
| `docs-guard` | les workspaces du manifeste racine, les scripts de chacun, les fichiers Markdown du dépôt, et le vocabulaire `Statut` avec ses réciprocités dans la méthode de documentation |

Corollaire éprouvé sur les scripts racine : `--filter '*'` plutôt qu'une énumération. L'ancien
`test` listait 14 workspaces, et un test délibérément cassé dans le quinzième sortait en **0**.

**Et une garde qui n'a jamais échoué n'est pas une garde éprouvée.** `product-isolation` sort en
succès silencieux tant qu'un seul scope possède une application : elle a donc passé des mois au vert
en lisant du TEXTE — un `source.includes('@echoppe/')` — au lieu de lire du code. Sa première
exécution réelle, le jour où `prisme-api` est né, a refusé un **commentaire** qui citait l'autre
produit pour expliquer pourquoi il ne s'en servait pas : une garde qui interdit de nommer la
frontière interdit de l'expliquer. Écrire une garde dont la condition d'activation n'existe pas
encore demande donc de la faire échouer exprès, sur une sonde, avant de la croire.

Un `Record<Clé, …>` exhaustif joue le même rôle dans le type : une clé ajoutée sans entrée ne
compile plus. C'est la version compilée du même principe.

## Écrire de la documentation

Ce fichier dit comment on écrit du **code**. Comment on écrit de la **documentation** — quand une
page mérite d'exister, où elle va, ce qui la périme — vit dans la
[méthode de documentation](./README.md), avec la tenue des backlogs.

## Où vit un fichier

**Un fichier appartient au module de son concept, pas à celui qui l'utilise.** Plusieurs
consommateurs, c'est une dépendance entre modules — normal. Le transverse n'accueille que ce
qu'**aucun concept ne revendique** ([ADR-0042](./decisions/ADR-0042-structure-api-modules.md)).

**Test d'admission dans un dossier transverse — les deux clauses :**

1. ≥2 modules le consomment ;
2. **aucun concept ne le revendique.**

La clause 2 est la plus importante et c'est celle qu'aucun nom de dossier ne porte. Compter les
consommateurs ne suffit pas : `personalization` en avait trois (panier, produits, commande) et
appartient au catalogue ; `visibility` en avait deux, tous deux du catalogue. C'est l'absence de ce
test qui a fabriqué `utils/` — 7 fichiers sur 11 y touchaient la base.

**Le signal à reconnaître** : un dossier dont le nom désigne un *statut* (« ce qui ne rentre pas
ailleurs ») plutôt qu'une *nature*. `utils/`, `helpers/`, `common/`, `misc/`. Un fichier à un seul
consommateur appartient à ce consommateur, jamais au dossier partagé.

**Corollaire sur la profondeur** : un concept naît fichier et devient dossier quand il porte
plusieurs natures. Pas d'arborescence posée d'avance (philosophy §4 appliquée à l'arbre).

## Ce qu'un module importe, et ce qu'on lui injecte

**Le graphe d'imports fait partie du contrat d'un module.** Un import au niveau module — pas dans une
fonction — s'exécute chez tous ses consommateurs, y compris ceux qui n'appelleront jamais le code
concerné. `@repo/pages` refusait de se charger sans `DATABASE_URL` pour cette seule raison, quand
`@repo/auth` avait déjà résolu le même problème : ce qu'un module tire à l'import est une exigence
qu'il impose, au même titre que sa signature.

**Une dépendance dont le comportement dépend d'un état externe s'injecte** — configuration, base,
horloge, réseau. Non injectée, elle déplace la sûreté de la structure vers un état de donnée
circonstanciel, et cet état finit par changer : `@repo/communication` fabriquait son adapter depuis
la configuration en base derrière un singleton de module, et ce qui protégeait les tests n'était pas
l'architecture — c'était qu'aucune configuration n'existait encore. Valider la donnée ne remplace pas
l'injection : cela borne ce que la dépendance reçoit, pas **qui elle est**. Un helper déterministe et
sans effet n'a rien à injecter.

## Structure des packages

### Un contrat typé ne protège que ses consommateurs typés

Toute frontière qui **reparse** un contrat au lieu de l'importer est un point de rupture silencieux :
le compilateur ne peut pas avertir un paquet publié sans dépendance quand le contrat bouge. C'est
arrivé — `@axiome-apps/atelier-content` filtrait des `blockers` sur `typeof === 'string'` ; le jour où ils
sont devenus des objets structurés, le filtre les a tous éliminés sans bruit, et `content check`
annonçait un registre synchronisé alors qu'il refusait tout.

La règle qui en sort : quand une frontière reparse, le garde-fou vit **au point exact où la faute se
commettrait** (ADR-0053), pas dans un registre tenu à part.

### La charte d'un paquet vit dans son `README.md`

Tout paquet **interne** (`private: true`) porte un `README.md` qui énonce sa raison d'être, sa
frontière — ce qui lui appartient et ce qui appartient à son consommateur —, ses dépendances et leur
justification, et les ADR qui le régissent.

Le barrel (`src/index.ts`) ne reprend **pas** ce raisonnement. Il garde deux ou trois lignes
**impératives** — la règle, pas son argumentation — et renvoie au README :

```ts
// @repo/fields — la grammaire d'un champ.
// Ni route, ni table, ni accès base : voir README.md.
```

Les deux supports ne s'adressent pas au même lecteur. Le barrel est lu par qui s'apprête à violer la
frontière : la règle doit s'y trouver au point de violation. Le README est lu par qui décide
d'utiliser, d'extraire ou de publier le paquet, et peut porter ce qui n'a pas sa place en tête d'un
fichier source. Dupliquer le raisonnement dans les deux le fait diverger — constaté et corrigé sur
`@repo/fields`.

**Exception — les paquets publiés.** Pour `@axiome-apps/atelier-content`, `@axiome-apps/echoppe-client` et
`create-echoppe`, `README.md` est la page npm : elle s'adresse à un consommateur externe et ne doit
pas porter d'histoire interne (numéros de tickets, ordre d'extraction, dettes). Leur charte reste
dans le barrel.

### `packages/ui` — composants d'interface partagés

Le cadre vient d'[ADR-0078](./decisions/ADR-0078-un-paquet-d-interface-commun-des-accents-au-choix.md).
Ce qui suit est propre à ce dépôt.

**Le statut d'un composant s'écrit dans le composant.** Première ligne du fichier :
`<!-- @statut mvp -->`, avec l'une des trois valeurs `mvp`, `fait`, `atelier`. Aucune liste ne le
redit ailleurs : un état tenu à part diverge du code.

**Un composant `mvp` est basique, pas négligé.** Il n'utilise que des jetons, se manipule au clavier,
porte ses rôles et attributs ARIA, et montre son focus. Ce qu'il reporte, ce sont les finitions.

**Passer à `fait` ou `atelier` se fait composant par composant**, en retirant `mvp` sans changer ses
propriétés ni ses événements, pour qu'aucun écran qui l'emploie ne bouge.

### `packages/echoppe-core` — slicing horizontal assumé (pour l'instant)

`core` est organisé par **couche technique** : `db/schema/*`, `adapters/<famille>/*`, `services/*`,
`utils/*` — **pas** en `domain/<concept>/` (slicing vertical DDD). C'est un **écart conscient** vs
philosophy §6 / typescript.md §8, acté ici :

- **Pourquoi maintenant** : `core` a un seul consommateur (l'API). La première implémentation reste
  concrète et minimale (philosophy §4) ; introduire `domain/product/{Product.ts, Product.schema.ts,
  Product.repository.ts}` par anticipation serait une abstraction non justifiée.
- **Seuil de bascule** : on passe au slicing vertical `domain/` **quand le wiring se duplique** —
  typiquement à l'arrivée d'un 2ᵉ consommateur de `core` (worker, CLI de maintenance, job externe)
  qui recompose la même logique métier hors des routes. C'est le signal #1 de typescript.md §4.
- **Suivi** : refactor différé, tracé en tâche dédiée. À rouvrir formellement (ADR) avant exécution.

### `apps/echoppe-api` — modules Elysia + SSOT contrat

Structure dérivée de la doc Elysia ([ADR-0042](./decisions/ADR-0042-structure-api-modules.md), en
application d'[ADR-0041](./decisions/ADR-0041-hierarchie-autorites.md)) : `modules/<concept>/` avec
`index.ts` (controller), `service.ts` (logique), `model.ts` (validation). Un module par concept que
l'utilisateur nomme spontanément — « 1 instance Elysia = 1 controller ».

Pas de `routes/`, `models/`, `utils/`, `plugins/` ni `services/` : ce sont des couches techniques,
que la doc Elysia déconseille explicitement. `lib/` accueille le non-métier transverse et rien
d'autre — écart assumé vs le `utils/` que le schéma d'Elysia *montre* sans jamais le définir.

**Trois formes de module**, selon ce que le concept porte réellement. Un concept naît fichier et ne
devient dossier que quand il porte plusieurs natures ; le dossier ne se subdivise que quand il porte
plusieurs enfants.

| Forme | Quand | Exemples |
|---|---|---|
| un `index.ts` | une seule surface | `contact`, `stock`, `shipping`, `cart` |
| plusieurs contrôleurs composés par `index.ts` | plusieurs surfaces au même concept | par public : `auth` (`admin` + `customer`), `order`, `page`, `menu` · par sous-concept : `media` (`folder` + `item` + `asset`) |
| terme parent **sans** `index.ts` | le dossier n'a pas de surface propre, seulement des enfants | `content` (`definition`, `page`), `catalog` (`product`, `category`, `collection`, `option`) |

Un terme parent n'accueille de fichier que si **aucun de ses enfants ne le revendique** — c'est la
règle de propriété appliquée un cran plus bas. `catalog/visibility.ts` y est parce qu'il sert la
catégorie *et* la collection ; `catalog/model.ts` parce que ses schémas croisent produit, variante
et option.

Quand plusieurs contrôleurs partagent un préfixe, **l'ordre de composition dans `index.ts` est
significatif** : Elysia laisse la dernière déclaration l'emporter, donc une route statique doit
précéder la route à paramètre qui l'absorberait (`/media/folders` avant `/media/:id`).

`model.ts` (TypeBox) = SSOT du contrat : validation runtime **+** OpenAPI **+** inférence Eden.
Une donnée `jsonb` typée côté `core` **et** validée côté `api` suit le pattern à double
représentation verrouillée (interface core + TypeBox api + guard `Static<> extends`) —
cf. [ADR-0020](./decisions/ADR-0020-colormetadata-double-representation.md).

### `apps/echoppe-admin` — atomic + composables

Le cadre vient d'[ADR-0016](./decisions/ADR-0016-conventions-front-admin.md) et de la SSOT personnelle
(`atomic-design.md`) : atomic design, organisms « dumb » (props in, events out), **imports directs**
des composants Vue (pas de barrel — mais barrel toléré pour composables, types et utils), variants en
`Record<Variant, classes>`. Rien de tout cela n'est redit ici.

Ce qui suit est **propre à ce dépôt**, et ne se déduit d'aucune règle générale.

**Un composable par feature, en trois fichiers.** `composables/<feature>/` porte `types.ts` (les
types de la feature), `use<Feature>.ts` (l'implémentation) et `index.ts` (le barrel). Le corps du
composable est découpé par des bannières de commentaires — `STATE`, `COMPUTED`, `API OPERATIONS`… —
qui donnent le même ordre de lecture à tous. Référence : `composables/media/`.

**Les types d'API ne s'écrivent pas à la main, et ne s'extraient plus en ligne.** Les helpers de
`src/types/api.ts` (`ApiData`, `ApiItem`, `ApiPaginatedItem`) portent l'extraction depuis les
réponses Eden. La forme longue — `NonNullable<Awaited<ReturnType<typeof api.x.get>>['data']>` écrite
sur place — est un reliquat : elle ne survit que dans `views/UserEditView.vue`.

**Une vue orchestre, elle n'implémente pas.** Elle branche le composable, tient l'état d'interface
local, et distribue aux organisms. Même convention de bannières que les composables — `UI STATE`,
`COMPOSABLE`, `LIFECYCLE`. Référence : `views/MediaView.vue`.

## Gestion des erreurs

- **Erreur métier attendue** = valeur de retour typée via `status(4xx, …)` à la frontière Elysia
  (ex. 404 produit introuvable, 400 personnalisation invalide). Pas d'exception pour un cas nominal.
- **Erreur exceptionnelle** = `throw`, capturé à la frontière (ex. `verifyWebhook` d'un adapter qui
  lève sur signature invalide → `catch` route → 400). Try/catch async **aux frontières**, pas par
  réflexe partout.
- Jamais de catch silencieux. Pas de `console.log` de debug en prod (les logs structurés
  `[Contexte] …` sont volontaires).
- **Le `message` d'une exception n'entre jamais dans un corps de réponse**
  ([ADR-0050](./decisions/ADR-0050-exception-jamais-reponse-http.md)). Une faute qui traverse HTTP est une
  valeur structurée — union discriminée plate sur `code` — dont chaque surface rend le texte. Le
  domaine n'écrit pas d'interface. **Migration terminée** : le contrat ne porte plus de champ
  `message`, et le serveur n'écrit plus de français. Trois surfaces tiennent leur catalogue —
  administration, CLI `@axiome-apps/atelier-content`, et le repli de chacune.
- **Un `try` ne couvre que ce qui peut échouer de la faute de l'appelant.** Une portée trop large
  requalifie nos pannes en fautes client : le webhook rendait 400 sur une panne de base, ce qu'un
  provider de paiement lit comme un refus définitif — il cessait de réessayer. Ce qui échoue de notre
  côté doit remonter au gestionnaire global et sortir en 5xx.
- **Les règles de conception d'une faute** (unité migrable, classement par la garde, opérandes
  minimaux, réduction selon l'audience) sont consolidées en
  [ADR-0050 §7](./decisions/ADR-0050-exception-jamais-reponse-http.md).
- **Un produit COMPOSE son vocabulaire de fautes** : le socle porte la forme et les codes qui valent
  pour tous, le produit unit les siens ([ADR-0070](./decisions/ADR-0070-un-produit-compose-son-vocabulaire-de-fautes.md)).
  Un code qui nomme une chose qu'un autre produit n'a pas — une variante, une personnalisation
  marchande — n'a rien à faire dans le socle : il obligerait l'autre à l'annoncer dans son contrat
  publié sans jamais l'émettre.
- **Une frontière se paramètre sur LA FAUTE, jamais sur le vocabulaire dont elle est faite**
  ([ADR-0070](./decisions/ADR-0070-un-produit-compose-son-vocabulaire-de-fautes.md)). Corps d'erreur,
  dépendances d'un paquet de routes, schéma injecté : la contrainte est « ceci porte un `code` », pas
  `Fault<Ressource, Rang>`. L'axe du socle est l'axe naturel, et il est faux : dès qu'un produit
  compose, son union est plus large que celle du socle et ne s'y range plus.
- **Les constructeurs de la forme vivent au socle, dans une fabrique** que le produit instancie sur
  son vocabulaire avant d'y joindre les siens
  ([ADR-0072](./decisions/ADR-0072-un-vocabulaire-se-ferme-a-la-fabrique.md)). Ils rendent le membre
  précis qu'ils bâtissent, et le verrou d'exhaustivité reste dans le produit.

## Frontière de validation

Une seule frontière (philosophy §5) : **TypeBox/Elysia** à l'entrée HTTP
([ADR-0015](./decisions/ADR-0015-validation-typebox.md)). Pas de Zod (retiré de `core`/`shared`, deps
mortes). En interne, on **truste** la donnée déjà parsée. `slugify`/dédup et autres normalisations
sont des transformations, pas des revalidations.

## Providers & frontière HTTP

`payments`/`shipping`/`communications` ne sont pas « le métier du paiement/livraison » mais la
**frontière HTTP mince** vers le provisionner (adapters, [ADR-0011](./decisions/ADR-0011-adapters-providers.md)).
Ajouter un provider = un adapter + une entrée dans la SSOT `PAYMENT_PROVIDERS`, **zéro route**
(webhook paramétrique `/:provider`). Seules restent des routes : création de session (secret serveur
+ montant autoritaire), webhook (le provider nous rappelle), config/statut/refund admin.

## Seuils (non chiffrés)

Pas de seuil dur sur lignes/fichiers (philosophy §9) : un fichier/fonction « lourd » est un **signal
de revue**, pas une violation. Le découpage suit la lisibilité et la duplication **réelle** (≥2
occurrences déclenchent la factorisation, pas l'anticipation).

## Tests

Filet **lean anti-régression** (esprit CI/CD, sans gonfler la CI) : `bun test` intégré, sauf pour
`@repo/ui` et pour les composants d'`apps/prisme-admin`, qui utilisent Vitest parce que Bun ne compile pas
les `.vue`. Dans `prisme-admin`, le partage est lisible au nom : `*.test.ts` (logique pure, `bun test`,
sous `src/lib`) et `*.spec.ts` (composants, Vitest). Un test qui a
besoin d'une base vit dans `apps/<produit>-api/tests/`, jamais sous `src/` : `bun run test` doit passer
sans base. Suite d'intégration via `bun run integration <produit> api` sur **base Postgres jetable
éphémère** (conteneur dédié, **jamais** la base dev ni `dpc-*`/5432). Les routes auth-gated d'Échoppe se
testent **sans Redis** en injectant user+rôle+session Postgres et le cookie `echoppe_admin_session`
(owner bypass). Chaque capacité ajoute 1–2 assertions ciblées (contrat + comportement clé), rien de plus.

## Contrat SDK — régénération & garde anti-dérive

Le SDK figé (`packages/echoppe-client/src/{openapi,models,facade}.ts` + `openapi.json`) **dérive des routes**.
Ne jamais l'éditer à la main : `bun run contracts` boote l'app pure offline (`serve-contract`),
régénère, et remplace le rituel manuel `:8101`. `bun run contracts:check` fait de même **puis échoue
si les types figés ont bougé** — garde anti-dérive en CI (`ci.yml`, miroir du drift-guard Drizzle),
qui attrape « route changée, SDK oublié » dès la PR. `openapi.json` n'est pas gardé (bruit cosmétique
`additionalProperties` de TypeBox) — seuls les types dérivés le sont, comme le gate release T4.

**Ne jamais nommer un segment de route comme un verbe HTTP** — `options`, `get`, `post`. Le client
Eden interprète alors l'appel comme la méthode du même nom : `api.x({ param })` déclenche un
`OPTIONS` au lieu de passer le paramètre. La vérification de types ne le voit pas ; c'est le site
d'appel qui casse à l'exécution (ADR-0007).

## Configuration & exploitation (self-host)

**Validation env au boot.** `apps/echoppe-api/src/env.ts` est un **garde-fou fail-fast** importé EN PREMIER
par `index.ts` (avant tout import de `@echoppe/core`, dont le client DB throw sur `DATABASE_URL`
absente). Il refuse le démarrage avec un message clair si une variable **critique** manque :
`DATABASE_URL`, `ENCRYPTION_KEY` (32 octets base64). Les optionnelles ont des défauts sûrs. Autonome
(n'importe pas core) pour pouvoir s'exécuter avant lui. Non chargé par `app.ts` (pure) ni les tests.

**Sauvegarde et restauration** relèvent de l'exploitation, pas des conventions :
→ [runbook/sauvegarde.md](./operations/sauvegarde.md).

## Installer et verrouiller

**Le dépôt ne déclare aucun `packageManager`** : installez avec ce que vous voulez — bun, pnpm, npm,
yarn. Les workspaces sont déclarés deux fois, en `workspaces` et en `pnpm-workspace.yaml`, pour que
les deux familles d'outils les voient.

**Un seul lockfile est commité, `bun.lock`.** Les autres sont ignorés par git, et le `.gitignore`
dit pourquoi — celui que votre outil produit reste local, il n'engage personne d'autre.

Quel runtime exécute quelle couche n'est pas une convention mais une propriété du système :
→ [architecture § Runtime et distribution](./architecture/overview.md).
→ [ADR-0003](./decisions/ADR-0003-runtime-pm.md).

## Nommage & Git

Code/API en **anglais**, URLs storefront en **français** (`/produits`), UI en français. Messages de
commit en **français**, **aucune mention d'IA/assistant** (seul le nom de l'utilisateur). Commit
oui, **push jamais** sans demande explicite.

Préfixes de branches et de commits (repris de l'ancien `CONTRIBUTING.md`, supprimé au passage
du dépôt en privé — plus de contribution externe) :

```
feat/…      feat: ajouter le support des variantes produit
fix/…       fix: corriger le calcul du panier
docs/…      docs: mettre à jour le guide d'installation
refactor/…  refactor: simplifier la gestion des médias
```
