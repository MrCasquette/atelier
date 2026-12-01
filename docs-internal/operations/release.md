# Publier une version — mécanique, invariant, gardes

Point d'entrée unique de la publication. Le **comment** pas-à-pas destiné au consommateur vit dans
[`docs/dev/releasing.md`](../../docs/dev/releasing.md) ; le détail **npm/changesets** dans
[`distribution.md`](../architecture/distribution.md). Ici : la mécanique, ce qu'elle garantit, et ce
qui refuse de la laisser dériver.

## En une phrase

Échoppe publie plusieurs artefacts **versionnés indépendamment** (ADR-0023), en **un seul acte
humain** : le **merge de la PR « Version Packages »**. Chaque unité n'avance que quand *son* code
change ; la version n'est jamais saisie à la main — elle vient du **niveau de bump** du changeset.

## L'invariant

> Pull image → migrate (base **vierge** ou **upgrade**) → `200` sur les routes clés,
> vérifié sur l'**artefact publié**, pas sur la base de dev.

Corollaire : `db <produit> push` est du prototypage local. Il ne produit pas de migration, donc ne
prouve **rien** sur ce que l'image embarque. La seule vérité de prod = le dossier
`packages/echoppe-core/drizzle/` appliqué au boot.

## Unités de release indépendantes (ADR-0023)

| Unité | Package(s) | Artefact | Tag git |
|-------|-----------|----------|---------|
| **runtime** | `@echoppe/api` + `@echoppe/admin` (paire `fixed`) | images Docker | **`v*`** (+ GitHub Release) |
| **sdk** | `@axiome-apps/echoppe-client` | npm | — (npm = registre) |
| **content** | `@axiome-apps/atelier-content` | npm | — |
| **prose** | `@axiome-apps/atelier-prose` | npm | — |
| **cli** | `create-echoppe` | npm | — |

- **Une seule épine de tags git : `v*`** = le runtime déployable. Les packages npm ne sont **pas**
  taggés en git (`changeset publish --no-git-tag`, action `create-github-releases` et `push-git-tags` à `false`) — leur
  registre de versions **est npm**.
- `api`/`admin` sont **privés mais versionnés** par changesets (`privatePackages.version: true`) →
  bump + `CHANGELOG` en repo, sans publication npm. La version `v*` vient de `apps/echoppe-api/package.json`.
- **0.x** : un changement **cassant = `minor`** (`major` réservé au passage 1.0). Mode pre changesets
  **désactivé** → versions propres (`0.6.0`, pas `-next.N`), publiées sur le dist-tag **`latest`**.
- Raccourci : `bun run ship <unité> <niveau> "résumé"` (ex. `ship runtime minor "…"`) crée le
  changeset, committe, pousse `main`. Sans args → interactif. `--dry` pour l'aperçu.

## Le flux one-move

```
bun run ship <unité> <niveau> "…"  (ou changeset committé + git push main)
        │
        ▼
 push main ──► release.yml ──► PR « Version Packages » (bump + CHANGELOG)   [aucune publication]
                                      │
                                  MERGE  ◄── unique acte humain
                                      │
                        release.yml (re-run sur main) :
                          1. changesets publish → npm (paquets bumpés ; --no-git-tag)
                          2. SI runtime bumpé (v x.y.z absent d'origin) :
                             tag v x.y.z + GitHub Release (GITHUB_TOKEN → ne re-déclenche rien)
                          3. SI runtime bumpé : job `images` ──workflow_call──► docker-build.yml
                                                               ├─ gate T2–T5 (base vierge, upgrade,
                                                               │   contrat, idempotence)
                                                               └─ push images :x.y.z + :latest
```

Un release **sdk/content/cli seul** publie npm et **ne crée ni tag ni image**. Un release **runtime**
tague `v*` + construit les images. Les deux peuvent coexister dans un même merge.

Échappatoire manuelle : un `push` de tag `v*` déclenche `docker-build.yml` seul (re-cut d'images hors
release npm). C'est un secours, pas la voie normale.

## Les gardes anti-dérive

Chaque garde attrape une classe de « faux vert » **le plus tôt possible**.

