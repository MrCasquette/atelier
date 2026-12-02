import { faults } from '@echoppe/core';
import { loadVariables } from '@repo/identity/variables';
import { interpolateSections } from '@repo/pages';
import { pagePublicRoutes } from '@repo/pages/http/public';
import { Elysia } from 'elysia';
import { errorResponseSchema } from '../../../lib/fault-schema';
import { models } from '../../../model';

// Point de MONTAGE : le contrat de lecture des pages appartient à `@repo/pages` (ADR-0058). Échoppe
// y apporte sa faute, et relie les pages à l'identité du site.
//
// Substitution À LA LECTURE (ADR-0035) : le stockage garde `{{ legal.name }}` en clair, le front
// reçoit du texte prêt à afficher. Ici et pas dans `@repo/pages` : le résolveur lit l'identité du
// site, et les pages n'ont pas à en dépendre.
export const pagesRoutes = new Elysia().use(models).use(
  pagePublicRoutes({
    faults,
    errorResponseSchema,
    resolveSections: async (sections) => interpolateSections(sections, await loadVariables()),
  }),
);
