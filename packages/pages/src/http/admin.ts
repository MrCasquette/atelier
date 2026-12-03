// Administration du page builder — la surface HTTP des pages, rendue à son paquet.
//
// Elle a vécu dans `apps/echoppe-api/src/modules/content/page/admin.ts`, non parce qu'elle parle de
// commerce — elle n'en dit pas un mot — mais parce qu'Échoppe est né en premier (ADR-0058). Deux
// produits recomposent les mêmes pages ; le contrat de lecture et d'écriture d'une page est donc du
// CMS, et le CMS est un paquet.
//
// Ce que le produit garde, et qui entre ici par la porte `PageAdminDeps` :
//
// - **ses fautes.** `Fault<R, K>` est paramétré par le socle (ADR-0050) et fermé par le produit sur
//   SON vocabulaire. Un paquet ne peut pas les construire : il ne connaît que les trois ressources
//   qu'il possède, jamais l'union du produit.
// - **son garde.** Traduire un refus de droit en 403 est du produit (`@repo/auth` le dit dans son
//   barrel), et les principaux diffèrent — Échoppe en a un de plus, le client.
//
// Le paquet garde le reste : les chemins, les verbes, les schémas, les codes de statut, et l'ordre
// dans lequel les gardes s'appliquent. C'est cela, le contrat.

import {
  type ErrorResponseSchema,
  faultBody,
  successSchema,
  withCrudErrors,
} from '@repo/http';
import type { ValidationIssue } from '@repo/shared';
import { Elysia, t } from 'elysia';
import {
  createPage,
  deletePage,
  findPage,
  listPages,
  type ImageLookup,
  type ReferenceLookup,
  replaceSections,
  updatePage,
} from '../page-service';


/** Les seules actions dont cette surface a besoin — pas l'échelle complète du RBAC. */
export type PageAdminAction = 'read' | 'create' | 'update' | 'delete';

/**
 * Les fautes que ces routes émettent, et rien de plus.
 *
 * Structurel, et non `typeof faults` : le paquet réclame les trois constructeurs qu'il appelle, pas
 * les trente du produit. Un produit qui n'a pas encore de commerce satisfait ce contrat.
 *
 * `F` est LA FAUTE du produit, pas le vocabulaire dont elle est faite. `Fault<R, K>` serait le
 * réflexe et il est faux : un produit COMPOSE son type de faute — le socle plus ce que son domaine
 * ajoute (ADR-0058) —, donc son union est plus large que celle du socle et ne s'y range pas. Le
 * paquet n'a de toute façon pas à savoir de quoi une faute est faite : il en réclame trois, et rend
 * ce qu'on lui a donné.
 */
export type PageAdminFaults<F> = {
  notFound(resource: 'page' | 'section'): F;
  alreadyExists(resource: 'page', field: string): F;
  inUse(resource: 'page', usedBy: 'page'): F;
  validationFailed(details: ValidationIssue[]): F;
};

/** Ce qu'une requête présente pour être autorisée. Aucune forme Elysia : deux sacs de chaînes. */
export type PageAdminCredentials = {
  readonly cookie: Record<string, { value?: unknown }>;
  readonly headers: Record<string, string | undefined>;
};

export type { ErrorResponseSchema };

export type PageAdminDeps<F> = {
  readonly faults: PageAdminFaults<F>;
  /**
   * Le produit décide si cette requête a le droit ; le paquet ne sait pas comment.
   *
   * Une FONCTION, jamais un plugin Elysia — et c'est la leçon du banc d'essai. Injecter un plugin
   * oblige à le typer `AnyElysia` (`Elysia<any, …>`), qui propage `any` dans `.use()` et efface
   * l'arbre de routes ; le typer par un paramètre générique diffère `G["~Metadata"]`, et les
   * handlers perdent leur contexte. Les deux ont été mesurés. Une fonction n'a aucun de ces deux
   * défauts : le paquet garde des types CONCRETS de bout en bout.
   *
   * Elle rend la faute qui refuse, ou `null` : c'est le produit qui nomme la ressource RBAC, que
   * le paquet ignore — `content` chez Échoppe, et rien ne dit que ce sera le même mot chez Prisme.
   */
  readonly authorize: (
    action: PageAdminAction,
    credentials: PageAdminCredentials,
  ) => Promise<F | null>;
  /**
   * Le schéma du corps d'erreur du produit, que le paquet enregistre sous `ErrorResponse`.
   *
   * Il ne peut pas venir d'ici : c'est l'union des fautes FERMÉE sur le vocabulaire du produit
   * (ADR-0050), donc `product` chez Échoppe et rien de tel chez Prisme. Et il ne peut pas rester
   * un schéma en ligne : un nom de modèle devient un `$ref` unique dans l'OpenAPI — sans lui,
   * l'union entière serait recopiée dans CHAQUE réponse d'erreur de chaque route.
   */
  readonly errorResponseSchema: ErrorResponseSchema<F>;
  /**
   * Ce qui dit qu'un identifiant désigne une image de la médiathèque, que le paquet ne connaît pas.
   * Absente, un champ image n'est contrôlé que dans sa forme (un identifiant bien formé).
   */
  readonly knownImages?: ImageLookup;
  /** Ce qui dit qu'un identifiant désigne une entité existante d'une cible. Même règle d'absence. */
  readonly knownReferences?: ReferenceLookup;
};

const uuidParam = t.Object({ id: t.String({ format: 'uuid' }) });
const pageStatus = t.Union([t.Literal('draft'), t.Literal('published')]);

