// Les enveloppes HTTP que TOUT produit répète, et qu'aucun ne possède.
//
// DOMICILE PROVISOIRE. Ce fichier ne parle pas de pages : sa place est un paquet de frontière
// partagé, ou un sous-chemin de `@repo/shared` — qui n'a aujourd'hui AUCUNE dépendance, ce qu'y
// ajouter Elysia romprait. La décision se prend quand une deuxième brique le réclame, pas ici.
//
// Rien ici ne connaît de vocabulaire : ni `product`, ni `page`. Ce sont des formes de réponse et
// des socles de codes d'erreur — ce qu'ADR-0050 laisse à la frontière, une fois retirée la faute
// elle-même, qui est du produit.
//
// `'ErrorResponse'` est un NOM DE MODÈLE, pas un schéma : chaque produit enregistre le sien dans son
// registre (`.model()`), et l'OpenAPI y met un `$ref` unique au lieu de recopier l'union des
// ressources dans chaque réponse. C'est donc une exigence sur le produit, tenue par le type
// `NamesErrorResponse` que les routes partagées réclament de son registre.
//
// Les annotations de type sur les constantes ne sont PAS décoratives et `as const` ne les remplace
// pas : `as const` ajoute `readonly`, le littéral ne survit pas au spread, s'élargit en `string`, et
// Elysia cesse d'y voir un nom de modèle. Mesuré dans `apps/echoppe-api/src/lib/response.ts`, dont
// ce fichier reprend la démonstration.

import { t, type TSchema } from 'elysia';

/** Le nom sous lequel un produit DOIT enregistrer son contrat de faute (ADR-0050). */
export const ERROR_RESPONSE_MODEL = 'ErrorResponse';

/** Ce qu'un produit doit avoir enregistré pour monter une route partagée. */
export type NamesErrorResponse = typeof ERROR_RESPONSE_MODEL;

/** Schema de succès simple */
export const successSchema = t.Object({
  success: t.Literal(true, { description: 'Opération réussie' }),
});

/**
 * 500 Internal Server Error.
 *
 * Il s'adresse à un opérateur, pas à un appelant capable d'agir : il reste donc en prose libre,
 * sans faute structurée. `incident` est rempli par le `onError` global — le détail reste au log,
 * l'appelant n'a que la corrélation.
 */
export const serverErrorResponse = t.Object(
  {
    message: t.String({ description: 'Erreur interne' }),
    incident: t.Optional(t.String({ description: 'Corrélation opaque vers la trace serveur' })),
  },
  { description: 'Erreur serveur interne' },
);

type ResponseMap = Record<number, TSchema | NamesErrorResponse>;

const COMMON_ERRORS: { 422: NamesErrorResponse; 500: typeof serverErrorResponse } = {
  422: ERROR_RESPONSE_MODEL,
  500: serverErrorResponse,
};

const AUTH_ERRORS: { 401: NamesErrorResponse; 403: NamesErrorResponse } = {
  401: ERROR_RESPONSE_MODEL,
  403: ERROR_RESPONSE_MODEL,
};

const NOT_FOUND_ERROR: { 404: NamesErrorResponse } = { 404: ERROR_RESPONSE_MODEL };

/** Routes CRUD protégées : 401 + 403 + 404, plus le socle universel. */
export function withCrudErrors<const T extends ResponseMap>(responses: T) {
  return { ...COMMON_ERRORS, ...AUTH_ERRORS, ...NOT_FOUND_ERROR, ...responses };
}
