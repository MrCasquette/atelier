# syntax=docker/dockerfile:1
# Échoppe - Monorepo Dockerfile (Optimized)
# Build target: api — UNE image runtime, qui sert aussi le dashboard sous /-/admin (ADR-0052).
#
# Usage:
#   docker build --target api -t echoppe/api .
#
# Le dashboard n'a plus d'image ni d'URL d'API à connaître : il est servi par l'API et déduit sa
# base de sa propre origine. Rien à passer au build.
#
# L'API applique les migrations SQL versionnées au démarrage (RUN_MIGRATIONS=1,
# dossier /app/drizzle) : plus de conteneur d'init séparé.
#
# NB : apps/echoppe-store (exemple Astro) n'est pas distribué en image Docker. C'est un
# template de référence exécuté localement (bun dev/build) ou servi de base au
# scaffolding create-echoppe ; les vraies boutiques vivent dans leur propre repo.

# ==============================================================================
# Base stage
# ==============================================================================
# Base épinglée sur le digest de l'INDEX OCI, pas d'une image de plateforme : l'index porte
# amd64 et arm64, et le multi-arch survit à l'épinglage. Sur le tag flottant `oven/bun:1`, toute
# republication amont change la couche de base, et un selfhoster retire l'image entière au lieu
# des ~6 Mo de la couche applicative. Le relever est un geste manuel : rien ne le fait ici.
#   docker buildx imagetools inspect oven/bun:1   → le nouveau digest
FROM oven/bun:1@sha256:3aa040e5445efa09d75bb428a64ba50db13e2b3ac9b6b0c7f145615f62b2ee18 AS base
WORKDIR /app

# ==============================================================================
# Dependencies stage (all deps for build)
# ==============================================================================
FROM base AS deps
# `--parents` PRÉSERVE l'arborescence de la source : `packages/db/package.json` atterrit dans
# `./packages/db/`, pas à plat. Sans lui, `COPY packages/*/package.json ./packages/` écrase les
# manifestes l'un sur l'autre et il n'en reste qu'un — c'est ce qui obligeait à écrire une ligne
# par workspace, et ce qui a fait échouer une release des semaines après l'oubli de `@repo/fields`.
#
# Les motifs ci-dessous sont ceux que `package.json` déclare en `workspaces`, et rien d'autre :
# `bun install --frozen-lockfile` refuse un lockfile dont un workspace manque, y compris ceux dont
# rien n'entre dans l'image. Un paquet neuf est donc couvert sans qu'on touche à ce fichier ; un
# MOTIF neuf ne l'est pas, et c'est `image-manifests` qui le dit.
COPY --parents package.json bun.lock packages/*/package.json apps/*/package.json docs/package.json ./
RUN bun install --frozen-lockfile

# ==============================================================================
# Source stage (shared)
# ==============================================================================
FROM base AS source
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages/echoppe-core/node_modules ./packages/echoppe-core/node_modules
COPY --from=deps /app/packages/shared/node_modules ./packages/shared/node_modules
COPY --from=deps /app/packages/http/node_modules ./packages/http/node_modules
COPY --from=deps /app/packages/assets/node_modules ./packages/assets/node_modules
COPY --from=deps /app/packages/auth/node_modules ./packages/auth/node_modules
COPY --from=deps /app/packages/db/node_modules ./packages/db/node_modules
COPY --from=deps /app/packages/adapters/node_modules ./packages/adapters/node_modules
COPY --from=deps /app/packages/identity/node_modules ./packages/identity/node_modules
COPY --from=deps /app/packages/entities/node_modules ./packages/entities/node_modules
COPY --from=deps /app/packages/fields/node_modules ./packages/fields/node_modules
COPY --from=deps /app/packages/pages/node_modules ./packages/pages/node_modules
COPY --from=deps /app/packages/pages-registry/node_modules ./packages/pages-registry/node_modules
COPY --from=deps /app/packages/menus/node_modules ./packages/menus/node_modules
COPY --from=deps /app/packages/references/node_modules ./packages/references/node_modules
COPY --from=deps /app/packages/communication/node_modules ./packages/communication/node_modules
COPY --from=deps /app/packages/prose/node_modules ./packages/prose/node_modules
COPY --from=deps /app/apps/echoppe-api/node_modules ./apps/echoppe-api/node_modules
COPY --from=deps /app/apps/echoppe-admin/node_modules ./apps/echoppe-admin/node_modules
COPY --from=deps /app/apps/echoppe-store/node_modules ./apps/echoppe-store/node_modules
COPY --from=deps /app/docs/node_modules ./docs/node_modules
COPY . .

