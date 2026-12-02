import { faults } from '@echoppe/core';
import { referenceRoutes as sharedReferenceRoutes } from '@repo/references/http';
import { Elysia } from 'elysia';
import { errorResponseSchema } from '../../lib/fault-schema';
import { models } from '../../model';
import { checkPermission, getPrincipal } from '../auth/rbac';
import { references } from './targets';

// Point de MONTAGE : la surface du registre de cibles appartient à `@repo/references` (ADR-0032).
// Échoppe y apporte son registre — ses cibles de commerce comprises —, ses fautes et son garde.
//
// Garde `content:read` : c'est l'écran du page builder qui pose ces liens. La projection rendue est
// déjà publique au storefront pour toutes les cibles inscrites, donc aucun droit sur `product` ou
// `category` n'est contourné.
export const referenceRoutes = new Elysia().use(models).use(
  sharedReferenceRoutes({
    registry: references,
    faults,
    errorResponseSchema,
    authorize: async ({ cookie, headers }) => {
      const principal = await getPrincipal(cookie, headers.authorization);
      const result = checkPermission(principal, 'content', 'read');

      return result.allowed ? null : faults.permissionDenied('read', 'content');
    },
  }),
);
