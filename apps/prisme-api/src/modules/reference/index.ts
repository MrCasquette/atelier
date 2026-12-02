import { faults } from '@prisme/core';
import { referenceRoutes as sharedReferenceRoutes } from '@repo/references/http';
import { Elysia } from 'elysia';
import { errorResponseSchema } from '../../lib/fault-schema';
import { models } from '../../model';
import { checkPermission, getPrincipal } from '../auth/rbac';
import { references } from './targets';

// Point de MONTAGE, comme chez Échoppe : la surface appartient à `@repo/references` (ADR-0032).
// Prisme y apporte son registre, ses fautes et son garde. Garde `content:read` : c'est l'écran des
// pages qui pose ces liens.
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
