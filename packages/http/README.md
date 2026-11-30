# `@repo/http` — les enveloppes d'une frontière HTTP

Ce que toute route répète, et qu'aucun produit ne possède
([ADR-0069](../../docs-internal/decisions/ADR-0069-une-route-partagee-recoit-une-decision.md) §5).

## Le problème résolu

Une route ne se déplace pas seule. Quand la surface HTTP d'une capacité rejoint son paquet, elle
emporte des socles de codes d'erreur, une forme de succès, un corps de faute, une enveloppe de
liste — qui vivaient tous dans l'application d'un seul produit, faute d'ailleurs.

Rien là-dedans ne connaît de vocabulaire : ni `product`, ni `page`. C'est ce qu'ADR-0050 laisse à la
frontière une fois retirée la **faute** elle-même, qui reste du produit.

## Pourquoi un paquet, et pas un coin de `@repo/shared`

Parce que `@repo/shared` n'a **aucune dépendance**, et que cette propriété vaut mieux que l'économie
d'un paquet. Elysia entre ici, où c'est la raison d'être.

## Frontière

**Aucune route.** Un paquet qui porte des routes les écrit chez lui et importe ces enveloppes. Un
plugin concret qui ne connaît aucun vocabulaire a sa place ici : les en-têtes de sécurité et la
limitation de débit ([ADR-0077](../../docs-internal/decisions/ADR-0077-la-limitation-de-debit-vaut-sans-redis.md)).
Les surfaces limitées, leurs seuils et leurs messages restent au produit.

**Aucun registre de modèles.** Les helpers de réponse acceptent large et c'est l'appelant qui
rétrécit : le registre d'un produit contient son commerce, donc aucun paquet ne peut en connaître
l'union. Chaque produit garde un enrobage court qui ferme `ResponseMap` sur son propre vocabulaire —
le même geste d'instanciation que `Fault<R, K>` et `Principal<Identity>`.

Sans cet enrobage, un nom de modèle mal orthographié compilerait et ne se verrait qu'à l'exécution,
dans une OpenAPI où la référence ne résout pas.
