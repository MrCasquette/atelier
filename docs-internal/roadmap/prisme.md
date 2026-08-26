# Roadmap Prisme

> Ce que Prisme est, par jalon, et ce qui reste ouvert. Les décisions vivent dans les
> [ADR](../decisions/README.md) ; les travaux concrets vivent dans le
> [backlog Prisme](../backlog/prisme.md), et les briques communes dans le
> [backlog shared](../backlog/shared.md). Ce document fait le lien.
>
> Périmètre mesuré : [perimetre-prisme.md](../audits/audit-perimetre-prisme.md).

## Ce qu'est Prisme

Un **CMS léger**, pour utilisateur final — pas un outil d'équipe marketing. Il partage un repo, une
philosophie et des packages avec Échoppe, mais résout un problème différent et n'en dépend pas
([ADR-0025](../decisions/ADR-0025-deux-produits-un-repo.md)).

Son modèle repose sur une distinction unique : **une section est de la présentation, une entité est
de la donnée** ([ADR-0026](../decisions/ADR-0026-sections-entites.md)). Le stockage suit la nature de la
chose — jsonb pour ce qui n'a de sens que rendu, vraies tables souveraines avec clés étrangères pour
ce qui garde son sens sans Prisme.

## V1 — headless, dev only

Le dev écrit son front, comme pour Échoppe. Il n'y a ni preset, ni écran d'activation, ni rendu
livré. Le profil servi est **l'utilisateur standard qui a un dev**.

| Périmètre | ADR | Tâche |
|---|---|---|
| Sections vs entités | [0026](../decisions/ADR-0026-sections-entites.md) | — |
| Entités en vraies tables, déclarées en code et poussées | [0027](../decisions/ADR-0027-entites-tables-reelles.md) | — |
| Texte riche en Markdown | [0030](../decisions/ADR-0030-texte-riche-markdown.md) | #10 |
| Cardinalité des entités — singleton déclaré | [0039](../decisions/ADR-0039-entites-singleton.md) | — |
| Cibles référençables (découplage des menus) | [0032](../decisions/ADR-0032-cibles-referencables.md) | #8 |
| Identité, référentiel, réglages | [0034](../decisions/ADR-0034-identite-referentiel-reglages.md) | #9 |
| Interpolation de variables, humble | [0035](../decisions/ADR-0035-interpolation-variables.md) | #12 |
| Statut déclaré, pas de versionnement | [0036](../decisions/ADR-0036-cycle-de-vie-contenu.md) | — |

**Prérequis d'infrastructure** — indépendants du CMS, mais bloquants. **Les quatre sont levés**
(vérifié le 2026-08-22) :

| | Tâche | État |
|---|---|---|
| Découper `enums.ts` par domaine | #2 | le fichier n'existe plus |
| Sonde d'extraction `@repo/assets` | #3 | `packages/assets` extrait |
| Découpler les templates email | #7 | `registerEmailTemplate` est générique ; les gabarits du commerce vivent dans `echoppe-core/src/services/storefront-emails.ts`, et un test verrouille que le socle ne les connaît pas |
| Réorganiser le monorepo, scinder le core | #11 | `echoppe-core` + dix-huit `@repo/*` |

Plus rien d'infrastructurel ne bloque donc le vertical slice. Ce bloc disparaîtra avec cette
section.

**Auth** — tranché, à implémenter **avant** le mécanisme de push d'entités :

| | ADR | Tâche |
|---|---|---|
| Registre de principaux, surfaces `admin`/`public`, une session par sujet | [0037](../decisions/ADR-0037-principaux-surfaces.md) | #17 ✅ |
| Espace `entity:`, rien par défaut, délégation, clé de rôle système | [0038](../decisions/ADR-0038-ressources-ouvertes-delegation.md) | #18 ✅ (délégation) · #26 (espace `entity:`) |

Rôles de la surface admin : **Owner** (tout, non révocable), **Admin** (tout y compris le schéma,
sauf révoquer l'Owner), **Editor** (ce qu'on lui accorde, borné par la délégation). Pas de rôle
`Dev` — en V1 le droit de schéma s'exerce par une clé d'API `write:schema`.

## V2 — Prisme outil pour utilisateur final

C'est le **momentum** : Prisme cesse d'être dev-only. C'est là qu'apparaît son différenciateur —
un CMS headless où l'utilisateur active une entité et la voit en ligne le jour même, sans thème et
sans dev. Ni Strapi ni Directus ne le font.

