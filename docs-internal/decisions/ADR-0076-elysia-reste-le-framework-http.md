# ADR-0076 — Elysia reste le framework HTTP, la version 2 s'adopte à sa sortie stable

Statut : accepté · 2026-11-30
Portée : socle
Type : Architecture

## Contexte

Elysia 2 a été annoncé en bêta le 30 juillet 2026 comme une réécriture complète, avec de nombreuses
ruptures. La question posée : Elysia reste-t-il le bon choix à terme face à Hono, Fastify, AdonisJS,
NestJS, Koa, tRPC et Nitro ?

Mesures du 30 novembre 2026 :

- version stable publiée : 1.4.32 (11 novembre) ; version candidate : 2.0.0-rc.6 (25 novembre) ;
- aucune date de sortie stable de la 2.0, ni durée d'entretien de la 1.4, trouvée au
  [billet de la version candidate](https://next.elysiajs.com/blog/elysia-20-rc/) ni sur le registre ;
- téléchargements hebdomadaires : Elysia 2 millions, Hono 106 millions ;
- contributions au dépôt d'Elysia : 1 920 pour l'auteur principal, 26 pour le suivant ;
- dans `atelier` : 101 fichiers important Elysia, environ 1 900 usages de ses schémas.

Les gains annoncés pour la 2.0 portent sur le démarrage, la mémoire et la taille, pas sur le débit.
Ils viennent des mesures de l'auteur
([billet de la bêta](https://elysiajs.com/blog/elysia-20.html)), non reproduites ici.

## Options envisagées

Les jugements sur les autres frameworks reposent sur une connaissance générale, sans essai : seules
leurs versions publiées et leurs téléchargements ont été relevés.

- **Hono** — très adopté et portable, le seul repli sérieux. Validation et description OpenAPI à
  assembler ; sa 5.0 était elle aussi en version candidate.
- **Fastify** — mûr, plusieurs mainteneurs, schémas proches. Pensé pour Node, sans client typé
  intégré comparable à Eden.
- **NestJS** — structure imposée et large écosystème. Réécriture vers des classes et des décorateurs,
  à rebours des conventions de code.
- **AdonisJS** — tout inclus, dont une couche de données et une authentification déjà présentes ici.
- **Koa** — minimal, presque tout serait à reconstruire.
- **tRPC** — typage de bout en bout qu'Eden fournit déjà, alors que les boutiques externes passent
  par OpenAPI ([ADR-0007](./ADR-0007-contrat-sdk.md)).
- **Nitro** — surtout utile avec Nuxt, écarté par [ADR-0001](./ADR-0001-stack-storefront.md) ; sa
  3.0 était en version candidate.
- **Elysia** — l'existant.

## Décision

**Elysia reste.** Un même schéma sert à valider, à décrire l'API et à générer le SDK
([ADR-0007](./ADR-0007-contrat-sdk.md), [ADR-0015](./ADR-0015-validation-typebox.md)), et aucun gain
relevé chez les autres ne justifiait de refaire cette chaîne.

**La 2.0 s'adopte à sa sortie stable, avant la 1.0 d'`atelier`** — extensions OpenAPI, CORS et Eden
comprises. Le déclencheur est la publication, pas une date.

## Conséquences

- La dépendance à un seul mainteneur est acceptée. Hono est le repli désigné.
- La 2.0 étant une réécriture, des défauts de jeunesse sont attendus.
- Ruptures relevées qui touchent `atelier`, sur la rc.6 et le billet de la bêta, sans essai de
  migration :
  - le chemin `elysia/type-system`, d'où viennent `TypeCompiler` et `FormatRegistry`, n'était plus
    exposé, et TypeBox passait de 0.34 à 1.x — le point le plus risqué, au cœur des champs et des
    entités configurables ;
  - les erreurs passent à `application/problem+json`, ce qui atteint le SDK et les boutiques ;
  - `resolve` disparaît au profit de `derive` dans les macros d'authentification et de droits ;
  - les options d'une route passent avant sa fonction de traitement ;
  - les extensions changent de scope, de `@elysiajs/*` à `@elysia/*`.
- Si la 1.0 d'`atelier` précède la 2.0 stable, il restera à choisir entre migrer sur une version
  candidate et exclure le format des erreurs de ce que la 1.0 promet.
- La migration et ses préalables sont au [backlog partagé](../backlog/shared.md).
