// La surface HTTP de la médiathèque — fichiers, arborescence, livraison publique — rendue à son
// paquet.
//
// Même histoire que les pages et l'identité : elle a vécu côté Échoppe parce qu'Échoppe est né en
// premier (ADR-0058), et elle ne dit rien de commerce. Le produit n'apporte que ce qui est sien, par
// la porte `MediaDeps` :
//
// - **ses fautes**, fermées sur son vocabulaire (ADR-0050) ;
// - **son garde** : qui a le droit de quoi, et qui agit — le paquet ignore comment ;
// - **son journal**, dont le vocabulaire est celui du produit.
//
// Le paquet garde les chemins, les verbes, les schémas, et la règle qui compte : un téléversement est
// examiné avant d'être écrit, et un fichier refusé est une faute de validation localisée.

import {
  buildListResponse,
  clientAddress,
  type ErrorResponseSchema,
  faultBody,
  getPaginationParams,
  listResponse,
  MAX_LIMIT,
  DEFAULT_LIMIT,
  successSchema,
  withAuthErrors,
  withCrudErrors,
} from '@repo/http';
import type { ValidationIssue } from '@repo/shared';
import { Elysia, t } from 'elysia';
import {
  createFolder,
  deleteFolder,
  listFolders,
  type MediaStore,
  updateFolder,
} from './service';

/** Les actions dont cette surface a besoin — pas l'échelle complète du RBAC. */
export type MediaAction = 'read' | 'create' | 'update' | 'delete';

/** Les fautes que ces routes émettent, et rien de plus. Structurel : voir `PageAdminFaults`. */
export type MediaFaults<F> = {
  notFound(resource: 'media' | 'folder' | 'file'): F;
  inUse(resource: 'media', usedBy: 'page'): F;
  validationFailed(details: ValidationIssue[]): F;
};

/** Ce qu'une requête présente pour être autorisée : deux sacs de chaînes, aucune forme Elysia. */
export type MediaCredentials = {
  readonly cookie: Record<string, { value?: unknown }>;
  readonly headers: Record<string, string | undefined>;
};

/** Le verdict du produit : qui agit (pour le journal), ou la faute qui refuse. */
export type MediaAuthorization<F> =
  | { readonly allowed: true; readonly userId: string | undefined }
  | { readonly allowed: false; readonly fault: F };

/** Une entrée de journal que cette surface produit — le produit la ferme sur son vocabulaire. */
export type MediaAuditEvent = {
  readonly userId: string | undefined;
  readonly action: 'media.upload' | 'media.delete' | 'folder.create' | 'folder.delete';
  readonly entityType: 'media' | 'folder';
  readonly entityId: string;
  readonly data: Record<string, unknown>;
  readonly ipAddress: string | undefined;
};

export type MediaDeps<F> = {
  readonly faults: MediaFaults<F>;
  readonly errorResponseSchema: ErrorResponseSchema<F>;
  /** Une fonction, jamais un plugin Elysia : voir `PageAdminDeps.authorize`. */
  readonly authorize: (action: MediaAction, credentials: MediaCredentials) => Promise<MediaAuthorization<F>>;
  readonly audit: (event: MediaAuditEvent) => void;
  /** La médiathèque du produit : son dossier, sa limite de taille. */
  readonly store: MediaStore;
  /**
   * Rend, parmi les médias donnés, ceux qu'une page emploie — ceux-là ne se suppriment pas. Fournie
   * par le produit : le paquet ne connaît pas les pages.
   */
  readonly usedByPages: (ids: readonly string[]) => Promise<ReadonlySet<string>>;
};

// ── Schémas ───────────────────────────────────────────────────────────────────────────────────

const mediaSchema = t.Object({
  id: t.String(),
  folder: t.Nullable(t.String()),
  filenameDisk: t.String(),
  filenameOriginal: t.String(),
  title: t.Nullable(t.String()),
  description: t.Nullable(t.String()),
  alt: t.Nullable(t.String()),
  mimeType: t.String(),
  size: t.Number(),
  width: t.Nullable(t.Number()),
  height: t.Nullable(t.Number()),
  dateCreated: t.Date(),
});

const folderSchema = t.Object({
  id: t.String(),
  parent: t.Nullable(t.String()),
  name: t.String(),
  sortOrder: t.Number(),
});

const uuidParam = t.Object({ id: t.String({ format: 'uuid' }) });

const folderBody = t.Object({
  name: t.String({ minLength: 1, maxLength: 100 }),
  parent: t.Optional(t.Union([t.String({ format: 'uuid' }), t.Null()])),
});

const mediaUpdate = t.Object({
  title: t.Optional(t.String({ maxLength: 255 })),
  description: t.Optional(t.String()),
  alt: t.Optional(t.String({ maxLength: 255 })),
  folder: t.Optional(t.Union([t.String({ format: 'uuid' }), t.Null()])),
});

