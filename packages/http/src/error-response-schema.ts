import type { TSchema } from 'elysia';

/**
 * Le schéma du corps d'erreur, PORTEUR de son type statique.
 *
 * `TSchema` seul ne suffit pas, et le banc d'essai l'a montré : sans `static`, Elysia ne peut rien
 * déduire du modèle enregistré et le corps se réduit à `{ fault: never }` — le symptôme même que
 * `apps/echoppe-api/src/lib/response.ts` documente pour l'élargissement de littéral.
 *
 * Le produit prouve déjà cette égalité de son côté par une garde de compilation
 * (`ContractGuards`) : le schéma décrit exactement la faute qu'il émet.
 */
export type ErrorResponseSchema<F> = TSchema & {
  static: { fault: F; incident?: string };
};