| Garde | Où | Attrape |
|-------|-----|---------|
| **Drift Drizzle** (T1) | `ci.yml` (PR/push) | schéma TS modifié sans migration générée (`db:generate` + `git diff`) — cause de l'incident 0.4.0 |
| **Drift contrat** | `ci.yml` (PR/push) | route changée sans SDK figé régénéré (`contracts:check` : régénère depuis l'app pure + `git diff` sur les types) — dès la PR, plus seulement au gate T4 |
| **Validation env** | boot API (`env.ts`) | config incomplète (`DATABASE_URL`, `ENCRYPTION_KEY`) → refus au démarrage avec message clair, avant crash cryptique |
| **Gate image T2–T5** | `docker-build.yml` (`integration` needs `build-and-push`) | image cassée : base vierge (T2), upgrade depuis `:latest` (T3), parité contrat (T4), idempotence seeds (T5) — aucune image ne part si un test casse |

### Ce que chaque test du gate vérifie

- **T1 — anti-dérive du schéma** (`ci.yml`, job `quality`). Après `db:generate`,
  `git diff --exit-code` sur `packages/echoppe-core/drizzle/` doit être propre → échoue si
  `schéma ≠ migrations committées`. La CI n'utilise jamais `db push`.
- **T2 — base vierge depuis l'image** (`apps/echoppe-api/scripts/test-image.ts`). Postgres jetable →
  image `api` buildée (migrate au boot) → seed démo (produit `color`) → assert `/products/` `200`
  (images/swatches non vides), `/products/by-slug/{slug}` `200` avec `options[].type` /
  `values[].metadata`, `/countries/` `200` non vide.
- **T3 — chemin upgrade** (même orchestrateur). La base n-1 est créée par l'**image publiée
  précédente** (`PREV_IMAGE`, défaut `:latest` → migrations 0000-N + journal réel), puis la nouvelle
  image applique les migrations forward au boot → on rejoue T2. Pas de fixture SQL à maintenir.
  Empêche « marche en fresh, casse en upgrade ».
- **T4 — parité contrat** (même orchestrateur). SDK régénéré depuis l'OpenAPI de l'image → `git diff`
  sur les fichiers de **types** (`openapi.ts` / `models.ts` / `facade.ts`). `openapi.json` n'est pas
  gardé : l'émission de `additionalProperties` par TypeBox y varie de façon cosmétique.
- **T5 — idempotence des seeds** (même orchestrateur). Re-boot de l'image (migrate rejoué) → healthy
  et `country` toujours à une France (upsert idempotent).

**Branchement.** T1 dans `ci.yml` (push/PR) plus l'API assemblée (`test:api`). T2–T5 dans
`docker-build.yml`, job `integration` **dont dépend `build-and-push`** (`needs`) : aucune image ne
part sur le registre si le gate échoue. En local : `bun run integration echoppe image`
(auto-provisionne tout, `INTEGRATION_IMAGE` pour réutiliser un build).

Invariant transverse : **la vérité de prod = les migrations committées appliquées à l'image
publiée**, jamais `db push`, qui est dev-only.

## Le premier paquet d'un nom ne se publie jamais par la CI

**Un *trusted publisher* ne se configure que sur un paquet qui existe.** npm ne sait pas
pré-enregistrer un nom : tant que le paquet n'est pas au registre, il n'y a rien sur quoi poser la
règle, et le `changeset publish` de la CI échoue en `ENEEDAUTH` — le jeton OIDC n'a pas de
contrepartie à échanger.

L'amorçage d'un nom neuf se fait donc **à la main, une seule fois** :

1. le bump est mergé (`main` porte la version), et le run `Release` échoue sur ce paquet seul — les
   autres sont sautés, rien n'est à moitié publié, aucune version n'est brûlée ;
2. `bun run --cwd packages/<paquet> build`, puis `npm publish --access public` depuis son dossier ;
3. le *trusted publisher* se configure alors sur sa page npm — dépôt, `release.yml`, environment
   vide ;
4. re-run du workflow en échec pour le repasser au vert : `changeset publish` est **idempotent**, il
   recalcule ce qui manque au registre et ne trouve plus rien.

Toutes les versions suivantes passent par la CI, comme les autres.

**Piège de vérification** : juste après ce premier `npm publish`, le *packument*
(`registry.npmjs.org/<nom>`) peut rendre `404` pendant plusieurs minutes alors que la publication a
réussi — le CDN a mis en cache le `404` que `npm publish` lui-même est allé chercher juste avant de
pousser. L'endpoint **versionné** (`…/<nom>/<version>`), lui, rend `200` tout de suite. C'est le bon
témoin, et `npm access list packages <scope>` confirme l'existence indépendamment du cache. Ne pas
republier, ne pas bumper : attendre.

Ça vaudra pour `prisme-client` et `create-prisme`.

## Commandes

| Commande | Rôle |
|----------|------|
| `bun run contracts` | régénère le SDK figé depuis l'app pure offline (remplace le boot `:8101` manuel) |
| `bun run contracts:check` | idem + échoue si les types divergent des routes (garde CI) |
| `bun run ship <unité> <niveau> "msg"` | cut une release d'une unité (runtime/sdk/content/prose/cli) → changeset + push `main` (interactif sans args) |
| `bun run integration echoppe image` | rejoue le gate T2–T5 en local |
| `bun run integration echoppe api` | l'API assemblée contre un Postgres jetable |

## Checklist minimale

1. Travail committé, `type-check` + `lint` + `test` verts.
2. Schéma changé → migration committée (`db <produit> generate`, diff propre).
3. Contrat changé → `bun run contracts` committé.
4. `bun run ship <unité> <niveau> "résumé"` (ou push d'un changeset déjà committé).
5. **Merge de la PR** → npm (paquets bumpés) et/ou tag `v*` + images (si runtime bumpé). Fin.

## Garde-fous environnement

- **Ne jamais** migrer ni seeder une base de production. Conteneurs `dpc-*` = boutique réelle.
  Framework = `echoppe-*`, ou éphémère jetable.
- `echoppe-db` et `dpc-db` partagent le port 5432 → ne pas lancer la pile framework pendant que
  `dpc` tourne ; préférer un conteneur jetable sur un port libre.

## Post-mortem — 0.4.0 (2026-07-17)

> **Un récit, pas une procédure.** Il vit ici tant qu'il est le seul et qu'il porte sur la release :
> son foyer naturel est le document qu'on ouvre avant de publier. Un deuxième récit — surtout s'il ne
> porte pas sur la release — ouvre `docs-internal/incidents.md`
> ([ADR-0068](../decisions/ADR-0068-une-nature-se-declare-un-dossier-se-merite.md) §5).

**Symptôme.** `echoppe-api:0.4.0` → `500` sur `/products/` (`select … option_value.metadata … where
option.type = 'color'`), `/countries/` → `200 []`. Toute boutique qui pull 0.4.0 obtient un backend
cassé.

**Cause racine.** Le chantier options typées a ajouté `option.type` (enum) et
`option_value.metadata` (jsonb) au schéma, appliqués en dev via `db push` **sans** `db generate`. Les
migrations committées s'arrêtaient à 0005 → l'image 0.4.0 crée un schéma sans ces colonnes. Drizzle
réconcilie *migrations ↔ journal*, jamais *schéma-du-code ↔ base* → « Schéma à jour » trompeur, cassé
au seul runtime. Secondairement, `country` (créée par migration mais peuplée uniquement par le seed
dev-only) restait vide en prod.

**Correctif (0.4.1).** Migration `0006_option_type_metadata_country_seed` : `CREATE TYPE
option_type`, `ADD COLUMN option.type`, `ADD COLUMN option_value.metadata`, plus un `INSERT`
idempotent de la France (référentiel prod minimal, `ON CONFLICT (code) DO NOTHING`). Validée base
vierge (0000→0006) et idempotence. `db generate` de contrôle : « No schema changes » → dérive
entièrement capturée. Le SDK n'était pas en cause : il dérive de l'OpenAPI, il était juste en avance
sur les migrations.

**Ce qu'il a produit.** Le faux vert venait de l'absence de test sur l'**artefact**. Les cinq tests
T1–T5 ci-dessus et la garde de contrat en sont nés ; T1 aurait attrapé l'incident directement.