const mediaQuery = t.Object({
  folder: t.Optional(t.String({ format: 'uuid' })),
  search: t.Optional(t.String()),
  sort: t.Optional(t.String()),
  order: t.Optional(t.String()),
  all: t.Optional(t.String()),
  type: t.Optional(t.Union([t.Literal('images'), t.Literal('pdf'), t.Literal('documents'), t.Literal('all')])),
  page: t.Optional(t.Numeric({ minimum: 1, default: 1 })),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: MAX_LIMIT, default: DEFAULT_LIMIT })),
});

const uploadBody = t.Object({
  file: t.Union([t.File(), t.Array(t.File())]),
  folder: t.Optional(t.String({ format: 'uuid' })),
  folderName: t.Optional(t.String({ maxLength: 100 })),
});

const batchMoveBody = t.Object({
  ids: t.Array(t.String({ format: 'uuid' })),
  folder: t.Union([t.String({ format: 'uuid' }), t.Null()]),
});

const batchDeleteBody = t.Object({ ids: t.Array(t.String({ format: 'uuid' })) });

const batchMoveResult = t.Object({ moved: t.Array(t.String()), count: t.Number() });
const batchDeleteResult = t.Object({
  deleted: t.Array(t.String()),
  count: t.Number(),
  /** Les médias qu'une page emploie : gardés, le reste du lot est supprimé quand même. */
  inUse: t.Array(t.String()),
});

/**
 * La médiathèque côté administration : l'arborescence et les fichiers, sous `/media`. Surface
 * entièrement protégée ; la livraison publique d'un fichier est `assetRoutes`.
 *
 * `/media/folders` est posé AVANT `/media/:id`, sans quoi « folders » serait lu comme un identifiant.
 */
