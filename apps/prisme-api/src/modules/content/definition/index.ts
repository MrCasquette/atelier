import { faults } from '@prisme/core';
import { faultBody, successSchema } from '@repo/http';
import { loadRegistry, syncRegistry } from '@repo/pages';
import { registrySchema } from '@repo/pages-registry';
import { Elysia } from 'elysia';
import { withCrudErrors } from '../../../lib/response';
import { models } from '../../../model';
import { permissionGuard } from '../../auth/rbac';
import { references } from '../../reference/targets';

// Registre des définitions de blocs (ADR-0043). La source d'autorité, ce sont les fichiers du
// développeur ; la base n'en est que le miroir, remplacé d'un bloc par la CLI. La lecture est
// protégée par `content`, la poussée par `schema`.

export const definitionRoutes = new Elysia({ prefix: '/content', detail: { tags: ['Content'] } })
  .use(models)

  // Les définitions, pour le générateur de formulaires de l'administration et le type-gen du front.
  .use(permissionGuard('content', 'read'))
  .get('/registry', () => loadRegistry(), {
    permission: true,
    response: withCrudErrors({ 200: registrySchema }),
  })

  // Remplace tout le registre. Gardé par `schema` et non `content` : pousser un registre redéfinit
  // ce qu'EST une section et peut invalider des données existantes — un acte de STRUCTURE, pas
  // d'édition. Ce droit tient au rang (ADR-0038), donc la clé de la CLI porte `write:schema`,
  // émissible par le seul premier rang.
  .use(permissionGuard('schema', 'update'))
  .put(
    '/registry',
    async ({ body, status }) => {
      const result = await syncRegistry(body, references.names());

      switch (result.outcome) {
        case 'incoherent':
          return status(422, faultBody(faults.registryIncoherent(result.issues)));
        case 'unknown_targets':
          return status(422, faultBody(faults.unknownReferenceTargets(result.targets)));
        case 'synced':
          return { success: true };
      }
    },
    { permission: true, body: registrySchema, response: withCrudErrors({ 200: successSchema }) },
  );
