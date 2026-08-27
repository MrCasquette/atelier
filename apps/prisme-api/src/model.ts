import { Elysia } from 'elysia';
import { errorResponseSchema } from './lib/fault-schema';

// Registre central des modèles nommés du contrat de Prisme. Une seule source qui alimente :
// - la validation runtime (via `.model()`),
// - `components.schemas` de l'OpenAPI, donc un `$ref` unique plutôt qu'une copie par route,
// - le type `ModelName`, qui ferme les références de réponse sur le vocabulaire du produit.
//
// Il n'en contient qu'un aujourd'hui, et c'est le bon ordre : ADR-0069 §3 interdit à un produit de
// monter la moindre route partagée avant d'avoir son contrat de faute. Les modèles de contenu
// s'ajouteront ici au fur et à mesure que les surfaces arrivent.

export const allModels = {
  // Le contrat de faute (ADR-0050) est un modèle nommé : un `$ref` unique dans l'OpenAPI, donc un
  // type nommé côté client sur lequel un consommateur headless fait son `switch`. Sans lui, l'union
  // des vingt ressources serait recopiée dans CHAQUE réponse d'erreur de CHAQUE route.
  ErrorResponse: errorResponseSchema,
};

/** Union des noms de modèles enregistrés — remplace un `string` permissif. */
export type ModelName = keyof typeof allModels;

export const models = new Elysia({ name: 'models' }).model(allModels);