| Chantier | ADR | État |
|---|---|---|
| Rendu générique dérivé des `kind` de champs, remplaçable champ par champ | [0029](../decisions/ADR-0029-rendu-generique.md) | décidé |
| Section « liste d'entités » — le mécanisme de branchement | [0029](../decisions/ADR-0029-rendu-generique.md) | décidé |
| `apps/prisme-store` livré en image Docker | [0029](../decisions/ADR-0029-rendu-generique.md) | décidé |
| Presets d'entités, activation à la carte, masquer/supprimer | [0028](../decisions/ADR-0028-activation-entites.md) | décidé |
| Thèmes utilisateurs, appuyés sur le rendu générique | [0029](../decisions/ADR-0029-rendu-generique.md) | à concevoir |
| Interpolation de variables, poussée | [0035](../decisions/ADR-0035-interpolation-variables.md) | à définir selon l'usage |
| Reconstruction du front après changement de contenu — *deploy hook* sortant | [0028](../decisions/ADR-0028-activation-entites.md) | à concevoir |

### Le chantier le plus dur de la V2, et il n'est pas dans les ADR

**Le déploiement pour un utilisateur non technique.** Un utilisateur sans dev ne posera ni reverse
proxy, ni TLS, ni DNS. Le front livré ne suffit pas : il faut soit une image tout-en-un avec TLS
automatique, soit un installeur, soit de l'hébergement.

C'est un problème distinct du rendu générique, et probablement plus difficile. Sans lui, la V2 sert
un utilisateur qui sait déployer — c'est-à-dire pas celui qu'elle vise.

## Non tranché

Relevé du 2026-08-10, après la session d'instruction de #27.

| Sujet | Où |
|---|---|
| GUI de conception d'entités, ultérieurement — purement additif | [0027](../decisions/ADR-0027-entites-tables-reelles.md) |
| Granularité de remplacement du rendu : par `kind`, par entité, ou les deux | [0029](../decisions/ADR-0029-rendu-generique.md) |
| Où vit la liste des langues ; le statut est-il localisé | [0031](../decisions/ADR-0031-i18n-champs-localises.md) |
| Prévisualisation d'un brouillon — un jeton côté front, distinct du versionnement | [0036](../decisions/ADR-0036-cycle-de-vie-contenu.md) |
| Scope npm du SDK Prisme | [0033](../decisions/ADR-0033-organisation-monorepo.md) |
| i18n de l'interface admin — sans effet sur le modèle, peut attendre | [0031](../decisions/ADR-0031-i18n-champs-localises.md) |
| Injection de dépendance pour `db` — touche des signatures, pas le modèle | #24 |

Aucun de ces sujets ne bloque #27. Le jeton d'aperçu attend un front livré : en V1 le dev écrit le
sien, une lecture authentifiée suffit.

## Tranché le 2026-08-10 — l'instruction préalable à #27

| Sujet | Décision | Où |
|---|---|---|
| Permission de modifier le schéma | `schema` tient au RANG, non délégable ; la délégation vaut aussi pour les scopes d'une clé (→ #30) | [0038](../decisions/ADR-0038-ressources-ouvertes-delegation.md), amendements |
| Surface front d'une entité | route générique `/entities/:name[/:slug]` — le contrat figé décide | [0027](../decisions/ADR-0027-entites-tables-reelles.md), amendement |
| Singleton non renseigné | `200 { data: null }` ; le `404` reste pour le non-déclaré | [0039](../decisions/ADR-0039-entites-singleton.md), amendement |
| Nom d'une entité hors de sa table | `entity:<nom>`, partout — RBAC et cibles référençables | [0032](../decisions/ADR-0032-cibles-referencables.md), amendement |
| Ressource RBAC d'une entité | dérivée du registre, jamais matérialisée | [0038](../decisions/ADR-0038-ressources-ouvertes-delegation.md), amendement (2) |

Tranchés antérieurement, que ce tableau listait encore à tort :

- **Nom du package d'identité** — `@repo/identity` existe depuis #15.
- **Lexique** — ratifié par [ADR-0043](../decisions/ADR-0043-lexique-contenu.md).
- **Surface storefront** — la question elle-même portait un mot d'Échoppe ; on dit « front » dans
  tout ce qui est partagé (cf. [lexique](../glossaire.md)).
