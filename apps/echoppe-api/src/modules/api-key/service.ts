import { type Resource, RESOURCE_LIST } from '@echoppe/core';
import { type ApiKeyScope as Scope, createApiKeyService } from '@repo/auth';

// Les clés d'API d'Échoppe : le service du socle, fermé sur le vocabulaire RBAC du produit.
//
// Le préfixe `eck_` distingue une clé d'Échoppe de celle d'un autre produit — dans un log, dans un
// scanner de secrets, ou dans les mains de quelqu'un qui en tient deux.

const service = createApiKeyService<Resource>({ prefix: 'eck_', resources: RESOURCE_LIST });

/**
 * Le vocabulaire de scopes d'Échoppe, en TYPE.
 *
 * Le pendant compile-time de `SCOPES` : `RESOURCE_LIST` étant un `string[]` à l'exécution, un
 * `t.Union` de littéraux s'effondrerait en `never`. On attache donc CE type au schéma via
 * `t.Unsafe<ApiKeyScope>` pour un contrat client précis, sans dérive.
 */
export type ApiKeyScope = Scope<Resource>;

export const {
  SCOPES,
  isValidScope,
  isValidScopeFor,
  hashApiKey,
  generateApiKey,
  permissionsFromScopes,
  resolveApiKey,
} = service;

export type { ApiKeyPrincipal } from '@repo/auth';
