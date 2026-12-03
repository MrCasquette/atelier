import { faults } from '@echoppe/core';
import { pageAdminRoutes as sharedPageAdminRoutes } from '@repo/pages/http';
import { existingIds } from '@repo/references';
import { Elysia } from 'elysia';
import { errorResponseSchema } from '../../../lib/fault-schema';
import { models } from '../../../model';
import { checkPermission, getPrincipal } from '../../auth/rbac';
import { references } from '../../reference/targets';

// Point de MONTAGE, plus une description : le contrat des pages appartient à `@repo/pages`
// (ADR-0058), Échoppe n'y apporte que ce qui est sien — son vocabulaire de fautes et sa lecture
// des droits. Prisme montera les mêmes routes avec les siens.
//
// `content` est la ressource RBAC d'Échoppe pour TOUT le contenu (ADR-0038) : le paquet ne la
// connaît pas et n'annonce qu'une action.
export const pageAdminRoutes = new Elysia().use(models).use(
  sharedPageAdminRoutes({
    faults,
    errorResponseSchema,
    knownReferences: (to, ids) => existingIds(references, to, ids),
    authorize: async (action, { cookie, headers }) => {
      const principal = await getPrincipal(cookie, headers.authorization);
      const result = checkPermission(principal, 'content', action);

      return result.allowed ? null : faults.permissionDenied(action, 'content');
    },
  }),
);
