# Backlog — socle partagé

Travail sur les packages, contrats et décisions qui concernent Échoppe et Prisme. Une abstraction
nouvelle doit avoir deux usages réels ; à défaut, elle reste dans le produit qui la porte.

## L'ordre du moment

Le discriminant : **ce qui change une FORME passe avant Prisme, ce qui change un COMPORTEMENT peut
passer après.** Refactorer une forme avec deux consommateurs coûte double — deux produits à migrer,
deux suites à réécrire, une décision qui doit satisfaire les deux. Corriger un comportement coûte
pareil quel que soit le moment.

D'où quatre chantiers en tête de file, marqués **⏩ avant Prisme** ci-dessous. Deux sont **faits** :
le barrel de réexport du cœur — 54 symboles retournés à leur paquet, `bun run core-passthrough`
refuse leur retour — et le singleton de `@repo/communication`, devenu un acteur composé au
démarrage.

Le troisième est **fait** : [ADR-0059](../decisions/ADR-0059-nom-nu-et-prefixe-de-scission.md) a scindé
`@repo/pages` en `@repo/pages-registry` — vocabulaire et logique, **sans `@repo/db` dans son
manifeste**, donc l'import ne résout même pas — et `@repo/pages`, qui garde les tables, le cache,
`syncRegistry`, `page-service` et `reference`. `compileSections` et `definitionToSchema`, que rien ne
couvrait, sont désormais testées sans base ni `DATABASE_URL` factice.

Le quatrième, la **prose**, est **fait** : le moteur est publié sous `@axiome-apps/atelier-prose`,
l'administration le consomme — un `richText` s'édite avec sa source, son aperçu et ses constats — et
`defineDirective` a rejoint `defineSection`. Détail en § Contenu config-as-code.

Les quatre étant faits, la tête de file est le [vertical slice Prisme](./prisme.md), **commencé le
2026-08-24** : son squelette boote, et `product-isolation` garde depuis une vraie frontière au lieu
de sortir en succès silencieux. Il débloque à lui seul les décisions suspendues à un second
consommateur — dont la garde des credentials
([ADR-0051](../decisions/ADR-0051-garde-credentials.md)), qui conditionne explicitement son choix à deux
usages réels.

Deux tâches de la § Documentation et gouvernance passent **avant la suite du slice** (🔴) : la
méthode de documentation avec le solde du contexte agent, et l'arbitrage sur le contrat de faute.
La première parce qu'elle conditionne la façon d'écrire tout le reste ; la seconde parce qu'elle
décide s'il faut ajouter une couche au corpus, ce qui ne se rattrape pas après coup.

Le durcissement de la § Sécurité n'attend rien et peut avancer en parallèle : il ne change aucune
forme.

Cette section est périssable — elle disparaît quand le vertical slice tourne.

## Workspace et outillage (`atelier`)

