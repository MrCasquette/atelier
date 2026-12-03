# `@repo/assets` — la médiathèque : ses tables, son service, sa surface HTTP

Le paquet livre **deux définitions de tables** (`media` et `folder`) et, par des points d'entrée à
part, ce qui les fait vivre :

| Point d'entrée | Ce qu'il livre |
|---|---|
| `@repo/assets` | Les tables. Rien d'autre : c'est ce que les cœurs incluent dans leurs migrations. |
| `@repo/assets/service` | `createMediaStore` (fichiers, disque) et l'arborescence des dossiers. |
| `@repo/assets/http` | `mediaRoutes` (`/media`) et `assetRoutes` (`/assets/:id`), par la porte `MediaDeps`. |

## Frontière

Ce paquet ne possède **aucune migration**. Chaque cœur produit inclut ces tables dans son barrel de
schémas, et donc dans son propre historique de migrations
([ADR-0025](../../docs-internal/decisions/ADR-0025-deux-produits-un-repo.md)). Le SQL apparaît dans les deux
historiques : c'est correct, ce sont deux bases indépendantes.

Le stockage physique — arbre de dossiers sur disque local, nommage `UUID.ext` — est décrit par
[ADR-0018](../../docs-internal/decisions/ADR-0018-stockage-media.md). Les dimensions sont exposées mais
aucune image n'est redimensionnée côté serveur
([ADR-0021](../../docs-internal/decisions/ADR-0021-strategie-images.md)).

## Pourquoi ce paquet compte plus que sa taille ne le suggère

`media` est la **sonde d'extraction** d'ADR-0025 : c'est sur lui que se vérifie empiriquement la
thèse de la frontière des paquets. Le critère est explicite — *le paquet sort sans instance connectée,
et `db:generate` reste silencieux des deux côtés*.

**Ce critère porte sur les tables, donc sur le point d'entrée `@repo/assets`**, qui reste sans
dépendance sortante autre que `drizzle-orm` : un cœur qui n'en inclut que le schéma ne tire ni
`@repo/db`, ni `elysia`, ni la bibliothèque de lecture des images. Le service et la surface HTTP
vivent derrière leurs propres points d'entrée, pour que cela reste vrai — c'est le même geste que
`@repo/identity` et `@repo/pages`.

## Ce qu'un téléversement refuse

Le nom et le type MIME d'un fichier sont **déclarés par celui qui l'envoie**. Servir un fichier avec le
type qu'il prétend avoir, c'est laisser n'importe qui avec le droit de téléverser faire exécuter du
HTML ou du SVG depuis le domaine de l'API. `inspect.ts` lit donc les premiers octets :

- **sont acceptés** les images JPEG, PNG, GIF, WebP et AVIF, et le PDF ;
- **le SVG est refusé**, bien que la bibliothèque de lecture le reconnaisse : il peut porter du
  script, et c'est la table des types admis qui décide, pas la détection ;
- **le type servi et l'extension sur disque viennent du contenu**, jamais du nom envoyé, qui n'est
  conservé qu'à titre d'information, sans chemin ;
- **un lot est accepté en entier ou refusé en entier**, avant le moindre octet écrit — un refus ne
  laisse ni fichier ni dossier créé par son nom ;
- **dix mégaoctets** par fichier, par défaut ;
- **les dimensions sont lues dans l'en-tête**, sans rien retailler (ADR-0021).

Un refus est une `validation_failed` localisée (`/file` ou `/file/<n>`, raison `type` ou `too_large`) :
aucune faute nouvelle n'entre au socle, donc aucun contrat publié ne bouge.

**Le type enregistré est donc fiable.** `imageIdsAmong` s'en sert pour dire, parmi des identifiants,
lesquels désignent une image, sans relire aucun fichier : c'est ce qu'un produit fournit à
`@repo/pages` pour contrôler les champs image, et ce qu'il vérifie pour le logo du site.

## Ce qu'une suppression refuse

Un média qu'une page affiche ne se supprime pas : `DELETE /media/:id` répond `in_use` (409), et la
suppression par lot garde ces médias, supprime le reste et les rend dans `inUse`. Le paquet ne
connaît pas les pages : le produit fournit `usedByPages` à `MediaDeps` — Prisme y branche
`imagesInUse` de `@repo/pages`. Le logo du site n'en fait pas partie : sa clé étrangère le vide à la
suppression, tant que son rôle n'est pas tranché.

**Échoppe n'est pas encore sur ce code.** Elle a le sien, qui accepte tout type : y adopter ce paquet
suppose de décider ce qu'elle admet — ses factures sont aujourd'hui des médias, ce que l'ADR-0056
laisse ouvert — et c'est un chantier à part. Voir le backlog de Prisme.

## Tests

`bun run test` éprouve ce qui n'a pas besoin de base : la lecture du contenu (`inspect.test.ts`). Le
reste interroge Postgres et le disque, et se teste de bout en bout dans les applications
(`apps/prisme-api/tests/media.test.ts`).

## Dépendances

`@repo/db`, `@repo/http`, `@repo/shared`, `drizzle-orm`, `elysia`, `image-size`.

La flèche va du produit vers le paquet, jamais l'inverse : `product` peut référencer `media`, `media`
ne peut pas référencer `product`. Une relation qui traverse une frontière de paquet se déclare **dans
le cœur**, pas ici.
