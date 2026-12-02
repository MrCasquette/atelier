// La surface HTTP du registre de cibles (ADR-0032) : ce que le sélecteur de lien de
// l'administration interroge. Elle a vécu côté Échoppe, née la première ; Prisme en a besoin à
// son tour, donc elle vient ici plutôt que d'être recopiée.
//
// Entrée séparée (`@repo/references/http`) : le barrel du paquet reste sans base ni HTTP, et
// l'importer ne tire pas Elysia.
//
// Le produit apporte, par `ReferenceDeps` : son registre (les cibles qu'il a inscrites), ses fautes,
// et son garde. La lecture demande le droit de LIRE le contenu : c'est l'écran des pages qui pose
// ces liens, et la projection rendue (`{ id, slug, name }`) est déjà publique pour toutes les
// cibles inscrites.

import { type ErrorResponseSchema, faultBody, withAuthErrors } from '@repo/http';
import { Elysia, t } from 'elysia';
import { listReferenceTargets, projectTarget, searchTarget } from './lookup';
import type { ReferenceRegistry } from './registry';

const DEFAULT_SEARCH_LIMIT = 20;

/** Ce qu'une requête présente pour être autorisée : deux sacs de chaînes, aucune forme Elysia. */
export type ReferenceCredentials = {
  readonly cookie: Record<string, { value?: unknown }>;
  readonly headers: Record<string, string | undefined>;
};

export type ReferenceDeps<F> = {
  readonly registry: ReferenceRegistry;
  readonly faults: { notFound(resource: 'reference_target'): F };
  readonly errorResponseSchema: ErrorResponseSchema<F>;
  /** Une fonction, jamais un plugin Elysia : voir `PageAdminDeps.authorize` dans `@repo/pages`. */
  readonly authorize: (credentials: ReferenceCredentials) => Promise<F | null>;
};

const targetSummarySchema = t.Object({
  name: t.String({ description: 'Nom stable de la cible, celui que porte un lien.' }),
  label: t.String({ description: "Libellé affiché dans l'administration." }),
  route: t.Nullable(t.String({ description: 'Route déclarée, `:slug` non substitué.' })),
});

const entitySchema = t.Object({
  id: t.String({ format: 'uuid' }),
  slug: t.String(),
  name: t.String(),
  // Rendue pour les cibles dont l'URL ne se dérive pas de la seule route déclarée (ADR-0046) : une
  // entité qui porte son URL, ou dont le lien est une ancre. Sans ce champ, Elysia l'élaguerait à
  // la réponse et le sélecteur ne saurait pas où mène ce qu'il propose.
  url: t.Optional(t.Nullable(t.String())),
});

const targetParams = t.Object({ name: t.String() });

export function referenceRoutes<F extends { code: string }>({
  registry,
  faults,
  errorResponseSchema,
  authorize,
}: ReferenceDeps<F>) {
  return (
    new Elysia({ name: 'reference-targets', prefix: '/content/reference-targets', detail: { tags: ['Content'] } })
      .model({ ErrorResponse: errorResponseSchema })
      .onBeforeHandle(async ({ cookie, headers, status }) => {
        const fault = await authorize({ cookie, headers });
        if (fault) return status(403, faultBody(fault));
      })

      // GET /content/reference-targets - Les cibles inscrites, dans l'ordre du sélecteur.
      .get('/', () => listReferenceTargets(registry), {
        response: withAuthErrors({ 200: t.Array(targetSummarySchema) }),
      })

      // GET /content/reference-targets/:name/options - Recherche par terme libre (sélecteur).
      .get(
        '/:name/options',
        async ({ params, query, status }) => {
          const result = await searchTarget(registry, params.name, query.search ?? '', query.limit ?? DEFAULT_SEARCH_LIMIT);

          return result.outcome === 'unknown-target'
            ? status(404, faultBody(faults.notFound('reference_target')))
            : result.entities;
        },
        {
          params: targetParams,
          query: t.Object({
            search: t.Optional(t.String()),
            limit: t.Optional(t.Numeric({ minimum: 1 })),
          }),
          response: withAuthErrors({ 200: t.Array(entitySchema), 404: 'ErrorResponse' }),
        },
      )

      // GET /content/reference-targets/:name/entities - Projection d'identifiants déjà stockés : sert
      // au libellé d'une référence sélectionnée, sans avoir à la retrouver par recherche.
      .get(
        '/:name/entities',
        async ({ params, query, status }) => {
          const ids = query.ids ? query.ids.split(',').filter(Boolean) : [];
          const result = await projectTarget(registry, params.name, ids);

          return result.outcome === 'unknown-target'
            ? status(404, faultBody(faults.notFound('reference_target')))
            : result.entities;
        },
        {
          params: targetParams,
          query: t.Object({
            ids: t.Optional(t.String({ description: 'UUID séparés par des virgules.' })),
          }),
          response: withAuthErrors({ 200: t.Array(entitySchema), 404: 'ErrorResponse' }),
        },
      )
  );
}