export function mediaRoutes<F extends { code: string }>({
  faults,
  errorResponseSchema,
  authorize,
  audit,
  store,
  usedByPages,
}: MediaDeps<F>) {
  return (
    new Elysia({ name: 'media-admin', prefix: '/media', detail: { tags: ['Media'] } })
      .model({ ErrorResponse: errorResponseSchema })
      .macro({
        permission: (action: MediaAction) => ({
          async resolve({ cookie, headers, status }) {
            const verdict = await authorize(action, { cookie, headers });
            if (!verdict.allowed) return status(403, faultBody(verdict.fault));
            return { actorId: verdict.userId };
          },
        }),
      })

      // ── Arborescence ────────────────────────────────────────────────────────────────────────

      // GET /media/folders — liste plate des dossiers, pour reconstruire l'arbre côté client
      .get('/folders', () => listFolders(), {
        permission: 'read',
        response: withAuthErrors({ 200: t.Array(folderSchema) }),
      })

      .post(
        '/folders',
        async ({ body, actorId, request, server }) => {
          const created = await createFolder(body);
          audit({
            userId: actorId,
            action: 'folder.create',
            entityType: 'folder',
            entityId: created.id,
            data: { name: created.name },
            ipAddress: clientAddress(request, server),
          });
          return created;
        },
        { permission: 'create', body: folderBody, response: withAuthErrors({ 200: folderSchema }) },
      )

      .put(
        '/folders/:id',
        async ({ params, body, status }) => {
          const updated = await updateFolder(params.id, body);
          if (!updated) return status(404, faultBody(faults.notFound('folder')));
          return updated;
        },
        {
          permission: 'update',
          params: uuidParam,
          body: folderBody,
          response: withCrudErrors({ 200: folderSchema }),
        },
      )

      // DELETE /media/folders/:id — les enfants (dossiers et médias) remontent au parent.
      .delete(
        '/folders/:id',
        async ({ params, status, actorId, request, server }) => {
          const deleted = await deleteFolder(params.id);
          if (!deleted) return status(404, faultBody(faults.notFound('folder')));

          audit({
            userId: actorId,
            action: 'folder.delete',
            entityType: 'folder',
            entityId: params.id,
            data: { name: deleted.name },
            ipAddress: clientAddress(request, server),
          });
          return { success: true as const };
        },
        { permission: 'delete', params: uuidParam, response: withCrudErrors({ 200: successSchema }) },
      )

      // ── Fichiers ────────────────────────────────────────────────────────────────────────────

      // GET /media — liste avec recherche, filtre, tri et pagination
      .get(
        '/',
        async ({ query }) => {
          const { page, limit, offset } = getPaginationParams(query);
          const { items, total } = await store.list(query, limit, offset);
          return buildListResponse(items, total, page, limit);
        },
        { permission: 'read', query: mediaQuery, response: withAuthErrors({ 200: listResponse(mediaSchema) }) },
      )

      .get(
        '/:id',
        async ({ params, status }) => {
          const item = await store.find(params.id);
          if (!item) return status(404, faultBody(faults.notFound('media')));
          return item;
        },
        { permission: 'read', params: uuidParam, response: withCrudErrors({ 200: mediaSchema }) },
      )

      // POST /media/upload — un ou plusieurs fichiers, examinés avant d'être écrits
      .post(
        '/upload',
        async ({ body, actorId, request, server, status }) => {
          const files = Array.isArray(body.file) ? body.file : [body.file];
          const result = await store.upload(files, { folder: body.folder, folderName: body.folderName });

          if (result.outcome === 'rejected') {
            // Un pointeur par fichier refusé : l'écran sait lequel, et pourquoi, sans lire une phrase.
            const issues = result.rejections.map(({ index, reason }) => ({
              path: Array.isArray(body.file) ? `/file/${index}` : '/file',
              reason,
            }));
            return status(422, faultBody(faults.validationFailed(issues)));
          }

          for (const item of result.items) {
            audit({
              userId: actorId,
              action: 'media.upload',
              entityType: 'media',
              entityId: item.id,
              data: { filename: item.filenameOriginal, mimeType: item.mimeType },
              ipAddress: clientAddress(request, server),
            });
          }

          // Un seul fichier téléversé → un objet ; plusieurs → un tableau. Le contrat le dit déjà.
          return result.items.length === 1 && result.items[0] ? result.items[0] : result.items;
        },
        {
          permission: 'create',
          body: uploadBody,
          response: withAuthErrors({ 200: t.Union([mediaSchema, t.Array(mediaSchema)]) }),
        },
      )

      // PUT /media/batch/move — déclaré avant `/:id` pour la même raison que `/folders`.
      .put(
        '/batch/move',
        async ({ body }) => {
          const moved = await store.moveBatch(body.ids, body.folder);
          return { moved, count: moved.length };
        },
        { permission: 'update', body: batchMoveBody, response: withAuthErrors({ 200: batchMoveResult }) },
      )

      .put(
        '/:id',
        async ({ params, body, status }) => {
          const updated = await store.updateMetadata(params.id, body);
          if (!updated) return status(404, faultBody(faults.notFound('media')));
          return updated;
        },
        {
          permission: 'update',
          params: uuidParam,
          body: mediaUpdate,
          response: withCrudErrors({ 200: mediaSchema }),
        },
      )

      .delete(
        '/batch',
        async ({ body }) => {
          const used = await usedByPages(body.ids);
          const deleted = await store.removeBatch(body.ids.filter((id) => !used.has(id)));
          return { deleted, count: deleted.length, inUse: [...used] };
        },
        { permission: 'delete', body: batchDeleteBody, response: withAuthErrors({ 200: batchDeleteResult }) },
      )

      .delete(
        '/:id',
        async ({ params, status, actorId, request, server }) => {
          // Refus simple : retirer le média de la page d'abord. Le remplacer partout où il sert est
          // un autre outil, à venir.
          if ((await usedByPages([params.id])).size > 0) {
            return status(409, faultBody(faults.inUse('media', 'page')));
          }
          const deleted = await store.remove(params.id);
          if (!deleted) return status(404, faultBody(faults.notFound('media')));

          audit({
            userId: actorId,
            action: 'media.delete',
            entityType: 'media',
            entityId: params.id,
            data: { filename: deleted.filenameOriginal },
            ipAddress: clientAddress(request, server),
          });
          return { success: true as const };
        },
        {
          permission: 'delete',
          params: uuidParam,
          response: withCrudErrors({ 200: successSchema, 409: 'ErrorResponse' }),
        },
      )
  );
}

/**
 * La livraison PUBLIQUE d'un fichier : `/assets/:id`, l'adresse que portent les pages. Aucun droit
 * demandé — c'est ce qui en fait une surface publique.
 *
 * Le fichier est servi avec le type que son CONTENU a établi au téléversement. Derrière ce refus à
 * l'entrée, le plugin de sécurité du produit (`securityHeaders`) pose sur toute réponse un
 * `default-src 'none'` et `nosniff` : un fichier qui passerait quand même ne pourrait rien exécuter.
 */
export function assetRoutes<F extends { code: string }>({
  faults,
  errorResponseSchema,
  store,
}: Pick<MediaDeps<F>, 'faults' | 'errorResponseSchema' | 'store'>) {
  return new Elysia({ name: 'media-assets', prefix: '/assets', detail: { tags: ['Assets'] } })
    .model({ ErrorResponse: errorResponseSchema })
    .get(
      '/:id',
      async ({ params, status, set }) => {
        const asset = await store.readAsset(params.id);

        switch (asset.outcome) {
          case 'media-not-found':
            return status(404, faultBody(faults.notFound('media')));
          case 'file-missing':
            return status(404, faultBody(faults.notFound('file')));
          case 'found':
            set.headers['content-type'] = asset.mimeType;
            set.headers['cache-control'] = 'public, max-age=31536000';
            return asset.file;
        }
      },
      { params: uuidParam, response: { 404: 'ErrorResponse' } },
    );
}