// Corps d'écriture d'une section : `data` n'est pas typé au niveau du contrat — sa forme dépend du
// bloc, et la validation fine se fait à l'exécution contre le registre de définitions.
const sectionInputSchema = t.Object({
  name: t.Optional(t.String()),
  type: t.String({ description: 'Type de bloc (doit exister dans le registre).' }),
  data: t.Unknown({ description: 'Champs du bloc — validés contre la définition du registre.' }),
});

// Schémas de réponse admin (en ligne — hors surface storefront, qui a ses modèles nommés).
const adminSectionSchema = t.Object({
  id: t.String(),
  name: t.Nullable(t.String()),
  type: t.String(),
  data: t.Unknown(),
  sort: t.Number(),
});

const adminPageListItem = t.Object({
  id: t.String(),
  slug: t.String(),
  title: t.String(),
  status: pageStatus,
  dateCreated: t.Date(),
  dateUpdated: t.Date(),
});

const adminPageDetail = t.Object({
  id: t.String(),
  slug: t.String(),
  title: t.String(),
  seoTitle: t.Nullable(t.String()),
  seoDescription: t.Nullable(t.String()),
  status: pageStatus,
  dateCreated: t.Date(),
  dateUpdated: t.Date(),
  sections: t.Array(adminSectionSchema),
});

const pageCreateBody = t.Object({
  slug: t.String({ minLength: 1, maxLength: 150 }),
  title: t.String({ minLength: 1, maxLength: 200 }),
  seoTitle: t.Optional(t.Nullable(t.String({ maxLength: 200 }))),
  seoDescription: t.Optional(t.Nullable(t.String())),
  status: t.Optional(pageStatus),
});

const pagePatchBody = t.Object({
  slug: t.Optional(t.String({ minLength: 1, maxLength: 150 })),
  title: t.Optional(t.String({ minLength: 1, maxLength: 200 })),
  seoTitle: t.Optional(t.Nullable(t.String({ maxLength: 200 }))),
  seoDescription: t.Optional(t.Nullable(t.String())),
  status: t.Optional(pageStatus),
});

/**
 * Le page builder côté administration. Les sections sont remplacées d'un bloc via PUT (façon « save
 * de la dynamic zone ») : plus simple et atomique que du CRUD granulaire de sections.
 */
export function pageAdminRoutes<F extends { code: string }>({
  faults,
  authorize,
  errorResponseSchema,
  knownImages,
  knownReferences,
}: PageAdminDeps<F>) {

  return (
    new Elysia({
      // NOMMÉ, comme l'était le garde qu'il remplace : sans `name`, Elysia ré-exécute un plugin à
      // chaque montage au lieu de le dédupliquer.
      name: 'pages-admin',
      prefix: '/content',
      detail: { tags: ['Content'] },
    })
      .model({ ErrorResponse: errorResponseSchema })
      .macro({
        permission: (action: PageAdminAction) => ({
          async resolve({ cookie, headers, status }) {
            const denied = await authorize(action, { cookie, headers });
            if (denied) return status(403, faultBody(denied));
          },
        }),
      })

      .get('/pages', () => listPages(), {
        permission: 'read',
        response: { 200: t.Array(adminPageListItem) },
      })

      .get(
        '/pages/:id',
        async ({ params, status }) => {
          const found = await findPage(params.id);
          if (!found) return status(404, faultBody(faults.notFound('page')));

          return found;
        },
        { permission: 'read', params: uuidParam, response: withCrudErrors({ 200: adminPageDetail }) },
      )

      .post(
        '/pages',
        async ({ body, status }) => {
          const result = await createPage(body);

          if (result.outcome === 'slug-taken') {
            return status(409, faultBody(faults.alreadyExists('page', 'slug')));
          }
          return result.page;
        },
        {
          permission: 'create',
          body: pageCreateBody,
          response: withCrudErrors({ 200: adminPageDetail, 409: 'ErrorResponse' }),
        },
      )

      .patch(
        '/pages/:id',
        async ({ params, body, status }) => {
          const updated = await updatePage(params.id, body);
          if (!updated) return status(404, faultBody(faults.notFound('page')));

          return updated;
        },
        {
          permission: 'update',
          params: uuidParam,
          body: pagePatchBody,
          response: withCrudErrors({ 200: adminPageDetail }),
        },
      )

      // PUT /content/pages/:id/sections - Remplace toutes les sections (ordre = index du tableau).
      .put(
        '/pages/:id/sections',
        async ({ params, body, status }) => {
          const result = await replaceSections(params.id, body, { knownImages, knownReferences });

          switch (result.outcome) {
            case 'page-not-found':
              return status(404, faultBody(faults.notFound('page')));
            case 'unknown-type':
              // Le type de bloc n'existe pas : la donnée n'a pas été examinée, faute de définition
              // à quoi la comparer. Ce n'est pas une validation qui échoue, c'est une section
              // introuvable.
              return status(422, faultBody(faults.notFound('section')));
            case 'invalid':
              return status(422, faultBody(faults.validationFailed(result.issues)));
            case 'replaced':
              return result.sections;
          }
        },
        {
          permission: 'update',
          params: uuidParam,
          body: t.Array(sectionInputSchema),
          response: withCrudErrors({ 200: t.Array(adminSectionSchema) }),
        },
      )

      .delete(
        '/pages/:id',
        async ({ params, status }) => {
          const result = await deletePage(params.id);

          switch (result.outcome) {
            case 'not-found':
              return status(404, faultBody(faults.notFound('page')));
            case 'in-use':
              // Refus simple : retirer le lien d'abord. Remplacer la page partout où elle sert est
              // un autre outil, à venir.
              return status(409, faultBody(faults.inUse('page', 'page')));
            case 'deleted':
              return { success: true };
          }
        },
        {
          permission: 'delete',
          params: uuidParam,
          response: withCrudErrors({ 200: successSchema, 409: 'ErrorResponse' }),
        },
      )
  );
}
