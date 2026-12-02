import { faults } from '@prisme/core';
import { apiKey, undelegatableScopes } from '@repo/auth';
import { asc, db, eq } from '@repo/db';
import { listEntityNames } from '@repo/entities';
import { faultBody, successSchema } from '@repo/http';
import { Elysia, t } from 'elysia';
import { withCrudErrors } from '../../lib/response';
import { models } from '../../model';
import { permissionGuard } from '../auth/rbac';
import { type ApiKeyScope, delegatableScopes, generateApiKey, isValidScopeFor } from './service';

// Gestion des clés d'API machine, protégée par le RBAC `api_key`.
//
// La clé en clair n'est rendue qu'UNE fois, à la création — ensuite seule son empreinte existe.
// Le service, lui, vit dans `@repo/auth` avec la table : il ne connaît aucun vocabulaire.

// Schéma des scopes : `string` à l'exécution — un `t.Union` de littéraux construit depuis le
// `string[]` runtime `SCOPES` s'effondrerait en `never` côté type client. Via `t.Unsafe`, le
// contrat CLIENT porte la vraie union littérale, dérivée du vocabulaire RBAC ; la validité runtime
// est assurée dans le handler par `isValidScopeFor` → 422. Un seul point de vérité, zéro dérive.
const scopeSchema = t.Unsafe<ApiKeyScope>(t.String());
const uuidParam = t.Object({ id: t.String({ format: 'uuid' }) });

const apiKeyListItem = t.Object({
  id: t.String(),
  name: t.String(),
  scopes: t.Array(t.String()),
  lastUsedAt: t.Nullable(t.Date()),
  expiresAt: t.Nullable(t.Date()),
  dateCreated: t.Date(),
});

const apiKeyCreated = t.Object({
  id: t.String(),
  name: t.String(),
  scopes: t.Array(t.String()),
  expiresAt: t.Nullable(t.Date()),
  dateCreated: t.Date(),
  key: t.String({
    description: 'Clé en clair — affichée UNE seule fois. À stocker maintenant (non récupérable).',
  }),
});

const createBody = t.Object({
  name: t.String({ minLength: 1, maxLength: 100, description: 'Libellé lisible de la clé.' }),
  scopes: t.Array(scopeSchema, {
    minItems: 1,
    description:
      'Portées accordées (read:<ressource> / write:<ressource>). Validées à la création.',
  }),
  expiresAt: t.Optional(t.Nullable(t.String({ format: 'date-time' }))),
});

export const apiKeyRoutes = new Elysia({ prefix: '/api-keys', detail: { tags: ['API Keys'] } })
  .use(models)

  .use(permissionGuard('api_key', 'read'))
  .get(
    '/',
    async ({ selfOnly, currentUser }) =>
      // `selfOnly` (administrateur non propriétaire) → ses clés seulement. Le propriétaire
      // court-circuite, donc `selfOnly` est faux et il voit tout.
      db
        .select({
          id: apiKey.id,
          name: apiKey.name,
          scopes: apiKey.scopes,
          lastUsedAt: apiKey.lastUsedAt,
          expiresAt: apiKey.expiresAt,
          dateCreated: apiKey.dateCreated,
        })
        .from(apiKey)
        .where(selfOnly && currentUser ? eq(apiKey.createdBy, currentUser.id) : undefined)
        .orderBy(asc(apiKey.dateCreated)),
    { permission: true, response: { 200: t.Array(apiKeyListItem) } },
  )

  // Les portées qu'on peut offrir à une nouvelle clé : c'est la SEULE liste, l'écran n'en tient pas
  // une seconde. Sous la garde de lecture : la lire ne crée rien, et l'écran de liste en a besoin
  // pour afficher ses portées par leur nom.
  .get(
    '/scopes',
    async ({ principal }) => delegatableScopes(principal, await listEntityNames()),
    { permission: true, response: { 200: t.Array(t.String()) } },
  )

  .use(permissionGuard('api_key', 'create'))
  .post(
    '/',
    async ({ body, currentUser, principal, status }) => {
      // Frontière : les scopes arrivent en `string[]`, on refuse ici tout scope hors vocabulaire.
      // Celui-ci inclut les entités DÉCLARÉES : une clé de CI peut légitimement porter
      // `write:entity:article`, que la liste figée à la compilation ne connaîtra jamais.
      const entityNames = await listEntityNames();
      const invalid = body.scopes.filter((scope) => !isValidScopeFor(scope, entityNames));
      if (invalid.length > 0) {
        return status(422, faultBody(faults.unknownScopes(invalid)));
      }

      // Une clé est une DÉLÉGATION D'AUTORITÉ : on ne peut lui donner que ce qu'on détient
      // (ADR-0038, amendement). Sans cela, `api_key:create` serait un droit universel déguisé.
      const ungrantable = undelegatableScopes(principal, body.scopes);
      if (ungrantable.length > 0) {
        return status(403, faultBody(faults.undelegatableGrants(ungrantable)));
      }

      const { plaintext, hash } = generateApiKey();
      const [created] = await db
        .insert(apiKey)
        .values({
          name: body.name,
          hash,
          scopes: body.scopes,
          createdBy: currentUser?.id ?? null,
          expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
        })
        .returning();

      if (!created) return status(422, faultBody(faults.emptyPatch()));

      return {
        id: created.id,
        name: created.name,
        scopes: created.scopes,
        expiresAt: created.expiresAt,
        dateCreated: created.dateCreated,
        key: plaintext, // affichée une seule fois
      };
    },
    { permission: true, body: createBody, response: withCrudErrors({ 200: apiKeyCreated }) },
  )

  .use(permissionGuard('api_key', 'delete'))
  .delete(
    '/:id',
    async ({ params, status, selfOnly, currentUser }) => {
      const [existing] = await db
        .select({ id: apiKey.id, createdBy: apiKey.createdBy })
        .from(apiKey)
        .where(eq(apiKey.id, params.id));

      // Un administrateur non propriétaire ne révoque que SES clés. Les autres sont masquées en
      // 404 plutôt qu'en 403 : un refus révélerait qu'elles existent.
      if (!existing || (selfOnly && existing.createdBy !== currentUser?.id)) {
        return status(404, faultBody(faults.notFound('api_key')));
      }

      await db.delete(apiKey).where(eq(apiKey.id, params.id));
      return { success: true };
    },
    { permission: true, params: uuidParam, response: withCrudErrors({ 200: successSchema }) },
  );