Le conteneur, distinct des produits qu'il héberge. Le principe qui gouverne cet outillage —
**il découvre, il n'énumère pas** — est acquis et consigné dans les
[conventions](../conventions.md#loutillage-découvre-il-nénumère-pas).

- [ ] 🟠 **`dev`, `db:*`, `test:api` et `test:image` restent câblés sur Échoppe** (`--cwd apps/echoppe-*`,
  `packages/echoppe-core`), et Prisme a dû se ranger à côté sous un préfixe — `dev:prisme`,
  `prisme:db:*`. Deux conventions cohabitent donc à la racine : le produit implicite et le produit
  nommé. C'est tenable à deux produits, et ça ne l'est déjà plus si on relit `bun run db:push` sans
  savoir laquelle des deux bases il vise.
- [ ] 🟠 **Distribution mono-produit** : `Dockerfile` (les `COPY packages/*/package.json` énumérés,
  cible `api` nue, user système `echoppe`), `docker-build.yml` (`IMAGE_PREFIX`), `release.yml`
  (version runtime = `apps/echoppe-api/package.json`), `ship.ts` (4 canaux Échoppe) et
  `compose.yaml`. **Ce n'est pas de l'abstraction par anticipation** : `apps/prisme-api` existe et
  tourne — auth, RBAC, clés d'API, audit, un `build` et un `start` —, il ne lui manque que le moyen
  d'être empaqueté. Invoquer « pas de second artefact » ici est circulaire : Prisme n'aura jamais de
  cycle de publication tant que rien ne sait le construire. Le périmètre est acquis — un produit se
  déploie, et [ADR-0052](../decisions/ADR-0052-surfaces-exploitation-image-unique.md) pose une image
  runtime **par produit**. Ce qui reste ouvert est la seule forme : un fichier paramétré, ou un par
  produit.

  Deux pièges à connaître avant d'y toucher, tous deux vérifiés sur la donnée réelle : ne jamais
  renommer un volume Compose, la donnée de production y est attachée ; et **le nom de projet Compose
  dérive du nom du dossier de travail**, si bien qu'un simple renommage de répertoire détache la pile
  de ses volumes — les conteneurs survivants masquent la bascule jusqu'à ce qu'on les recrée sur une
  base vide.
- [ ] 🟡 **`docs/` est le site d'Échoppe** (`@echoppe/docs`, 22 fichiers), pas la doc du workspace.
  À trancher avec `prisme-admin`.
- [ ] 🟡 **La garde d'isolation s'endort sous deux produits.** Elle sort en succès silencieux tant
  qu'un seul scope possède une application — donc dès que le squelette `prisme-*` disparaîtra, et
  jusqu'au vrai `prisme-api`.
- [ ] 🟠 **Passer le serveur PostgreSQL de 17 à 19.** Tant qu'aucune boutique n'est publique, c'est
  le moment le moins cher : seules les bases locales et l'instance `dpc` portent des données. Touche
  les deux piles, le gabarit de `create-echoppe`, la CI et les suites jetables. À vérifier avant : les
  images officielles ont changé l'emplacement des données à partir de la 18, et les volumes montés sur
  `/var/lib/postgresql/data` en dépendent.
- [ ] 🟡 **Versions majeures en attente** (relevé du 2026-11-30) : `postgres` (le pilote JavaScript,
  pas le serveur) 3 → 4, `stripe` 22 → 23, `ioredis` 5 → 6, `@tanstack/vue-table` 8 → 9,
  `@changesets/cli` 2 → 3, et le serveur Redis 7 → 8. Notes de rupture non lues.
  `elysia-rate-limit` 5 attend Elysia 2, encore en version candidate.
- [ ] ⚪ **TypeScript 7 attend ses outils.** La 7.0 ne fournit pas l'interface de programmation dont se
  servent la vérification de Vue, d'Astro et le lint. À réexaminer à la sortie de la 7.1.
- [ ] ⚪ **9 alertes `bun audit` dans `vite` et `esbuild`**, vraisemblablement tirés par VitePress 1.
- [ ] 🟡 **Dette Biome** : `$schema` toujours figé en 2.3.9 (`biome.json:2`) alors que la dépendance
  est en `^2.5.2` — `biome migrate` reste à passer. Le volet `linter.rules.recommended` est en
  revanche **caduc** : le bloc est désormais réduit à `"linter": { "enabled": false }`, il n'y a plus
  de règle à migrer. Ce qui subsiste de ce choix, c'est que l'organisation automatique des imports
  venait de `biome check` et disparaît avec le linter — `biome format` ne la fait pas.
- [ ] 🟡 **18 warnings ESLint** : 17 `no-non-null-assertion` (statut inchangé, la règle était déjà
  en `warn` sous Biome) et 1 `vue/no-v-html` dans la doc — celui-ci est un signal de sécurité.

## Deux produits sur un poste — chantier en cours

Instruit avec l'auteur les 2026-08-24 et 25, en marge du vertical slice Prisme. **Décidé** : chaque
produit possède **sa pile Compose** — sa base dédiée, son Redis éventuel, son API (cœur + spécifique).
Et `dev:<produit>` lance tout ce qu'il faut pour que le produit tourne, base et migrations comprises,
faute de quoi le développeur code à l'aveugle. Ce qui **vérifie** ne nomme aucun produit ; ce qui
**exécute** nomme le sien.

**Profil `release` retiré le 2026-08-25.** Il annonçait, dans `compose.yaml` comme dans
[ADR-0004](../decisions/ADR-0004-migrations-release.md) §2, prouver qu'une image publiée « boote en base
vierge ». Vérifié : son service pointait le postgres **du poste**, la base `echoppe` et son volume —
donc une base déjà migrée par les `db:push` locaux, sans qu'aucun runbook ne demande de la vider. La
preuve est faite, et plus complètement, par `apps/echoppe-api/scripts/test-image.ts` (Postgres
éphémère, T2 base vierge, T3 montée depuis `:latest`, T4 parité du contrat, T5 idempotence), qui
tourne en CI comme gate de publication. C'est l'achèvement d'un déplacement commencé par
[ADR-0054](../decisions/ADR-0054-ports-rang-de-pile.md), non son inversion.

Acté par [ADR-0066](../decisions/ADR-0066-ce-qui-execute-nomme-son-produit.md), qui porte l'ensemble du
chantier. ADR-0004 §2 a reçu son pointeur daté.

**Bascule des volumes : on repart à vide, décidé le 2026-08-25.** Une pile par produit veut un nom de
projet Compose par produit, et le projet actuel (`atelier`, dérivé du nom du dossier) porte
`atelier_echoppe-data` / `atelier_echoppe-redis`. Ces volumes seront détachés — assumé : c'est une
base de **développement**, que `db:push` + `db:seed` reconstruisent en quelques secondes. Payer une
migration pour elle installerait l'idée inverse, qu'elle compte. `dpc_*` n'est jamais touché.

- [ ] 🟢 **Trancher l'ordre des mappages d'infrastructure entre produits.** Aujourd'hui Échoppe a le
  rang bas — `5432:5432`, `6379:6379` — et Prisme le suivant, `5433:5432`. C'est l'ordre d'écriture
  du dépôt, pas une décision : l'ordre **logique** est l'inverse, le CMS avant le e-commerce
  ([ADR-0058](../decisions/ADR-0058-fraternite-des-produits.md)).

  **Sans enjeu technique** : seul le port publié sur l'hôte peut entrer en collision, le port
  interne du conteneur ne bouge jamais ([ports](../architecture/ports.md)). C'est une question de
  cohérence de lecture, à trancher vite et à ne pas laisser traîner — chaque service d'infra ajouté
  d'ici là fige un peu plus l'ordre actuel.

- [ ] 🟠 **Aucun parcours de migration de données pour un exploitant.** Corollaire relevé en actant
  la bascule ci-dessus : le jour où une version renomme un volume, un projet Compose ou une base, une
  boutique installée n'a **aucune procédure** à suivre — le dépôt sait seulement dire « ne jamais
  renommer ». C'est le lot de tout produit qui dure, et ça ne se règle pas au moment où ça arrive.
  À instruire avant la `1.0`, avec la sauvegarde ([runbook](../operations/sauvegarde.md)).

### L'ordre d'exécution

Décidé avec l'ADR. Chaque lot se vérifie avant le suivant ; aucun ne touche de donnée sauf le
premier, qui la détache volontairement (bascule assumée ci-dessus).

Les quatre lots sont faits — les piles, le lanceur, la documentation, `COPY --parents`. Le contenu
et la taille de l'image sont identiques à l'octet près (650 entrées, 170 950 445 octets), et le gate
a rejoué T2, T4 et T5 en vert ; T3 n'a pas pu tourner sur le poste, qui n'est pas authentifié sur
GHCR — la CI l'est.

Hors lots, et à ne pas anticiper : l'image de Prisme. `apps/prisme-admin` est une sonde — il n'y a
pas de second artefact dont extraire ce qui serait commun.

- [ ] 🔴 **Huitième garde : une table partagée a la même forme dans tous les cœurs.** `drift-guard`
  compare chaque cœur à SES migrations, jamais les cœurs entre eux — vérifié le 2026-08-25 sur son
  code. Or au runtime un produit n'applique que ses propres migrations : la même table partagée a
  donc **deux historiques indépendants**, et deux `✓` ne garantissent pas la même colonne, la même
  contrainte, ni le même défaut.

  **Ce qu'une divergence voudra dire n'est pas toujours « erreur ».** Ce peut être le signal que les
  besoins des deux produits ont divergé et que la table doit se scinder — une capacité qui n'était
  commune que par coïncidence. La garde doit donc *nommer la divergence*, pas la qualifier : c'est à
  la lecture qu'on tranche entre la correction et la scission. Point d'attention pour la suite.


## Distribution npm

Tranché par [ADR-0062](../decisions/ADR-0062-scope-et-critere-de-publication.md), complété par
[ADR-0063](../decisions/ADR-0063-appartenance-des-paquets.md) — le scope dit qui publie, le nom dit à quoi
le paquet appartient. Les renommages sont appliqués et servis par npm, et les anciens noms sont
dépréciés — onze versions, tout l'historique, pas seulement la dernière. On n'a rien dépublié : une
suppression casse qui a épinglé et n'apprend rien à qui tombe sur le 404, quand une dépréciation
porte le nom du remplaçant à chaque `install`. npm ne l'aurait de toute façon plus permis en
libre-service passé 72 heures.

- [ ] 🟡 **`scripts/ship.ts` porte une table `canal → nom` en dur** — l'énumération que les gardes du
  dépôt s'interdisent par ailleurs. Elle a déjà coûté une ligne à la publication de la prose. Les
  unités se découvrent (`scripts/lib/release-units.ts` le fait déjà pour deux gardes) ; reste à leur
  donner un nom court, qui est la seule chose que la table apporte.
- [ ] 🟠 **Les quatre paquets publiés n'ont ni `repository`, ni `homepage`, ni `bugs`** — leur page npm
  ne renvoie nulle part. À corriger, mais `repository` pointerait aujourd'hui vers un dépôt **privé**,
  donc vers un 404 : lié à la question du transfert vers `Axiome-Apps` et de la visibilité du dépôt,
  qui conditionne aussi le redéploiement de la doc sur Pages.
- [ ] 🟡 **Garder les règles d'ADR-0062** : qu'un paquet publié porte ses métadonnées, et qu'un
  `@repo/*` ne devienne pas publiable par distraction. Aucune ne l'est aujourd'hui.

## Contenu config-as-code

La prose est **branchée** ([ADR-0061](../decisions/ADR-0061-prose-directives-declarees.md),
[ADR-0064](../decisions/ADR-0064-frontiere-de-validation-de-la-prose.md)) : moteur publié, administration
qui l'édite, verbe d'authoring livré. Ce qui suit n'est pas un reste du chantier : ce sont les deux
gardes qu'aucun des deux ADR n'a posées, et des sujets voisins.

Note conservée parce qu'elle a déjà égaré ce backlog une fois : **aucun `richText` n'est en HTML**,
le champ est tenu pour du Markdown partout où il passe. Le seul HTML du dépôt est
`product.description`, une colonne du catalogue hors du modèle de champs que **rien ne rend** —
c'est la ligne qui suit, et c'est un autre sujet.

- [ ] 🟠 **Trancher le sort de `product.description`** : convertir son HTML ou repartir de zéro. À
  décider sur la donnée réelle, pas sur le seed. TipTap n'a qu'un appelant — `ProductInfoCard.vue:30`
  — et le coût de sortie ne sera jamais plus bas.
- [ ] 🟡 **Garder l'arbre hors de la base.** Rien n'empêcherait de cacher l'arbre parsé à côté du
  texte « pour la performance » : ce serait revenir à un format propriétaire avec deux sources de
  vérité, et **aucun test ne tomberait**. Seule dérive qui détruirait la thèse d'ADR-0061.
- [ ] 🟡 **Vérifier qu'un paquet partagé n'émet jamais de `class` depuis la prose** — les directives
  se stylent par leur `data-*` (ADR-0061 §5). La redéfinition du noyau, elle, **est gardée** :
  `defineDirective` la refuse, et un test le parcourt directive par directive.
- [ ] 🟡 **Type-gen du DSL** pour les sections et composants de front — l'inférence est livrée, la
  génération explicite reste à trancher.
- [ ] 🟡 Menus imbriqués, champs custom, fichiers/assets et i18n des enums.
- [ ] 🟡 Durcir les clés API et documenter la portabilité liée à PostgreSQL/`jsonb`.

## Couverture des paquets partagés

- [ ] 🔴 **Couvrir `@repo/pages`** : quatorze fonctions exportées, **zéro fichier de test** — mesuré
  le 2026-08-25, et c'est le seul cas net du dépôt. `@repo/db` n'expose qu'un wrapper de vingt
  lignes autour de Drizzle, `@axiome-apps/echoppe-client` est généré et gardé par `contracts:check`,
  `@repo/assets` et `@repo/identity` ne portent qu'un schéma.

  Ce n'est pas une dette de confort. Vérifié le même jour : en retirant le filtre
  `status = 'published'` de `findPublishedPageBySlug` — une fuite des brouillons sur la surface
  publique d'Échoppe — `lint`, `type-check`, les tests unitaires, les gardes **et les 197 tests
  d'intégration** passent tous au vert. Et c'est le paquet qu'un contributeur Prisme touchera en
  premier, sans avoir aucune raison de regarder du côté d'Échoppe.

  Priorité aux fonctions qui décident d'une **visibilité** : `findPublishedPageBySlug`,
  `listPublishedPages`, `validateSectionData`.

## Architecture et contrats

- [ ] 🔴 **Supprimer un utilisateur est impossible dès qu'il a été journalisé.** Trouvé le
  2026-08-28, et **prouvé en transaction annulée** sur la base de développement d'Échoppe :
  `audit_log.user` porte `NO ACTION`, là où `session.user` cascade et `api_key.created_by` passe à
  `null`. Or toute connexion écrit `user.login`. `DELETE /users/:id` supprime les sessions, puis
  échoue sur la clé étrangère — l'exception remonte au gestionnaire global et sort en 5xx.

  Concerne les **deux** produits : la table et la contrainte vivent dans `@repo/auth`, et les deux
  bases portent la même règle.

  Ce n'est pas un correctif mécanique : le journal d'audit est précisément ce qu'on garde, et le
  vider en cascade détruirait la trace qu'ADR-0047 §6 exige de conserver. Quatre voies à peser —
  cascade, `set null` (la trace survit sans son auteur), anonymisation de l'acteur, ou refuser la
  suppression au profit d'une désactivation. Il y a du RGPD des deux côtés : droit à l'effacement
  contre obligation de traçabilité.

- [ ] 🟠 **Trancher où vivent les routes qui consomment le contexte de garde.** Ouvert le
  2026-08-28 par les clés d'API : les deux produits ont désormais des routes `/api-keys` presque
  identiques — la liste, la création avec validation de scopes, la révocation —, et
  [ADR-0069](../decisions/ADR-0069-une-route-partagee-recoit-une-decision.md) §1 dit qu'une surface
  HTTP appartient à son paquet.

  Ce qui distingue ce cas de celui des pages, déjà déplacé : ces routes **consomment ce que la garde
  résout** — `selfOnly`, `currentUser`, `principal`. ADR-0069 avait identifié ce cas comme le plus
  dur et ne l'a jamais éprouvé : sur quatre-vingt-douze routes recensées, sept seulement sont dans
  ce cas. L'injection devrait porter un verdict enrichi, et non plus une simple faute.

  Le service, lui, est **déjà partagé** — c'est l'abstraction qui avait deux usages. Ce qui reste ne
  concerne que la duplication des routes, avec maintenant deux implémentations réelles à comparer,
  ce qui est exactement ce que le filtre de la philosophie sert à attendre.

- [ ] 🟠 **Trancher la factorisation du schéma de faute.** Deuxième occurrence réelle depuis le
  2026-08-28 : `apps/echoppe-api/src/lib/fault-schema.ts` et `apps/prisme-api/src/lib/fault-schema.ts`
  décrivent les **vingt-sept mêmes membres** en TypeBox, à leur vocabulaire près. Le geste est celui
  d'[ADR-0072](../decisions/ADR-0072-un-vocabulaire-se-ferme-a-la-fabrique.md) — une fabrique qui
  reçoit `resourceSchema` et `rankSchema` —, et son domicile serait `@repo/http`, où TypeBox est déjà
  la raison d'être.

  **Ce qui empêche de le faire les yeux fermés, et qui est mesuré** : Échoppe intercale ses deux
  codes de commerce *au milieu* de l'union (positions 5 et 17). Une fabrique les rejetterait à la
  fin, et l'ordre des membres est matérialisé dans `packages/echoppe-client/src/openapi.ts` — un
  artefact **publié**. Le changement est cosmétique (une union TypeScript n'a pas d'ordre) mais
  visible : régénération des types figés et changeset. C'est ce qu'ADR-0070 §3 range hors de « le
  déplacement ne se voit pas du dehors », donc c'est une décision, pas un refactor.

  Second point à instruire : le README de `@repo/http` borne son périmètre à ce qu'ADR-0050 laisse à
  la frontière **une fois retirée la faute**. Y faire entrer le schéma de la faute demande de dire
  si cette phrase visait la faute ou son vocabulaire.
- [ ] 🟡 **`@repo/http` traîne `@repo/db`, donc son client.** Découvert le 2026-08-28 en montant
  `securityHeaders` dans `prisme-api` : importer le plugin d'en-têtes fait instancier le client
  Drizzle, parce que `pagination.ts` prend six aides de requête (`asc`, `eq`, `inArray`…) au barrel
  de `@repo/db`, lequel réexporte aussi `client.ts` — qui refuse une `DATABASE_URL` absente.

  Conséquence contournée, pas réparée : `apps/prisme-api` a dû se doter des `--env-file` de son
  produit pour tester une application qui n'ouvre aucune connexion. Le geste est conforme (tout
  script de sous-paquet énumère ses fichiers) mais la cause reste.

  Le précédent est établi et il est bon : `@repo/pages-registry` a été scindé pour n'avoir « pas
  `@repo/db` dans son manifeste, donc l'import ne résout même pas »
  ([ADR-0059](../decisions/ADR-0059-nom-nu-et-prefixe-de-scission.md)). Deux voies à peser — séparer
  le vocabulaire de requête du client dans `@repo/db`, ou sortir la pagination de `@repo/http`.
  À traiter avec la § injection DB ci-dessous, qui touche le même nœud.
