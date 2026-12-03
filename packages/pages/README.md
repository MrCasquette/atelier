# `@repo/pages` — les pages, leurs sections, et le miroir en base du registre

Ce que le paquet livre : **ce qui est stocké**. Les tables `page`, `section` et `content_definition`,
les accès qui les lisent et les écrivent, et le cache qui garde les validateurs compilés.

Ce qui se **calcule** à partir d'une définition vit dans `@repo/pages-registry`, qui n'a aucune base
([ADR-0059](../../docs-internal/decisions/ADR-0059-nom-nu-et-prefixe-de-scission.md)).

## Frontière

**Aucune route, aucun plugin Elysia** — les schémas de requête et de réponse appartiennent au
produit, parce qu'ils *sont* le contrat
([ADR-0044](../../docs-internal/decisions/ADR-0044-surface-http-paquets-partages.md)).

**Aucune réexportation.** Ni la grammaire de `@repo/fields`, ni la surface de `@repo/pages-registry` :
un consommateur qui a besoin d'un `Registry` ou d'un champ s'adresse au paquet qui le décrit. Sinon
la frontière n'existe plus que dans l'arborescence.

| Ici | Chez `@repo/pages-registry` |
|---|---|
| La table `content_definition` | Ce qu'est une définition (`model.ts`) |
| Le cache des validateurs compilés | Leur compilation |
| La décision de refuser une poussée, et la transaction qui remplace | Le diagnostic qui la motive |
| `validateSectionData` — aller chercher le registre | `checkSection` — rendre le verdict |

## Ce que le paquet porte

**Le registre stocké.** `syncRegistry` remplace le registre d'un bloc, après avoir constaté qu'il
tient debout et que ses cibles `ref` sont inscrites — jamais au milieu d'une écriture partielle. La
source d'autorité reste les fichiers du dev ; la table n'en est que le miroir.

**Les pages et leurs sections** (`page-service.ts`), et **la page comme cible référençable**
(`reference.ts`), parce que la table `page` vit ici. C'est une **fonction**, pas une inscription : un
paquet ne s'inscrit jamais tout seul, il n'a pas d'effet de bord à l'import, et c'est le produit qui
décide de ce que son registre contient.

**La lecture publique** (`@repo/pages/http/public`) : l'aperçu des pages publiées et une page par
son adresse, avec leur contrat de lecture (`Page`, `PageList`). Un brouillon est un 404 pour qui n'est
pas connecté. Le produit apporte sa faute et **la résolution des sections** : le paquet ne sait pas
d'où viennent les valeurs d'une mention légale.

**La substitution des variables** (`interpolation.ts`, [ADR-0035](../../docs-internal/decisions/ADR-0035-interpolation-variables.md)) :
le parcours des sections guidé par leurs définitions. Elle reçoit les valeurs ; c'est
`@repo/identity/variables` qui les lit, et chaque produit relie les deux. Voir
[l'architecture](../../docs-internal/architecture/interpolation.md).

**Le contrôle des champs image et lien**, à l'enregistrement des sections. Le paquet relève les
identifiants placés dans ces champs (`collectLinks`, de `@repo/fields`) ; le produit dit lesquels
désignent une image de sa médiathèque (`knownImages`, une requête) et lesquels une entité existante
de leur cible (`knownReferences`, une requête par cible). Les autres sont refusés en `not_allowed`, au
chemin du champ. Sans ces fonctions, seule la forme de l'identifiant est contrôlée : c'est le cas
des champs image chez Échoppe, pour l'instant — elle fournit `knownReferences`, pas `knownImages`.

**Ce que les blocs emploient ne se supprime pas.** Une page vers laquelle un bloc d'une **autre** page
renvoie est refusée en `in_use` (409) — ses liens vers elle-même ne la retiennent pas. `imagesInUse`
dit, parmi des médias, ceux qu'un champ image emploie : le produit la fournit à sa médiathèque. Les
deux parcourent les sections avec `collectLinks`, toutes pages confondues, plutôt que d'interroger le
JSON : un lien vit à toute profondeur, et seule la définition du bloc dit où. Les menus et les champs
lien des entités ne sont pas comptés.

## Un point d'implémentation

**Le registre stocké est revalidé au chargement.** Frontière interne assumée : le stockage est censé
être sain, mais on ne truste pas du `jsonb` non typé — et c'est cette vérification, pas une
affirmation, qui donne le type en retour.

## Tests

**Ce paquet n'a pas de test unitaire, et n'a pas de script `test`.** Tout ce qu'il porte interroge la
base ; ses tests sont donc des tests d'intégration et vivent dans `apps/echoppe-api/tests/`, avec le
Postgres qu'ils exigent. La logique éprouvable sans base est partie avec `@repo/pages-registry`.

## Dépendances

`@repo/db`, `@repo/fields`, `@repo/http`, `@repo/pages-registry`, `@repo/references`, `@repo/shared`, `drizzle-orm`, `elysia`.
