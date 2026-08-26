import type { TSchema } from 'elysia';
import {
  type ResponseMap,
  withAuthErrors as baseAuthErrors,
  withCrudErrors as baseCrudErrors,
  withFullErrors as baseFullErrors,
  withLoginErrors as baseLoginErrors,
  withNotFound as baseNotFound,
  withRateLimitErrors as baseRateLimitErrors,
  withReadErrors as baseReadErrors,
  withServiceErrors as baseServiceErrors,
} from '@repo/http';
import type { ModelName } from '../model';

// La FERMETURE des helpers de `@repo/http` sur le vocabulaire d'Échoppe, et rien d'autre.
//
// Les socles de codes d'erreur vivent une seule fois, dans le paquet, parce qu'ils ne connaissent
// aucun vocabulaire. Ce qu'un produit ajoute, c'est la contrainte : un nom de modèle cité dans une
// réponse doit appartenir à SON registre — `ModelName` est calculé sur les modèles d'Échoppe,
// commerce compris, donc aucun paquet ne peut le connaître (ADR-0069 §5 et sa question ouverte).
//
// Sans cet enrobage, `response: { 200: 'Ordre' }` compilerait et ne se verrait qu'à l'exécution,
// dans un OpenAPI où la référence ne résout pas.

/** Une réponse d'Échoppe : un schéma, ou un nom de modèle de SON registre. */
type EchoppeResponses = ResponseMap<ModelName>;

/** Routes publiques de lecture (liste/détail sans not-found) : uniquement le socle. */
export function withReadErrors<const T extends EchoppeResponses>(responses: T) {
  return baseReadErrors(responses);
}

/** Routes protégées par auth : 401 + 403 (+ socle). */
export function withAuthErrors<const T extends EchoppeResponses>(responses: T) {
  return baseAuthErrors(responses);
}

/** Routes avec rate limiting : 429 (+ socle). */
export function withRateLimitErrors<const T extends EchoppeResponses>(responses: T) {
  return baseRateLimitErrors(responses);
}

/** Routes d'authentification (login/register) : 401 + 403 + 429 (+ socle). */
export function withLoginErrors<const T extends EchoppeResponses>(responses: T) {
  return baseLoginErrors(responses);
}

/** Routes CRUD protégées : 401 + 403 + 404 (+ socle). */
export function withCrudErrors<const T extends EchoppeResponses>(responses: T) {
  return baseCrudErrors(responses);
}

/** Routes publiques pouvant ne pas trouver la ressource : 404 (+ socle). */
export function withNotFound<const T extends EchoppeResponses>(responses: T) {
  return baseNotFound(responses);
}

/** Routes dépendant de services externes : 503 (+ socle, qui inclut déjà 500). */
export function withServiceErrors<const T extends EchoppeResponses>(responses: T) {
  return baseServiceErrors(responses);
}

/** Combinaison complète CRUD + rate limit : 401 + 403 + 404 + 429 (+ socle). */
export function withFullErrors<const T extends EchoppeResponses>(responses: T) {
  return baseFullErrors(responses);
}

export {
  errorSchema,
  messageSchema,
  rateLimitResponse,
  serverErrorResponse,
  successSchema,
} from '@repo/http';
export type { TSchema };