- [ ] 🟠 **Trancher l'injection DB** dans un ADR : singleton, factory de service, contexte de requête
  et unité transactionnelle. **Pendant** Prisme, pas avant : c'est la décision de forme qui a besoin
  du second consommateur pour être bien prise, et le vertical slice est son terrain d'épreuve.
- [ ] 🟡 **Refondre les feuilles sous ~100 lignes** dans leur consommateur unique, ou les regrouper.
  Second volet d'« encaisser le découpage » — le premier, faire tomber le barrel de réexport du
  cœur, est fait ; celui-ci est de l'hygiène et ne bloque rien.

  Cinq packages sont concernés : `assets` (**32 lignes**, deux tables et un `export`), `shared`
  (88), `db` (90), `identity` (92), `adapters` (102). Aucun n'achète ce qu'une frontière est censée
  acheter : ils sont `private` (pas de publication), tous en `0.0.1` sans tests propres (pas de
  versionnage), et `assets` n'a aucune dépendance sortante — la frontière n'empêche donc rien. À
  ressortir en dix minutes le jour où un deuxième lecteur apparaît.

  Réserve honnête : le découpage vise un second produit qui n'existe pas encore, donc quatre
  packages (`assets`, `identity`, `menus`, `pages`) n'ont qu'**un seul consommateur**. C'est du
  partitionnement anticipé, pas de la sur-abstraction — ça se défait en fusionnant deux dossiers,
  là où une mauvaise abstraction ne se défait pas.
