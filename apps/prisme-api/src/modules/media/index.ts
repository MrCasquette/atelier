import { faults } from '@prisme/core';
import { assetRoutes, mediaRoutes } from '@repo/assets/http';
import { createMediaStore } from '@repo/assets/service';
import { imagesInUse } from '@repo/pages';
import { join } from 'node:path';
import { Elysia } from 'elysia';
import { errorResponseSchema } from '../../lib/fault-schema';
import { models } from '../../model';
import { logAudit } from '../audit/service';
import { checkPermission, getPrincipal } from '../auth/rbac';

// Point de MONTAGE, comme les pages : le contrat de la médiathèque appartient à `@repo/assets`
// (ADR-0058). Prisme y apporte ses fautes, son garde et son journal.
//
// Les fichiers vivent dans `UPLOAD_DIR` — le défaut d'une image est `/data/uploads` (ADR-0056). Hors
// conteneur, le défaut est `apps/prisme-api/uploads`, calculé relativement à ce fichier : une racine
// absolue n'aurait aucun sens sur un poste de développement.
const store = createMediaStore({
  dir: process.env.UPLOAD_DIR || join(import.meta.dir, '../../../uploads'),
});

const deps = {
  faults,
  errorResponseSchema,
  store,
  authorize: async (
    action: 'read' | 'create' | 'update' | 'delete',
    { cookie, headers }: { cookie: Record<string, { value?: unknown }>; headers: Record<string, string | undefined> },
  ) => {
    const principal = await getPrincipal(cookie, headers.authorization);
    const result = checkPermission(principal, 'media', action);

    return result.allowed
      ? { allowed: true as const, userId: result.currentUser?.id }
      : { allowed: false as const, fault: faults.permissionDenied(action, 'media') };
  },
  audit: (event: Parameters<typeof logAudit>[0]) => void logAudit(event),
  // Les champs image des blocs. Le logo du site n'y est pas : sa clé étrangère le vide à la
  // suppression, tant que son rôle n'est pas tranché.
  usedByPages: imagesInUse,
};

export const mediaModuleRoutes = new Elysia()
  .use(models)
  .use(mediaRoutes(deps))
  .use(assetRoutes(deps));
