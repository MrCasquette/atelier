# Le journal des décisions

**Un journal, pas une référence** : il dit ce qu'on a décidé et quand, jamais l'état courant du
système — qui vit dans [`architecture/`](../architecture/overview.md) et se met à jour, là où un
journal ne se réécrit pas ([ADR-0060](./ADR-0060-natures-de-la-documentation.md)). Chaque décision
est un fichier numéroté ; quand le détail est dense, elle *lie* le document qui le porte et qui, lui,
survit.

Le préfixe `ADR-` est un **identifiant de numérotation**, pas une restriction de contenu : le corpus
porte aussi des décisions de produit, d'exploitation, de convention, de méthode et de vocabulaire.
C'est le champ **`Type`** qui le dit, et il dit du même coup quelle nature porte l'état courant de
chaque décision ([ADR-0068](./ADR-0068-une-nature-se-declare-un-dossier-se-merite.md), glossaire).

Le repo porte **deux produits** — Échoppe (framework e-commerce) et Prisme (CMS). Chaque décision
déclare aussi sa **portée**, qui dit où vit le code concerné : `socle` (les raisons d'être du
monorepo), un nom de **package partagé**, `échoppe`, ou `prisme`. Le compteur est **unique et jamais
renuméroté** — cf. [ADR-0024](./ADR-0024-portee-adr.md).

## Format

```
# ADR-000X — <titre>
Statut : accepté | proposé   ·   Date   [· <relation> ADR-00YY]
         relations closes (ADR-0071) : précisé par · corrigé par · remplacé par · déprécié
         une relation nomme toujours sa cible, sauf « déprécié »
Portée : socle | <package> | échoppe | prisme          où vit le code concerné
Type   : Architecture | Produit | Exploitation | Convention | Méthode | Vocabulaire
                                                       quelle nature porte l'état courant
## Contexte            le problème / la contrainte
## Options envisagées
## Décision
## Conséquences        impacts, dette, suivis
## Détail (optionnel)  → lien vers le fichier détaillé
```

| `Type` | L'état courant de cette décision vit dans |
|---|---|
| `Architecture` | [`architecture/`](../architecture/overview.md) |
| `Produit` | `specifications/` |
| `Exploitation` | [`operations/`](../operations/release.md) |
| `Convention` | [`conventions.md`](../conventions.md) |
| `Méthode` | [`AGENTS.md`](../../AGENTS.md) |
| `Vocabulaire` | [`glossaire.md`](../glossaire.md) |

Le champ est obligatoire depuis ADR-0068. Les décisions antérieures ne le portent pas encore dans
leur en-tête — la colonne ci-dessous fait foi, et le champ se rétro-remplit quand un fichier est
ouvert pour une autre raison.

## Index — `socle` · Les raisons d'être du monorepo