- [ ] 🟠 **Définir la compatibilité runtime/API/SDK** : matrice, dépréciation et politique pré-1.0.
- [ ] 🟡 Réorganiser les domaines internes uniquement à l'apparition d'un deuxième consommateur.
- [ ] ⚪ **Fusionner les petits paquets `@repo/*`**, une fois Prisme réel : lui seul dira lesquels ont
  vraiment deux consommateurs. Dépend du vertical slice, qui est un chantier V1 — donc la condition
  se lève pendant la V1, pas après.
- [ ] 🟡 Compiler en CI les exemples des packages publics et une configuration de contenu témoin.
- [ ] 🟠 **Migrer vers Elysia 2.** Se déclenche à la publication stable de la 2.0 et de ses
  extensions, et précède la 1.0
  ([ADR-0076](../decisions/ADR-0076-elysia-reste-le-framework-http.md)). Deux préalables, faisables
  avant : réunir en un seul endroit les accès au moteur de validation (`elysia/type-system`), et un
  essai jetable sur `packages/fields` pour chiffrer le passage à TypeBox 1.x.

## Sécurité

- [ ] 🔴 **Trancher la garde des credentials au moment d'implémenter l'authentification commune** :
  comparer un package local partagé, un fournisseur d'identité externe (OIDC) et un service géré
  par une éventuelle offre Échoppe Cloud. Le choix doit couvrir les administrations de Prisme et
  d'Échoppe, puis traiter séparément le cycle client propre à Échoppe. Ne pas introduire d'adapter
  avant deux usages réels. Séparer les packages d'identité humaine, d'authentification et
  d'autorisation/RBAC ; renommer ou déplacer l'actuel `@repo/identity`, qui porte en réalité
  l'identité du site et de son entité légale. Consigner la décision finale en amendant
  l'[ADR-0051](../decisions/ADR-0051-garde-credentials.md) et, si nécessaire,
  l'[ADR-0008](../decisions/ADR-0008-auth-sessions.md).

