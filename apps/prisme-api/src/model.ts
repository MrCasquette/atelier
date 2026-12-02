import { Elysia } from 'elysia';
import { errorResponseSchema } from './lib/fault-schema';
import { identityModels } from './modules/identity/model';

// Registre central des modèles nommés du contrat de Prisme. Une seule source qui alimente :
// - la validation runtime (via `.model()`),
// - `components.schemas` de l'OpenAPI, donc un `$ref` unique plutôt qu'une copie par route,
// - le type `ModelName`, qui ferme les références de réponse sur le vocabulaire du produit.
//
// Le contrat de faute vient en premier : ADR-0069 §3 interdit à un produit de monter la moindre
// route partagée avant de l'avoir. Les modèles des surfaces s'ajoutent ensuite, à mesure qu'elles
// arrivent.

export const allModels = {
  // Le contrat de faute (ADR-0050) est un modèle nommé : un `$ref` unique dans l'OpenAPI, donc un
  // type nommé côté client sur lequel un consommateur headless fait son `switch`. Sans lui, l'union
  // des vingt ressources serait recopiée dans CHAQUE réponse d'erreur de CHAQUE route.
  ErrorResponse: errorResponseSchema,
  ...identityModels,
};

/** Union des noms de modèles enregistrés — remplace un `string` permissif. */
export type ModelName = keyof typeof allModels;

export const models = new Elysia({ name: 'models' }).model(allModels);
