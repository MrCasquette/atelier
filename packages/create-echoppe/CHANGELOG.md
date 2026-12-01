# create-echoppe

## 0.2.6

### Patch Changes

- 5c288b1: La boutique générée transmet `TRUSTED_PROXY_HOPS` et `REDIS_URL` à l'API. Pour une boutique déjà
  créée, ces deux lignes s'ajoutent à `api.environment` dans `compose.yaml`.

## 0.2.5

### Patch Changes

- 0c39fd8: La boutique générée affiche de nouveau les images des produits et passe sa vérification des types ;
  elle utilise TypeScript 6.

## 0.2.4

### Patch Changes

- 14f893f: L'installation se déroule sans piège : les étapes affichées attendent que l'API soit saine
  (`up -d --wait`) et suivent le gestionnaire de paquets utilisé ; le gabarit s'installe sous pnpm le
  jour d'une publication. `admin:create` annonce la longueur minimale, redemande au lieu d'abandonner,
  et dit quand les migrations ne sont pas finies.

## 0.2.3

### Patch Changes

- 1866156: Dépendances mises à jour. Le gabarit de boutique passe à Astro 7.4, qui corrige des failles de
  sécurité.

## 0.2.2

### Patch Changes

- b44ebfd: Chaque paquet publié déclare le dépôt d'où il vient — `repository`, `directory` compris.

  npm signe la provenance de lui-même sous trusted publishing, et refuse la publication d'un paquet qui
  ne nomme pas son dépôt d'origine. Rien ne change pour un consommateur : c'est une métadonnée, qui
  donne à npm le lien vers le source du paquet dans le monorepo.

## 0.2.1

### Patch Changes

- 3e23f1e: Plus aucune assertion de type dans ces paquets.

  `@axiome-apps/atelier-content` — `defineContent` passe par deux surcharges au lieu d'un paramètre de type
  par défaut, et les constructeurs de champs composent par `Object.assign`, dont la signature produit
  nativement l'intersection qu'on affirmait. La surface publique et les types inférés sont identiques.
  Reste une exception, signalée dans le code : `asSections` est par construction une affirmation —
  sans validation, aucune expression ne mène de `RawSection[]` au type déclaré par le développeur.

  `create-echoppe` — le `package.json` du template est vérifié avant d'être personnalisé. Un fichier
  tronqué à l'installation échouait trois lignes plus loin, sur une propriété absente.

  `@axiome-apps/echoppe-client` — le générateur du SDK vérifie que la spec OpenAPI téléchargée porte bien des
  chemins, au lieu de l'affirmer. Le contrat produit est identique, `contracts:check` le confirme.

## 0.2.0

### Minor Changes

- dcdf7f2: Le compte propriétaire ne se configure plus dans `.env` : `ADMIN_EMAIL` et `ADMIN_PASSWORD`
  disparaissent du `.env` généré et du `compose.yaml` livré. Le compte se crée après le démarrage,
  par `docker compose exec -it api ./api admin:create`, qui demande e-mail et mot de passe au
  terminal — aucun mot de passe n'est donc écrit dans un fichier.

  Au passage, les commandes d'exploitation citées par le projet généré étaient inexécutables :
  l'image ne contient qu'un binaire compilé, sans `package.json`, donc `bun run api-key:create` n'y
  existait pas. Elles passent désormais par le binaire lui-même (`./api api-key:create …`).

- 01198f4: Le backend scaffoldé écoute désormais sur `8100` — le port publié appartient à l'instance, pas au
  produit, et le rang 0 revient à la boutique (ADR-0054). Une boutique déjà créée n'est pas affectée :
  son `.env` porte son propre `API_PORT`.
- cd6d7c9: Le `compose.yaml` scaffoldé monte le volume sur `/data` au lieu de `/app/uploads` (ADR-0056) : les
  données quittent le répertoire que l'image possède, et une nature ajoutée plus tard devient un
  sous-dossier sans volume à déclarer. Une boutique déjà créée doit déplacer ses fichiers d'un cran
  dans son volume avant de passer à cette image — cf. ADR-0056.

## 0.1.2

### Patch Changes

- 224c95f: Aligne le template scaffoldé sur la façade namespacée de `@echoppe/client`.

  Le template pin `@echoppe/client: "latest"` et appelait le client brut
  (`api.GET('/products/', …)`). Depuis `@echoppe/client@0.2.0`, `createEchoppeClient`
  renvoie la façade (`api.products.list()`, `api.products.bySlug(…)`, `api.raw` en
  échappatoire) — l'ancien pattern cassait tout store fraîchement généré. Les pages
  `index`, `produits/index` et `produits/[slug]` passent désormais par les namespaces.

## 0.1.0-next.1

### Patch Changes

- 494fd94: Valider le pipeline de release (Trusted Publishing OIDC, publication sans token).