Relevés lors d'un audit de couverture documentaire. Aucun n'est exploité aujourd'hui ; tous reposent sur une propriété
circonstancielle plutôt que sur une garde.

- [ ] 🟠 **Échapper les données utilisateur du gabarit `contact-form`**
  (`packages/communication/src/templates.ts:117`). `name`, `email`, `phone`, `subject` et `message`
  sont interpolés bruts dans le HTML de l'e-mail, et proviennent d'un formulaire **public et non
  authentifié**. N'importe qui peut donc faire arriver du HTML arbitraire dans la boîte de
  l'administrateur — liens, pixels de traçage, mise en page usurpée. Les clients mail bloquent les
  scripts, donc pas de XSS : le risque réel est un hameçonnage qui paraît émis par la boutique
  elle-même. Vérifier au passage les autres gabarits, qui interpolent selon le même motif.
- [ ] 🟠 **Fermer les deux oracles d'énumération de `authenticate`**
  (`packages/auth/src/service.ts:162-167`). Deux problèmes distincts :
  - **Explicite** — `account-disabled` est rendu **avant** la vérification du mot de passe : on
    confirme qu'une adresse correspond à un compte désactivé sans aucun identifiant valide.
    Correctif : vérifier le mot de passe d'abord, ne consulter `isActive` qu'ensuite. On n'apprend
    l'état de son compte qu'après avoir prouvé qu'il est le sien.
  - **Temporel** — le chemin « adresse inconnue » retourne sans exécuter `Bun.password.verify`, qui
    est volontairement coûteux. L'écart est de plusieurs ordres de grandeur et porte sur **tous** les
    comptes. Il touche aussi le login client
    (`apps/echoppe-api/src/modules/auth/customer-service.ts:163`), donc une surface publique.
    Correctif : vérifier contre un **hash leurre** calculé une fois au chargement, avec les mêmes
    paramètres de coût. Ça ne rend pas les durées identiques — la requête SQL diffère aussi — mais
    supprime le seul écart mesurable à distance de façon fiable.

  Ce volet temporel était déjà tracé dans le backlog Échoppe (« Timing du login : vérification
  factice lorsqu'un utilisateur est introuvable »). Il est consolidé ici parce que `authenticate`
  vit dans `@repo/auth`, un paquet partagé, et que les deux volets se corrigent d'un seul geste.

  Dépendance, pas doublon : la **limitation de débit** sur les endpoints d'authentification est
  suivie dans le [backlog Échoppe](./echoppe.md) (« Rate-limit fail-open sans Redis »). Sans elle,
  l'énumération reste possible, seulement plus lente — aucun des correctifs ci-dessus ne la remplace.

  Arbitrage séparé, à décider et non à corriger : l'inscription client rend `email-taken`
  (`customer-service.ts:104`), une énumération explicite sur un endpoint public. Le durcissement
  imposerait le schéma « on vous a envoyé un e-mail » à tous les inscrits légitimes. Sur une
  boutique, le coût ergonomique paraît supérieur au gain.

## Documentation et gouvernance

- [ ] 🔴 **Décharger le contexte de l'agent.** La [méthode de documentation](../README.md) est
  écrite ; reste l'autre moitié, qui ne se fait pas depuis une
  session de développement — le contexte accumulé est précisément ce qui est biaisé.

  **Solder mémoires et instructions** selon trois motifs de retrait : **périmé** (la chose a changé),
  **non activable** (rien n'en découle au moment d'agir), **absorbé par le dépôt** (une mémoire qui
  redit une décision double une source qui, elle, est gardée). Le troisième est le gisement
  principal.

  Le critère de conservation est celui du dépôt, transposé : une mémoire garde le **pourquoi** et le
  **critère** ; le **quoi** et l'**état** appartiennent au backlog et au code. Et la mémoire qui
  portera la convention la **pointe**, elle ne la recopie pas.

- [ ] 🔴 **Le journal a servi de référence : rapatrier ce qu'il porte seul.** Personne ne doit
  ouvrir une décision pour savoir comment agir — on lit la nature, et on n'ouvre le journal que pour
  savoir *pourquoi* elle dit ça.

  **Le parcours est exhaustif et suit l'ordre du journal**, `ADR-0001` puis le suivant, une décision
  à la fois : pour chacune, ce qu'elle prescrit encore, quelle nature devrait le porter, et l'écrire.
  Sauter au plus grave ferait manquer les petites, qui sont la matière du problème.

  **Curseur : `ADR-0005` traitée.**

  Un premier relevé existe, à confirmer décision par décision plutôt qu'à croire — il dit seulement
  où regarder.

  **Une contradiction n'est pas un défaut en soi** : une décision en corrige une autre, et une
  troisième la corrige à son tour — c'est ce pour quoi
  [ADR-0071](../decisions/ADR-0071-une-decision-peut-en-corriger-une-autre.md) a fermé le vocabulaire
  des relations. Le défaut, c'est la contradiction **non tracée** : deux décisions `accepté` qui ne
  se citent pas, et rien ne dit au lecteur laquelle vaut. D'où le premier geste sur chaque décision :
  **lire son `Statut`** — `remplacé par` ne prescrit plus rien, `corrigé par` ne prescrit plus que
  hors du point rectifié.

  *Contradictions repérées* : `0044` refuse toute route à un paquet partagé quand `0069` la lui donne
  — tous deux `accepté`, aucune relation, et le code suit `0069` (`packages/pages/src/http/admin.ts`)
  · `0015` dit « Zod reste le défaut hors API Elysia » quand `conventions.md § Frontière de
  validation` dit « pas de Zod » · `0041` range `~/.code-conform` au dernier rang des autorités quand
  `conventions.md:3` et `AGENTS.md § Où vit la vérité` la déclarent SSOT.

  *Prescriptions repérées sans support* : le test du commentaire (`0053`) · le cœur possède la base
  et un paquet partagé n'a jamais de migrations (`0025`) · `service.ts` et `model.ts` sans routes
  (`0044`) · l'état du RBAC éclaté entre `0013`, `0037`, `0038`, `0047` · l'absence d'une dépendance
  au manifeste rend l'import irrésolvable (`0059`) · le prix autoritaire calculé au back (`0010`) ·
  attributs sémantiques, jamais de classes CSS (`0030`) · un paquet se publie s'il tourne chez le dev
  (`0062`) · le média référencé par UUID (`0018`) · la sémantique *set* (`0019`) · la forme d'un
  adapter (`0011`) · les garanties vivent dans la base (`0039`) · la frontière garantit ce dont la
  suite dépend (`0064`) · l'amorçage interactif seul (`0057`).

  *Pointeurs faux de l'index* : `0024`, `0060` et `0068` portent `—` alors que la méthode de
  documentation les porte en entier ; `0071` pointe `conventions.md` quand sa règle vit dans la
  méthode.

  *Sans nature possible* : les décisions de type `Produit` sont des garanties métier — stock
  atomique, 404/403, personnalisation, numérotation de documents, fallback de variante. Elles sont la
  matière d'une `specifications/`, dont [ADR-0068](../decisions/ADR-0068-une-nature-se-declare-un-dossier-se-merite.md)
  conditionne la naissance ; le § ci-dessus sur le contrat de faute porte cet arbitrage.

  **Ce que ce chantier conclut** : une décision qui écrit une règle nomme le support qui la portera,
  et l'y écrit dans le même geste. À acter en décision une fois le parcours fini.

- [ ] 🔴 **Trancher si le contrat de faute mérite une page, et laquelle.** Question ouverte, pas
  tâche : rien ne dit encore qu'il faut écrire.

  Il passe les deux filtres — trois verrous nommés (l'égalité schéma/type vérifiée à la compilation,
  le `Record` qui verrouille l'exhaustivité des constructeurs, et `contracts:check`), et aucun fichier
  ne dit à lui seul ce qu'est une faute ici : la forme est au socle, le vocabulaire dans chaque cœur
  de produit, le schéma et ses gardes à l'API, les catalogues aux surfaces.

  **Ce qui n'est pas tranché, c'est la nature.** ADR-0068 §5 l'annonce comme la première page de
  `specifications/`. Mais son §2 refuse qu'un dossier naisse pour une page — *« un dossier à un
  fichier ne range rien »* —, et son §4 garde dans `architecture/` deux sujets transverses au motif
  que ce sont « des questions d'appartenance ». Le contrat de faute en est massivement une : qui
  possède quels codes, qui compose quoi. Le § ci-dessous, sur les ADR obèses, va d'ailleurs déjà dans
  ce sens — il envoie la référence d'ADR-0050 vers `architecture/`.

  **Déclencheur proposé pour la nature** : `specifications/` ne naît que si **trois sujets au moins**
  passent les deux filtres. Candidats plausibles — le contrat de faute, le modèle de droits, le cycle
  de vie du contenu. Si seul le premier passe, la question devient « quelle page dans
  `architecture/` », et la couche n'existe jamais.

  **À instruire après le contrat de faute de Prisme**, pas avant : avec une seule instanciation, la
  page décrirait Échoppe ; avec deux, elle décrit le système. C'est la différence entre une référence
  et une spec.

- [ ] 🟡 **Retirer les affirmations datées des supports de référence.** Une convention se remplace, un
  journal ne se réécrit pas : la mesure appartient à l'ADR, la règle à la convention
  ([ADR-0068](../decisions/ADR-0068-une-nature-se-declare-un-dossier-se-merite.md)). Or
  `conventions.md` § Gestion des erreurs porte « Mesuré une fois, à quatre cent quatre erreurs »,
  « **Migration terminée** », « le webhook **rendait** 400 sur une panne de base ». Dans six mois
  personne ne saura s'il faut les mettre à jour ou les supprimer.

  **Non dérivable, donc non gardable** : la garde produirait du faux positif. Se livre en diff, par
  passe, et la règle s'écrit pour qu'on sache quoi retirer.

- [ ] 🟡 **Vérification candidate : l'index des décisions est-il complet ?** Chaque fichier
  `ADR-NNNN-*.md` a une ligne dans [l'index](../decisions/README.md), et chaque ligne a son fichier.
  L'affirmation est **dérivable** — la comparaison ne demande aucun jugement — et **volatile** : elle
  casse dès qu'une décision s'écrit sans sa ligne, et rien ne la tient.

  Le périmètre de `docs-guard` étant **clos** par
  [ADR-0060 §4](../decisions/ADR-0060-natures-de-la-documentation.md) et augmenté par
  [ADR-0071](../decisions/ADR-0071-une-decision-peut-en-corriger-une-autre.md), l'ajouter demande une
  décision — courte, mais une décision.

- [ ] 🟠 **Dégonfler les ADR obèses par déménagement, jamais par réécriture.** Quatre portent de la
  référence écrite là faute d'un autre endroit : ADR-0050 (**1 099 lignes** — contrat de faute
  complet, tables par statut HTTP), ADR-0047 (264), ADR-0042 (246), ADR-0038 (223). Ce qui est de la
  référence part vers `architecture/` ; l'ADR garde sa décision et un renvoi. Le journal n'est pas
  réécrit : rien n'est reformulé, seulement déplacé.

- [ ] 🟡 **Auditer `docs/` (public) contre la nouvelle structure** — 26 fichiers, ~3 500 lignes,
  jamais passés en revue depuis la redistribution. Vérifier surtout qu'aucune page publique ne
  reprend un chemin interne déplacé, et que `docs/dev/` ne redit pas ce que `architecture/` porte
  désormais.

- [ ] 🟠 **La roadmap publique est un chantier à part entière.** Elle ne se maintient pas à la main
  à côté de l'interne : le cap est que **la roadmap interne dérive vers la publique**, l'interne
  disant le travail à venir et la publique le cap au marché. Rien n'est instruit — ni le mécanisme,
  ni ce qui se publie et ce qui reste interne, ni ce qu'ADR-0060 fait d'une nature « roadmap »
  qu'elle ne compte pas parmi ses cinq. L'ADR viendra quand on l'instruira, pas avant.

  Symptôme qui a ouvert le sujet : `docs/roadmap.md` annonce « formulaires d'édition dans l'admin et
  menus à venir » alors que les deux sont livrés, et liste « Clés d'API machine » sous *Maintenant*
  alors que l'écran l'est aussi. Une roadmap publique tenue séparément dérive sans que personne ne
  le voie.
- [ ] 🟠 **Ajouter à l'index ADR les états d'implémentation, de vérification et d'horizon**, sans
  réécrire le statut historique de décision.
- [ ] 🟡 **Resserrer le maillage documentaire** : liens depuis le code et liens vers les ADR
  successeurs. Les liens morts, eux, sont à zéro depuis la redistribution
  ([ADR-0060](../decisions/ADR-0060-natures-de-la-documentation.md)), et `bun run docs-guard` les
  empêche désormais de revenir.
- [ ] 🟡 Corriger les chemins, versions et exemples devenus obsolètes dans les README actifs.
- [ ] 🟡 **Passe de nettoyage des commentaires narratifs**, selon le critère d'[ADR-0053](../decisions/ADR-0053-commentaire-passe-agissant.md) :
  *si je supprime cette phrase, quelqu'un peut-il refaire l'erreur ?* Un balayage donne une
  trentaine d'occurrences dont la majorité sont des **faux positifs** — « avant le `listen` »,
  « avant l'`ALTER` » sont des antériorités logiques, pas des souvenirs. Restent une dizaine de vrais
  candidats : `content/sync.ts`, `menus/schema.ts`, `pages/definition-model.ts`,
  `admin/useCatalogRef.ts`, `api/lib/fault.ts`, `api/lib/response.ts`, `catalog/product/option.ts`.
  Deux cas à ne PAS traiter au grep : `tests/permission-delegation.test.ts` est un garde-fou déguisé
  (son commentaire dit ce que le test empêche de revenir), et `tests/products-guards.test.ts` se dit
  « filet AVANT le découpage de products.ts » — à vérifier plutôt qu'à supprimer, le découpage ayant
  peut-être eu lieu. Aucun risque fonctionnel ; se livre en diff, pas en rapport.

## Intendance transverse

- [ ] 🟡 Vérifier les trusted publishers npm/OIDC des trois artefacts publics.
- [ ] 🟡 Purger l'ancien registre Docker Hub après migration des consommateurs encore concernés.
- [ ] 🟡 Garder npm 11 tant que Changesets est incompatible avec npm 12.
- [ ] 🟢 **Migrations concurrentes sous plusieurs répliques.** ADR-0004 fait migrer l'API au boot ;
  deux répliques qui démarrent ensemble rejouent les migrations en parallèle, sans `pg_advisory_lock`
  pour les sérialiser. Latent et non urgent — personne ne déploie en multi-répliques — mais à
  trancher avant que ce soit le cas, par amendement d'ADR-0004.
- [ ] 🟢 **Garde de découverte des variables d'environnement.** ADR-0055 fait de
  `docs/guide/configuration.md` la référence des variables, et [ADR-0065](../decisions/ADR-0065-configuration-par-nature.md)
  a remplacé le `.env.example` du contributeur par un fichier versionné par produit — la référence
  peut donc toujours diverger du code sans que rien ne le signale. Une garde scannerait les `process.env.*` d'`apps` et `packages` et échouerait sur toute
  variable que ni le fichier ni la doc ne mentionnent, comme `drift-guard` / `product-isolation` /
  `reserved-space` découvrent au lieu de connaître. **Volontairement différé** : le code lit 24
  variables et la surface bouge encore (identité/OIDC, stockage média, Redis) ; une garde écrite
  maintenant figerait une nomenclature qu'on est en train de remuer. À reprendre quand la file de
  décisions de configuration sera vidée.
- [ ] 🟠 **Un module d'environnement par produit — et le guide en dérive.** Mesuré le 2026-08-25 :
  l'environnement est lu **47 fois, dans 29 fichiers, pour 22 variables**, chacune avec son défaut
  écrit en ligne. C'est une frontière externe franchie 47 fois, là où l'invariant dit de parser une
  fois et truster ensuite. Il existe donc **trois** listes — les lectures dispersées, le tableau
  `checks` d'`env.ts` écrit à la main, et `docs/guide/configuration.md` —, et c'est ça qui crée le
  travail d'alignement.

  **La sortie n'est pas une garde, c'est une source unique.** Un module par produit qui déclare
  chaque variable (nom, défaut, requise ou non) ; le guide et `env.ts` en dérivent. Le dépôt sait
  déjà faire ce geste : `contracts.ts` génère le SDK depuis les routes, `contracts:check` échoue si
  le committé diverge — générer et vérifier, pas surveiller.

  **À ne pas anticiper** : tant que la surface bouge (identité/OIDC, média, Redis), ça figerait une
  nomenclature qu'on remue. À reprendre quand la file de décisions de configuration sera vidée — et
  ça absorbera la garde de découverte des variables, plus haut dans ce fichier.

  *Piège connu* : toute mécanique qui lira le code devra **parser, pas grepper**. La sonde de mesure
  a pris un commentaire pour une lecture — exactement ce qui avait fait échouer `product-isolation`
  sur un commentaire citant l'autre produit.

- [ ] 🟡 **Brancher `registry-gap` en fin de workflow `Release`.** La commande existe et se lance à
  la main (`bun run registry-gap`) ; elle vérifie que toute version committée est bien servie par
  son registre — npm pour les paquets, GHCR pour les images. Reste à en faire un job final de
  `release.yml`, en `needs: [release, images]` et `if: always()`, avec `packages: read` et
  `GH_TOKEN`.

  **Le placement est déjà tranché, et il est le seul qui tienne.** Ni sur une PR — une publication
  ratée y rendrait rouges des PR sans rapport, écrites par quelqu'un qui n'y peut rien —, ni au
  DÉBUT d'une release, où la version committée est légitimement absente des registres puisqu'on
  s'apprête à la publier : la garde n'aurait aucun repère. À la fin, un seul emplacement couvre les
  deux cas sans les distinguer : si ce cycle a publié, on vérifie que ça a atterri ; s'il n'a rien
  publié, on vérifie que la version du cycle précédent est toujours là. Et comme `Release` tourne à
  chaque push sur `main`, la vérification se rejoue en continu — c'est ce qui rend un job planifié
  inutile.

  **Le motif du report est tombé le 2026-08-24.** Il disait : « tout est publié et cohérent
  aujourd'hui, donc la CI ne montrerait que le chemin vert ». Le cycle `0.8.0` a produit un chemin
  rouge réel — le job `images` sauté sur un tag orphelin, et aucune image construite depuis `main`.
  Plus rien ne justifie d'attendre.
- [ ] 🟠 **`registry-gap` vérifie la présence, pas la provenance** — et la nuance a coûté cher le
  2026-08-24. Il a rendu vert sur `ghcr.io/mrcasquette/echoppe-api:0.8.0` alors que cette image
  avait été construite six jours plus tôt depuis un commit qu'aucune branche ne contient : le bon
  numéro, servi par le bon registre, avec le mauvais code. C'est conforme à sa charte, et c'est
  précisément la limite à écrire.

  Le remède tient en une comparaison : le label `org.opencontainers.image.revision` de l'image
  contre le commit que le tag `v*` désigne. **Mais ce label n'existe pas** — vérifié le 2026-08-24,
  ni le `Dockerfile` ni `docker-build.yml` ne déclarent le moindre `LABEL` ou annotation OCI, et
  `docker/build-push-action` est appelé sans `docker/metadata-action`. Le premier geste est donc
  d'inscrire la provenance, pas de la vérifier. À regarder au passage : buildx attache des
  attestations de provenance par défaut selon la version, ce qui offrirait peut-être la réponse
  sans rien ajouter. Une lecture directe du manifeste GHCR par `curl` ne rend pas les labels ;
  passer par `docker buildx imagetools inspect` ou `skopeo`.

  Même question pour npm, où elle est plus difficile : rien dans le tarball ne dit de quel commit il
  vient, sauf à réactiver l'attestation de provenance — qui exige un dépôt public, donc la même
  question de visibilité que partout ailleurs.
- [ ] 🟡 **Le tag `v0.6.0` est orphelin** (commit `33a73ad`, 2026-07-30, « Version Packages »),
  comme l'était `v0.8.0` : même cause, avant le correctif du 2026-08-24. Son image mérite le même
  examen que celle de `0.8.0` — a-t-elle été construite depuis un commit de branche ? Si oui, le
  numéro est brûlé lui aussi, et ça vaut d'être écrit quelque part plutôt que redécouvert.
