import { type ResponseMap, withCrudErrors as baseCrudErrors } from '@repo/http';
import type { ModelName } from '../model';

// La FERMETURE des helpers de `@repo/http` sur le vocabulaire de Prisme, et rien d'autre.
//
// Les socles de codes d'erreur vivent une seule fois, dans le paquet, parce qu'ils ne connaissent
// aucun vocabulaire. Ce qu'un produit ajoute, c'est la contrainte : un nom de modèle cité dans une
// réponse doit appartenir à SON registre — `ModelName` est calculé sur les modèles de Prisme, donc
// aucun paquet ne peut le connaître (ADR-0069 §5).
//
// Sans cet enrobage, `response: { 200: 'Pgae' }` compilerait et ne se verrait qu'à l'exécution,
// dans un OpenAPI où la référence ne résout pas.
//
// Un seul helper aujourd'hui, parce qu'une seule famille de routes en a besoin. Les autres
// descendront d'un cran à mesure que les surfaces arrivent — ils existent déjà dans `@repo/http`.

/** Une réponse de Prisme : un schéma, ou un nom de modèle de SON registre. */
type PrismeResponses = ResponseMap<ModelName>;

/** Routes CRUD protégées : 401 + 403 + 404 + 422 (+ socle). */
export function withCrudErrors<const T extends PrismeResponses>(responses: T) {
  return baseCrudErrors(responses);
}
