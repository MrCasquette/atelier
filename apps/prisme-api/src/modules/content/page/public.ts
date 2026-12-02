import { faults } from '@prisme/core';
import { loadVariables } from '@repo/identity/variables';
import { interpolateSections } from '@repo/pages';
import { pagePublicRoutes } from '@repo/pages/http/public';
import { Elysia } from 'elysia';
import { errorResponseSchema } from '../../../lib/fault-schema';
import { models } from '../../../model';

// Point de MONTAGE, comme l'administration des pages : le contrat de lecture appartient à
// `@repo/pages`. Prisme y apporte sa faute, et relie les pages à l'identité du site.
//
// La substitution se fait à la lecture (ADR-0035) : une mention légale écrite `{{ legal.name }}`
// est stockée telle quelle, et le visiteur reçoit la raison sociale du moment — elle ne se périme
// pas. Une variable que l'identité ne renseigne pas reste en littéral, pour qu'on la voie.
export const pagePublicRoutesOfPrisme = new Elysia().use(models).use(
  pagePublicRoutes({
    faults,
    errorResponseSchema,
    resolveSections: async (sections) => interpolateSections(sections, await loadVariables()),
  }),
);
