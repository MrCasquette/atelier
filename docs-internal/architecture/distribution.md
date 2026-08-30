# Distribution — ce qui sort du dépôt, et par quel canal

**Ce document décrit l'état courant.** Il ne justifie rien : chaque affirmation renvoie à la décision
qui l'a tranchée. Il se remplace quand la distribution change, il ne s'amende pas
([ADR-0060](../decisions/ADR-0060-natures-de-la-documentation.md)).

Ce qu'on **fait** pour publier — le flux, les gardes, les commandes — vit dans
[`operations/release.md`](../operations/release.md). Ici, seulement ce qui sort et par où.

## Deux canaux, deux publics

Ils ne se remplacent pas : Docker fait **tourner** un backend, npm **outille** le développement d'un
front. Docker ne peut pas fournir un client à importer dans un projet Astro.

| | **GHCR** | **npm** |
|---|---|---|
| Distribue | une image = une application qui tourne | du code = une librairie à intégrer |
| Sert à | déployer le backend d'un produit | consommer ce code dans un projet |
| Public | qui **héberge** | qui **développe un front**, ou scaffolde |
| Visibilité | **privée** — tirer exige un PAT `read:packages` | publique |

La visibilité privée de GHCR suit celle du dépôt, passé privé en juillet 2026
([ADR-0002](../decisions/ADR-0002-distribution.md)). Elle n'est pas un choix de distribution :
[l'ouvrir un jour reste à discuter](../backlog/sujets-a-discussion.md).

## Ce qui sort

**Une image runtime par produit**, et une seule : le dashboard n'a pas la sienne, l'API le sert en
statique sous l'espace réservé `/-/`
([ADR-0052](../decisions/ADR-0052-surfaces-exploitation-image-unique.md)). Échoppe publie
`ghcr.io/mrcasquette/echoppe-api`, multi-arch amd64 + arm64 ; Prisme n'a pas encore de surface
publiée.

**Sur npm**, ce que le scope dit et ce que le préfixe dit
([ADR-0063](../decisions/ADR-0063-appartenance-des-paquets.md)) :

| Paquet | Ce qu'il livre |
|---|---|
| `@axiome-apps/echoppe-client` | le SDK de l'API Échoppe, généré depuis son OpenAPI |
| `@axiome-apps/atelier-content` | le DSL de déclaration, partagé par les deux produits |
| `@axiome-apps/atelier-prose` | le rendu de la prose, partagé de même |
| `create-echoppe` | l'initializer d'une boutique — non scopé, contrainte de `npm create` |

Tout autre workspace est `private: true`. Ils sont **versionnés quand même** — `privatePackages.version`
vaut `true` — mais jamais publiés.

## Le contrat : Eden en interne, SDK OpenAPI dehors

| Consommateur | Comment il obtient les types | Pourquoi |
|---|---|---|
| le dashboard, dans le dépôt | types Eden depuis `@echoppe/api` | co-versionné, inférence directe |
| une boutique, hors du dépôt | `@axiome-apps/echoppe-client` | versionnable et découplé |
| un front non-TypeScript | génération locale depuis l'OpenAPI servi | aucune dépendance |

Le SDK est **généré depuis le contrat et publié dans le même commit** que lui — c'est ce que le
monorepo achète. L'OpenAPI est servi sur `/-/docs`, comme toute surface d'exploitation.

## Une boutique est un consommateur, pas un morceau du framework

**Invariant.** Une boutique vit dans son propre dépôt : elle dépend du SDK, parle à l'API déployée
par son URL, et naît de `create-echoppe`. La faire entrer dans le monorepo y coupleraient du code
client.

`apps/echoppe-store` n'est pas une exception : c'est un **exemple** qui dogfood le SDK, non
distribué. Ce que l'outil impose au front d'une boutique — et ce qu'il lui laisse — est dans
[la vue d'ensemble](./overview.md).

## Versionner : des unités indépendantes

Le runtime, chaque paquet publié : chacun porte **sa** version et ne bouge que quand son code bouge
([ADR-0023](../decisions/ADR-0023-versioning-tags.md)). Une boutique déclare donc une compatibilité —
« SDK ≥ 0.3, API ≥ 0.5 » — au lieu de suivre un numéro partagé.

Côté git, **une seule épine `v*`**, celle du runtime déployable ; les paquets vivent sur npm et ne
portent pas de tag. Canal unique `latest` : en `0.x`, semver suffit à dire l'instabilité, et
changesets publie de toute façon sur `latest` tant qu'un paquet n'a pas eu de release stable.
