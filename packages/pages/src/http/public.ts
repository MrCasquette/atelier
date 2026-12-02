// Lecture publique des pages — ce qu'un visiteur voit, rendu à son paquet.
//
// Même histoire que l'administration (`./admin.ts`) : elle a vécu côté Échoppe parce qu'Échoppe est
// né en premier (ADR-0058), alors qu'elle ne dit rien de commerce. Les deux produits recomposent la
// même surface ; le produit n'apporte que ce qui est sien, par la porte `PagePublicDeps`.
//
// - **sa faute** « page introuvable », fermée sur son vocabulaire (ADR-0050) ;
// - **le schéma de son corps d'erreur** ;
// - **la résolution des sections** — ce que le produit substitue, ou non, avant de rendre. Le
//   paquet ne sait pas d'où viennent les valeurs d'une mention légale : c'est le produit qui relie
//   les pages à l'identité (ADR-0035).
//
// Le paquet garde les chemins, les schémas, les statuts et la règle qui compte : seules les pages
// `published` sont visibles, un brouillon est un 404 pour qui n'est pas connecté.

import { faultBody, withNotFound, withReadErrors } from '@repo/http';
import { Elysia, t } from 'elysia';
import { findPublishedPageBySlug, listPublishedPages } from '../page-service';
import type { ErrorResponseSchema } from './admin';

const uuidStr = (description: string) => t.String({ format: 'uuid', description });

// Section résolue : forme générique `{ id, type, data }`. `data` non typé ici (le typage fin par
// bloc vient du type-gen des définitions, côté front du dev).
const sectionSchema = t.Object({
  id: uuidStr('UUID de la section.'),
  type: t.String({ description: 'Type de bloc (défini dans le registre).' }),
  data: t.Unknown({ description: 'Champs du bloc — forme selon `type`.' }),
});

const pageStatus = t.Union([t.Literal('draft'), t.Literal('published')], {
  description: 'Statut de publication.',
});

// Page complète : métadonnées + sections ordonnées et résolues.
export const pageSchema = t.Object({
  id: uuidStr('UUID de la page.'),
  slug: t.String({ description: 'Identifiant lisible pour l’URL.' }),
  title: t.String({ description: 'Titre de la page.' }),
  seoTitle: t.Nullable(t.String({ description: 'Titre SEO, ou null.' })),
  seoDescription: t.Nullable(t.String({ description: 'Meta description SEO, ou null.' })),
  status: pageStatus,
  sections: t.Array(sectionSchema, { description: 'Sections de la page, ordonnées.' }),
});

// Aperçu de page (liste : navigation, plan de site).
const pageSummarySchema = t.Object({
  id: uuidStr('UUID de la page.'),
  slug: t.String({ description: 'Identifiant lisible pour l’URL.' }),
  title: t.String({ description: 'Titre de la page.' }),
});

/** Modèles nommés du contrat de lecture : le produit les enregistre, ou la fabrique le fait pour lui. */
export const pageModels = {
  Section: sectionSchema,
  Page: pageSchema,
  PageList: t.Array(pageSummarySchema),
};

/** La seule faute que cette surface émet. Structurel, pour la même raison que `PageAdminFaults`. */
export type PagePublicFaults<F> = {
  notFound(resource: 'page'): F;
};

/** Une section telle que la lit le visiteur, avant et après résolution. */
export type PublicSection = { id: string; type: string; data: unknown };

export type PagePublicDeps<F> = {
  readonly faults: PagePublicFaults<F>;
  readonly errorResponseSchema: ErrorResponseSchema<F>;
  /**
   * Ce que le produit fait des sections avant de les rendre : substituer les variables d'une mention
   * légale, ou les rendre telles quelles. Une fonction, pour la même raison que `authorize` : le
   * paquet garde des types concrets de bout en bout.
   */
  readonly resolveSections: (sections: PublicSection[]) => Promise<PublicSection[]>;
};

/**
 * La lecture publique des pages : l'aperçu, et une page publiée par son adresse. Les routes ne
 * demandent aucun droit — c'est ce qui fait d'elles une surface publique.
 */
export function pagePublicRoutes<F extends { code: string }>({
  faults,
  errorResponseSchema,
  resolveSections,
}: PagePublicDeps<F>) {
  return (
    new Elysia({ name: 'pages-public', prefix: '/pages', detail: { tags: ['Pages'] } })
      .model({ ErrorResponse: errorResponseSchema, ...pageModels })

      // GET /pages — aperçu des pages publiées (navigation, plan de site).
      .get('/', () => listPublishedPages(), { response: withReadErrors({ 200: 'PageList' }) })

      // GET /pages/by-slug/:slug — page publiée avec ses sections ordonnées.
      .get(
        '/by-slug/:slug',
        async ({ params, status }) => {
          const found = await findPublishedPageBySlug(params.slug);
          if (!found) return status(404, faultBody(faults.notFound('page')));

          return { ...found, sections: await resolveSections(found.sections) };
        },
        {
          params: t.Object({ slug: t.String() }),
          response: withNotFound({ 200: 'Page' }),
        },
      )
  );
}
