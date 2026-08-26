// @repo/http — ce qu'une frontière HTTP répète, et qu'aucun produit ne possède.
//
// Les socles de codes d'erreur, les formes de réponse et l'enveloppe de liste : rien ici ne connaît
// de vocabulaire — ni `product`, ni `page`. C'est ce qu'ADR-0050 laisse à la frontière une fois
// retirée la faute elle-même, qui est du produit.
//
// Pourquoi un paquet à part plutôt qu'un coin de `@repo/shared` : celui-ci n'a AUCUNE dépendance, et
// cette propriété vaut mieux que l'économie d'un paquet (ADR-0069 §5). Elysia entre ici, où c'est
// la raison d'être.
//
// Ni route, ni plugin : un paquet qui porte des routes les écrit chez lui et importe ces enveloppes.

export { faultBody } from './fault';
export {
  DEFAULT_LIMIT,
  DEFAULT_PAGE,
  MAX_LIMIT,
  buildEqFilters,
  buildListResponse,
  getPaginationParams,
  listQuery,
  listResponse,
  paginationQuery,
  parseListQuery,
  sortQuery,
} from './pagination';
export {
  errorSchema,
  messageSchema,
  rateLimitResponse,
  type ResponseMap,
  serverErrorResponse,
  successSchema,
  withAuthErrors,
  withCrudErrors,
  withFullErrors,
  withLoginErrors,
  withNotFound,
  withRateLimitErrors,
  withReadErrors,
  withServiceErrors,
} from './response';
