import { type ApiKeyScope as Scope, createApiKeyService } from '@repo/auth';
import { type Resource, RESOURCE_LIST } from '@prisme/core';

// Les clés d'API de Prisme : le service du socle, fermé sur le vocabulaire RBAC du produit.
//
// Elles ne sont pas un accessoire ici : un CMS **headless** n'a pas d'autre façon de laisser un
// front ou une CI lire et écrire sans session humaine. C'est la première brique d'auth non
// interactive du produit.
//
// Le préfixe `prk_` distingue une clé de Prisme de celle d'Échoppe — dans un log, dans un scanner
// de secrets, ou dans les mains de quelqu'un qui en tient deux.

const service = createApiKeyService<Resource>({ prefix: 'prk_', resources: RESOURCE_LIST });

/**
 * Le vocabulaire de scopes de Prisme, en TYPE.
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