| N° | Titre | Type | Statut | Détail |
|----|-------|------|--------|--------|
| [0002](./ADR-0002-distribution.md) | Distribution : Docker (runtime) + npm (SDK/CLI), modèle déploiement A | Architecture | accepté · précisé par [0062](./ADR-0062-scope-et-critere-de-publication.md) | [distribution-architecture.md](../architecture/distribution.md) |
| [0003](./ADR-0003-runtime-pm.md) | Runtime & package manager : PM-agnostique, Bun API / Node front | Architecture | accepté | [conventions.md](../conventions.md) |
| [0004](./ADR-0004-migrations-release.md) | Migrations au boot + validation release (sources vs artefact) | Architecture | accepté · précisé par [0054](./ADR-0054-ports-rang-de-pile.md), [0066](./ADR-0066-ce-qui-execute-nomme-son-produit.md) | [release.md](../operations/release.md) |
| [0015](./ADR-0015-validation-typebox.md) | Validation à la frontière : TypeBox / Elysia (pas Zod) | Architecture | accepté | — |
| [0016](./ADR-0016-conventions-front-admin.md) | Conventions front admin (atomic design, imports directs, types Eden) | Convention | accepté | [conventions.md](../conventions.md) |
| [0023](./ADR-0023-versioning-tags.md) | Versioning : épine `v*` produit, packages versionnés sur npm | Exploitation | accepté · amendé en place le 2026-08-18 (rang `1.0.0`, surfaces publiées, garde de couverture) | [release.md](../operations/release.md) |
| [0024](./ADR-0024-portee-adr.md) | Portée des ADR : un compteur unique, un champ de portée | Méthode | accepté · précisé par [0060](./ADR-0060-natures-de-la-documentation.md) | — |
| [0025](./ADR-0025-deux-produits-un-repo.md) | Deux produits, un repo : frontière core / packages | Architecture | accepté · précisé par [0058](./ADR-0058-fraternite-des-produits.md) | — |
| [0033](./ADR-0033-organisation-monorepo.md) | Organisation du monorepo : disposition à plat, deux cores, packages partagés | Architecture | accepté · précisé par [0059](./ADR-0059-nom-nu-et-prefixe-de-scission.md) | — |
| [0041](./ADR-0041-hierarchie-autorites.md) | Hiérarchie des autorités : framework → décision produit → SSOT personnelle | Méthode | accepté | — |
| [0044](./ADR-0044-surface-http-paquets-partages.md) | Un paquet partagé n'expose pas de routes : `service` + `model`, jamais Elysia | Architecture | accepté | — |
| [0050](./ADR-0050-exception-jamais-reponse-http.md) | Une exception ne compose jamais une réponse HTTP | Architecture | accepté · amendé en place le 2026-08-16 · précisé par [0069](./ADR-0069-une-route-partagee-recoit-une-decision.md), [0070](./ADR-0070-un-produit-compose-son-vocabulaire-de-fautes.md) | [audit-couverture-documentaire.md](../audits/audit-couverture-documentaire.md) |
| [0034](./ADR-0034-identite-referentiel-reglages.md) | Identité, référentiel et réglages : ce que l'outil possède | Architecture | accepté · corrigé par [0040](./ADR-0040-identite-site-entite-legale.md) | — |
| [0052](./ADR-0052-surfaces-exploitation-image-unique.md) | Les surfaces d'exploitation sous `/-/`, le dashboard servi par l'API | Architecture | accepté · précise [0002](./ADR-0002-distribution.md) | [ports.md](../architecture/ports.md) |
| [0053](./ADR-0053-commentaire-passe-agissant.md) | Un commentaire garde le passé seulement s'il est encore agissant | Convention | accepté | — |
| [0054](./ADR-0054-ports-rang-de-pile.md) | Un port publié appartient à l'instance : la grille et le rang de pile | Architecture | accepté · précise [0004](./ADR-0004-migrations-release.md) · précisé par [0066](./ADR-0066-ce-qui-execute-nomme-son-produit.md) | [ports.md](../architecture/ports.md) |
| [0055](./ADR-0055-publics-de-la-configuration.md) | Trois publics de la configuration, un fichier chacun | Exploitation | accepté · précisé par [0065](./ADR-0065-configuration-par-nature.md) | [configuration.md](../../docs/guide/configuration.md) |
| [0056](./ADR-0056-racine-de-donnees.md) | Une racine de données, montée hors du répertoire applicatif | Architecture | accepté · précise [0018](./ADR-0018-stockage-media.md) | — |
| [0058](./ADR-0058-fraternite-des-produits.md) | Deux produits frères, des recompositions inégales | Architecture | accepté · précise [0025](./ADR-0025-deux-produits-un-repo.md) · précisé par [0069](./ADR-0069-une-route-partagee-recoit-une-decision.md), [0070](./ADR-0070-un-produit-compose-son-vocabulaire-de-fautes.md) | — |
| [0059](./ADR-0059-nom-nu-et-prefixe-de-scission.md) | Un paquet garde son nom, sa scission se qualifie | Convention | accepté · précise [0033](./ADR-0033-organisation-monorepo.md) · précisé par [0063](./ADR-0063-appartenance-des-paquets.md) | — |
| [0060](./ADR-0060-natures-de-la-documentation.md) | La documentation a cinq natures, l'ADR n'en est qu'une | Méthode | accepté · précise [0024](./ADR-0024-portee-adr.md) · corrigé par [0071](./ADR-0071-une-decision-peut-en-corriger-une-autre.md) | — |
| [0062](./ADR-0062-scope-et-critere-de-publication.md) | Un paquet sort s'il tourne chez le dev, et son scope nomme l'organisation | Exploitation | accepté · précise [0002](./ADR-0002-distribution.md) · corrigé par [0063](./ADR-0063-appartenance-des-paquets.md) | — |
| [0063](./ADR-0063-appartenance-des-paquets.md) | Le scope dit qui publie, le nom dit à quoi le paquet appartient | Convention | accepté · corrige [0062](./ADR-0062-scope-et-critere-de-publication.md) | — |
| [0065](./ADR-0065-configuration-par-nature.md) | Un fichier de configuration porte une nature, pas un produit par défaut | Exploitation | accepté · précise [0055](./ADR-0055-publics-de-la-configuration.md) · précisé par [0067](./ADR-0067-un-prerequis-se-declare.md) | — |
| [0066](./ADR-0066-ce-qui-execute-nomme-son-produit.md) | Ce qui exécute nomme son produit, ce qui vérifie n'en nomme aucun | Exploitation | accepté · précise [0004](./ADR-0004-migrations-release.md), [0054](./ADR-0054-ports-rang-de-pile.md), [0065](./ADR-0065-configuration-par-nature.md) · précisé par [0067](./ADR-0067-un-prerequis-se-declare.md) | — |
| [0067](./ADR-0067-un-prerequis-se-declare.md) | Un prérequis se déclare, et ce qui n'a pas de question se génère | Exploitation | accepté · précise [0065](./ADR-0065-configuration-par-nature.md), [0066](./ADR-0066-ce-qui-execute-nomme-son-produit.md) | [configuration.md](../../docs/guide/configuration.md) |
| [0068](./ADR-0068-une-nature-se-declare-un-dossier-se-merite.md) | Une nature se déclare, un dossier se mérite | Méthode | accepté · précise [0060](./ADR-0060-natures-de-la-documentation.md) | — |
| [0069](./ADR-0069-une-route-partagee-recoit-une-decision.md) | Une route partagée reçoit une décision, pas un plugin | Architecture | accepté · précise [0058](./ADR-0058-fraternite-des-produits.md), [0050](./ADR-0050-exception-jamais-reponse-http.md) · corrigé par [0070](./ADR-0070-un-produit-compose-son-vocabulaire-de-fautes.md) | — |
| [0070](./ADR-0070-un-produit-compose-son-vocabulaire-de-fautes.md) | Un produit compose son vocabulaire de fautes | Convention | accepté · précise [0058](./ADR-0058-fraternite-des-produits.md), [0050](./ADR-0050-exception-jamais-reponse-http.md) · corrige [0069](./ADR-0069-une-route-partagee-recoit-une-decision.md) · précisé par [0072](./ADR-0072-un-vocabulaire-se-ferme-a-la-fabrique.md) | [conventions.md](../conventions.md) |
| [0071](./ADR-0071-une-decision-peut-en-corriger-une-autre.md) | Une décision peut en corriger une autre | Méthode | accepté · corrige [0060](./ADR-0060-natures-de-la-documentation.md) | [conventions.md](../conventions.md) |
| [0072](./ADR-0072-un-vocabulaire-se-ferme-a-la-fabrique.md) | Un vocabulaire se ferme à la fabrique, pas à l'appel | Convention | accepté · précise [0070](./ADR-0070-un-produit-compose-son-vocabulaire-de-fautes.md) | [conventions.md](../conventions.md) |

