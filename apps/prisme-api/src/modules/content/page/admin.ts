import { faults } from '@prisme/core';
import { imageIdsAmong } from '@repo/assets/service';
import { pageAdminRoutes as sharedPageAdminRoutes } from '@repo/pages/http';
import { existingIds } from '@repo/references';
import { Elysia } from 'elysia';
import { errorResponseSchema } from '../../../lib/fault-schema';
import { models } from '../../../model';
import { checkPermission, getPrincipal } from '../../auth/rbac';
import { references } from '../../reference/targets';

// Point de MONTAGE, plus une description : le contrat des pages appartient à `@repo/pages`
// (ADR-0058). Prisme n'y apporte que ce qui est sien — son vocabulaire de fautes et sa lecture des
// droits. C'est le même montage qu'Échoppe, à la ressource RBAC près : `content` couvre ici les
// pages ET les menus, délibérément (ADR-0038).
export const pageAdminRoutes = new Elysia().use(models).use(
  sharedPageAdminRoutes({
    faults,
    errorResponseSchema,
    knownImages: imageIdsAmong,
    knownReferences: (to, ids) => existingIds(references, to, ids),
    authorize: async (action, { cookie, headers }) => {
      const principal = await getPrincipal(cookie, headers.authorization);
      const result = checkPermission(principal, 'content', action);

      return result.allowed ? null : faults.permissionDenied(action, 'content');
    },
  }),
);