# ==============================================================================
# Dashboard (site statique, servi par l'API)
# ==============================================================================
# `--platform=$BUILDPLATFORM` : le `dist` de Vite est arch-indépendant, et le construire sous
# émulation QEMU arm64 coûtait ~4 min (~70× le natif) — c'est ce qui obligeait à publier le
# dashboard en amd64 seul. Épinglé sur la plateforme de BUILD, il se construit une fois
# nativement, et le même `dist` part dans les deux architectures.
FROM --platform=$BUILDPLATFORM source AS dashboard-builder
# Le dashboard consomme `@axiome-apps/atelier-prose` par son `dist`, comme un front extérieur le
# ferait — la surface d'édition d'un `richText` s'en sert pour l'aperçu et les constats. Son build
# précède donc celui de l'admin, sinon `vue-tsc` ne trouve pas ses types.
#
# NOMMÉ, et non `--filter './packages/*'` comme la CI et `release.sh` : l'image ne transporte que
# les `node_modules` des workspaces dont elle a besoin — c'est ce que garde `image-manifests`.
# Élargir le build élargirait ce qu'il faut embarquer, à l'exact opposé de ce qu'on veut d'une
# image. L'essai a d'ailleurs échoué ainsi : `content` et `echoppe-client` s'y construisent sans
# leurs `@types`. Ce qui se construit ici est donc ce que le dashboard consomme, et rien de plus —
# et si cette liste s'allonge un jour, `image-manifests` le dira avant la CI.
RUN bun run --cwd packages/prose build \
 && bun run --cwd apps/echoppe-admin build

# ==============================================================================
# API (compiled binary - no node_modules needed)
# ==============================================================================
FROM source AS api-builder
# PAS de --minify : Elysia analyse le SOURCE des handlers/macros (Sucrose) pour n'injecter
# dans le contexte que les propriétés réellement utilisées (headers, cookie…). La minification
# renomme les paramètres déstructurés → l'analyse échoue → `headers` non injecté (undefined) →
# 500 sur toute route protégée par RBAC. Bug invisible en dev (TS interprété), fatal en binaire.
RUN bun build src/index.ts \
    --compile \
    --sourcemap=none \
    --outfile api \
    --target bun \
    --cwd apps/echoppe-api

FROM oven/bun:1@sha256:3aa040e5445efa09d75bb428a64ba50db13e2b3ac9b6b0c7f145615f62b2ee18 AS api
WORKDIR /app
ENV NODE_ENV=production
# Racine des données, hors du répertoire applicatif : `/app` porte ce que l'image fabrique, `/data`
# ce que l'application produit (ADR-0056). Une nature de données ajoutée plus tard devient un
# sous-dossier, sans volume à déclarer chez l'exploitant.
ENV UPLOAD_DIR=/data/uploads
# Migrations SQL versionnées appliquées au boot par l'API elle-même.
ENV RUN_MIGRATIONS=1
ENV MIGRATIONS_DIR=/app/drizzle
# Dashboard servi sous /-/admin. Absent du dossier = plugin inerte (cf. src/dashboard.ts).
ENV DASHBOARD_DIR=/app/dashboard

# `groupadd`/`useradd`, pas `addgroup`/`adduser` : ces dernières sont les commandes BusyBox
# d'Alpine, absentes de l'image Debian (ADR-0003, palier glibc).
RUN groupadd -g 1001 echoppe && \
    useradd -r -u 1001 -g echoppe echoppe

COPY --from=api-builder --chown=echoppe:echoppe /app/apps/echoppe-api/api ./api
COPY --from=dashboard-builder --chown=echoppe:echoppe /app/apps/echoppe-admin/dist ./dashboard
COPY --chown=echoppe:echoppe packages/echoppe-core/drizzle ./drizzle

RUN mkdir -p /data/uploads && chown -R echoppe:echoppe /data

USER echoppe
EXPOSE 8100

# La sonde s'écrit avec `bun`, que la base porte par construction : la base Debian n'a ni `wget` ni
# `curl`, et une commande absente rend le conteneur `unhealthy` alors que l'API répond.
# `--start-interval` : pendant le démarrage (migrations comprises) la santé se lit toutes les 2 s, et
# un échec n'y compte pas — `docker compose up --wait` rend la main dès que l'API écoute.
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --start-interval=2s --retries=3 \
  CMD ["bun", "-e", "fetch('http://127.0.0.1:8100/-/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]

CMD ["./api"]