## Index — `client` · SDK et contrat d'API

| N° | Titre | Type | Statut | Détail |
|----|-------|------|--------|--------|
| [0007](./ADR-0007-contrat-sdk.md) | Contrat API & SDK figé (OpenAPI SSOT, Eden interne / SDK externe) | Architecture | accepté | [distribution-architecture.md](../architecture/distribution.md) |

## Index — `auth` · Authentification et autorisation

| N° | Titre | Type | Statut | Détail |
|----|-------|------|--------|--------|
| [0008](./ADR-0008-auth-sessions.md) | Auth : sessions Postgres (pas JWT), cookies HTTP-only, RBAC | Architecture | accepté · précisé par [0037](./ADR-0037-principaux-surfaces.md), [0038](./ADR-0038-ressources-ouvertes-delegation.md) | [api-keys.md](../architecture/cles-api.md) |
| [0013](./ADR-0013-modele-rbac.md) | Modèle RBAC (rôles / permissions) | Architecture | accepté · précisé par [0037](./ADR-0037-principaux-surfaces.md), [0038](./ADR-0038-ressources-ouvertes-delegation.md) | [audit-rbac-plan.md](../audits/audit-rbac-plan.md) |
| [0014](./ADR-0014-cles-api-machine.md) | Authentification machine (clés d'API) | Architecture | accepté | [api-keys.md](../architecture/cles-api.md) |
| [0037](./ADR-0037-principaux-surfaces.md) | Principaux, surfaces et sessions : un registre plutôt qu'une union fermée | Architecture | accepté | — |
| [0038](./ADR-0038-ressources-ouvertes-delegation.md) | Ressources ouvertes, délégation des droits, rôles système | Architecture | accepté · précisé par [0047](./ADR-0047-autorite-principal.md) | — |
| [0047](./ADR-0047-autorite-principal.md) | Autorité d'un principal : un prédicat unique, l'administrateur par soustraction, la propriété comme drapeau | Architecture | accepté · amendé en place le 2026-08-11 | — |
| [0048](./ADR-0048-invitation-utilisateur.md) | Inviter un utilisateur : le créateur ne connaît jamais le mot de passe | Produit | accepté · précisé par [0057](./ADR-0057-amorcage-du-proprietaire.md) | — |
| [0049](./ADR-0049-schema-sequence-de-champs.md) | Le schema est une séquence de champs, pas un dictionnaire | Architecture | accepté | — |
| [0051](./ADR-0051-garde-credentials.md) | Garde des credentials : choix reporté à l'implémentation commune | Architecture | proposé | — |
| [0057](./ADR-0057-amorcage-du-proprietaire.md) | Le premier compte naît d'une commande, jamais d'une variable | Produit | accepté · précise [0048](./ADR-0048-invitation-utilisateur.md) | [installation.md](../../docs/guide/installation.md) |

## Index — `content` · Page-builder, entités, texte riche

| N° | Titre | Type | Statut | Détail |
|----|-------|------|--------|--------|
| [0012](./ADR-0012-module-contenu.md) | Module contenu / page-builder headless (`@mrcasquette/content`) | Architecture | accepté | [content-module.md](../architecture/contenu.md) |
| [0030](./ADR-0030-texte-riche-markdown.md) | Texte riche : Markdown, attributs sémantiques, saut dur explicite | Produit | accepté · précisé par [0061](./ADR-0061-prose-directives-declarees.md) | — |
| [0031](./ADR-0031-i18n-champs-localises.md) | i18n de contenu : champs localisés, décidé mais non implémenté | Produit | accepté | — |
| [0032](./ADR-0032-cibles-referencables.md) | Cibles référençables : le lien déclaré, la résolution ouverte | Architecture | accepté | — |
| [0035](./ADR-0035-interpolation-variables.md) | Interpolation de variables dans le contenu | Produit | accepté | — |
| [0036](./ADR-0036-cycle-de-vie-contenu.md) | Cycle de vie du contenu : un statut déclaré, pas de versionnement | Produit | accepté | — |
| [0026](./ADR-0026-sections-entites.md) | Sections et entités : deux natures de contenu | Architecture | accepté | [lexique-prisme.md](../glossaire.md) |
| [0027](./ADR-0027-entites-tables-reelles.md) | Entités en vraies tables, déclarées en code et poussées | Architecture | accepté | — |
| [0039](./ADR-0039-entites-singleton.md) | Cardinalité d'une entité : singleton déclaré, borne haute seulement | Produit | accepté | — |
| [0043](./ADR-0043-lexique-contenu.md) | Ratification du lexique du contenu, `definition` et le découpage `content` / `menu` | Vocabulaire | accepté | [lexique-prisme.md](../glossaire.md) |
| [0045](./ADR-0045-cles-etrangeres-entites.md) | Clés étrangères d'une entité : la cible déclare son stockage, `required` dit la politique | Architecture | accepté | [entites.md](../architecture/entites.md) |
| [0046](./ADR-0046-entites-referencables.md) | Une entité déclare son lien : les trois modes résolus, inscription à la poussée | Architecture | accepté | [entites.md](../architecture/entites.md) |
| [0061](./ADR-0061-prose-directives-declarees.md) | La prose déclare ses directives, l'outil reste remplaçable | Architecture | accepté · précise [0030](./ADR-0030-texte-riche-markdown.md) · corrigé par [0064](./ADR-0064-frontiere-de-validation-de-la-prose.md) | — |
| [0064](./ADR-0064-frontiere-de-validation-de-la-prose.md) | La prose se corrige à l'édition, elle ne se refuse pas à l'écriture | Produit | accepté · corrige [0061](./ADR-0061-prose-directives-declarees.md) | — |

## Index — `assets` · Média et images

| N° | Titre | Type | Statut | Détail |
|----|-------|------|--------|--------|
| [0018](./ADR-0018-stockage-media.md) | Stockage média (disque local, arbre de dossiers) | Architecture | accepté · précisé par [0056](./ADR-0056-racine-de-donnees.md) | — |
| [0021](./ADR-0021-strategie-images.md) | Stratégie images : pas de resize serveur, dimensions exposées | Architecture | accepté | — |

## Index — `identity` · Identité du site et entité légale

| N° | Titre | Type | Statut | Détail |
|----|-------|------|--------|--------|
| [0040](./ADR-0040-identite-site-entite-legale.md) | Identité du site et entité légale : structure commune, exigence par produit | Architecture | accepté | — |

## Index — `adapters` · Providers externes

| N° | Titre | Type | Statut | Détail |
|----|-------|------|--------|--------|
| [0011](./ADR-0011-adapters-providers.md) | Adapters de providers externes (paiement / livraison / communication) | Architecture | accepté · précisé par [0033](./ADR-0033-organisation-monorepo.md) | — |

## Index — `échoppe` · Framework e-commerce

| N° | Titre | Type | Statut | Détail |
|----|-------|------|--------|--------|
| [0001](./ADR-0001-stack-storefront.md) | Stack storefront : Astro hybrid + îlots Vue (topologie B) | Architecture | accepté | — |
| [0005](./ADR-0005-panier-stock.md) | Panier & stock : capture manuelle Stripe + garde atomique Postgres | Produit | accepté | — |
| [0006](./ADR-0006-visibilite-catalogue.md) | Sécurité visibilité catalogue : 404 vs 403, `adminOnly` | Produit | accepté | [security-audit.md](../audits/security-audit.md) |
| [0009](./ADR-0009-variante-defaut-image.md) | Variante par défaut (exclusivité + fallback publié) & `featuredImage` | Produit | accepté | — |
| [0010](./ADR-0010-personnalisation-produit.md) | Personnalisation produit (champs déclarés, optionnelle par produit) | Produit | accepté | — |
| [0017](./ADR-0017-documents-typst.md) | Génération de documents (factures / reçus via Typst) | Architecture | accepté | — |
| [0019](./ADR-0019-tags-produit.md) | Tags produit (entité gérée + slug, surface storefront) | Produit | accepté | — |
| [0020](./ADR-0020-colormetadata-double-representation.md) | ColorMetadata : représentation double verrouillée (pas un drift) | Architecture | accepté | — |
| [0022](./ADR-0022-produits-lies.md) | Produits liés : curation directionnelle + fallback voisinage | Produit | accepté | — |
| [0042](./ADR-0042-structure-api-modules.md) | Structure de l'API : modules Elysia, règle de propriété, `lib/` | Architecture | accepté | — |

## Index — `prisme` · CMS

| N° | Titre | Type | Statut | Détail |
|----|-------|------|--------|--------|
| [0028](./ADR-0028-activation-entites.md) | Prisme : activation à la carte, presets, masquer / supprimer | Produit | accepté · **V2** | — |
| [0029](./ADR-0029-rendu-generique.md) | Prisme : rendu générique et front livré (V2) | Produit | accepté · **V2** | — |

## Conventions (non-ADR)

Pièges récurrents — documentés à part, référencés par les ADR mais sans décision d'architecture à
trancher :
- **Eden verbe réservé** — ne jamais nommer un segment de route comme un verbe HTTP (`options`,
  `get`…) si le client Eden passe un param dessus (casse la forme appel). Cf. ADR-0007.
- `PATTERNS.md` (conventions front, désormais actées en ADR-0016) et `ports.md` (allocation des ports
  dev) restent des références détaillées.
