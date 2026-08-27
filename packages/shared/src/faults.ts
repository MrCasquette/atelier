import type {
  FaultOf,
  PlanBlocker,
  RegistryIssue,
  UndelegatableReason,
  ValidationIssue,
} from './fault.js';

// Les constructeurs de la forme du socle (ADR-0050, ADR-0070).
//
// Le socle porte la FORME d'une faute ; un produit la compose sur son vocabulaire. Ces constructeurs
// sont de la forme, pas du produit : aucun ne nomme quoi que ce soit d'Échoppe ou de Prisme, et les
// arbitrages qu'ils portent — pourquoi `permission_denied` reste ouvert, pourquoi
// `redirect_url_rejected` tait sa raison — ne changent pas d'un produit à l'autre. Les recopier,
// c'est recopier le raisonnement avec, et l'exposer à diverger sans que rien ne le voie.
//
// ── Pourquoi une FABRIQUE, et non des fonctions libres génériques ──────────────────────────────
//
// Parce qu'une fonction libre ne ferme rien. `notFound<R>(resource: R)` fait INFÉRER `R` depuis son
// argument : `notFound('nawak')` compile, et `R` vaut `'nawak'`. La fermeture du vocabulaire — une
// faute de frappe refusée à la compilation — est exactement ce que ces constructeurs achètent, et
// une fonction libre la perd. La rattraper demanderait d'écrire le paramètre à CHAQUE appel, soit
// 258 fois dans Échoppe seule. Mesuré le 2026-08-27.
//
// La fabrique fixe `R` et `K` une fois, au moment où le produit se dote de son contrat. C'est le
// geste de `createPrincipalRegistry<Identity>()` dans `@repo/auth` : aucun argument à l'exécution,
// un paramètre de type explicite, un objet instancié rendu.
//
// Elle ne prend aucun argument, et ne peut pas en prendre : `R` et `K` sont des vocabulaires, donc
// des types, dont rien ne subsiste à l'exécution.
//
// Ce qu'elle ne rend PAS : les codes que le produit AJOUTE. Elle ne produit que ce que le socle
// connaît (ADR-0070 §1) ; le produit étale cet objet et y joint les siens.
//
// Aucun texte n'est produit ici. Chaque surface tient son catalogue `code → message` : l'admin nomme
// la ressource, la boutique reste générique, la CLI affiche la faute brute.

/**
 * Les constructeurs du socle, fermés sur le vocabulaire d'un produit.
 *
 * Chacun rend le MEMBRE précis qu'il construit, et non l'union entière. Un retour large obligerait
 * tout lecteur à re-discriminer sur `code` ce que l'appel vient de décider, et interdirait au socle
 * comme au produit de vérifier quoi que ce soit sur ce qui a été construit.
 */
export function createFaults<R extends string, K extends string>() {
  return {
    notFound: (resource: R): FaultOf<'not_found', R, K> => ({ code: 'not_found', resource }),

    alreadyExists: (resource: R, field: string): FaultOf<'already_exists', R, K> => ({
      code: 'already_exists',
      resource,
      field,
    }),

    inUse: (resource: R, usedBy: R): FaultOf<'in_use', R, K> => ({
      code: 'in_use',
      resource,
      usedBy,
    }),

    invalidState: (
      resource: R,
      current: string,
      expected: string,
    ): FaultOf<'invalid_state', R, K> => ({ code: 'invalid_state', resource, current, expected }),

    unauthenticated: (): FaultOf<'unauthenticated', R, K> => ({ code: 'unauthenticated' }),

    invalidCredentials: (): FaultOf<'invalid_credentials', R, K> => ({
      code: 'invalid_credentials',
    }),

    invalidToken: (): FaultOf<'invalid_token', R, K> => ({ code: 'invalid_token' }),

    /**
     * `resource` est ici une chaîne libre, et non `R` : le RBAC a son propre vocabulaire
     * (`ProtectedResource`, ADR-0038), qui porte l'espace ouvert `entity:<nom>` — inconnu à la
     * compilation par nature, puisque c'est le développeur qui déclare ses entités.
     */
    permissionDenied: (action: string, resource: string): FaultOf<'permission_denied', R, K> => ({
      code: 'permission_denied',
      action,
      resource,
    }),

    protectedSubject: (resource: R): FaultOf<'protected_subject', R, K> => ({
      code: 'protected_subject',
      resource,
    }),

    selfActionForbidden: (action: string): FaultOf<'self_action_forbidden', R, K> => ({
      code: 'self_action_forbidden',
      action,
    }),

    selfOnly: (action: string): FaultOf<'self_only', R, K> => ({ code: 'self_only', action }),

    /**
     * `requires` est le seuil exigé, pas le rang de l'appelant : la faute dit ce qu'il aurait fallu
     * détenir, jamais ce que l'appelant est. Remplace `ownerOnly`, qui ne savait nommer qu'une
     * hauteur alors que les gardes en testent deux — `isTheOwner` et `isFirstRank`.
     */
    rankReserved: (
      action: string,
      requires: K,
      grants?: string[],
    ): FaultOf<'rank_reserved', R, K> => ({
      code: 'rank_reserved',
      action,
      requires,
      ...(grants && { grants }),
    }),

    /**
     * Chaque droit refusé porte SON prédicat. `@repo/auth` les évaluait déjà séparément mais
     * aplatissait son verdict en chaînes, dont l'une rédigeait sa raison en français — une phrase
     * dans un opérande, intraduisible par la surface qui la reçoit.
     */
    undelegatableGrants: (
      grants: { grant: string; reason: UndelegatableReason }[],
    ): FaultOf<'undelegatable_grants', R, K> => ({ code: 'undelegatable_grants', grants }),

    forbiddenResource: (resource: R): FaultOf<'forbidden_resource', R, K> => ({
      code: 'forbidden_resource',
      resource,
    }),

    /** `field` nomme l'URL refusée, jamais la raison — la fusion est une propriété de sécurité. */
    redirectUrlRejected: (field: string): FaultOf<'redirect_url_rejected', R, K> => ({
      code: 'redirect_url_rejected',
      field,
    }),

    /** La forme de l'entité borne ses lignes — aucun champ n'est en collision. */
    cardinalityExceeded: (resource: R): FaultOf<'cardinality_exceeded', R, K> => ({
      code: 'cardinality_exceeded',
      resource,
    }),

    /** `steps` nomme ce qui serait détruit, en codes — la phrase reste au terminal. */
    destructivePlan: (
      steps: { kind: 'recreate_table' | 'drop_column' | 'drop_table'; target: string }[],
    ): FaultOf<'destructive_plan', R, K> => ({ code: 'destructive_plan', steps }),

    configurationMissing: (target: string): FaultOf<'configuration_missing', R, K> => ({
      code: 'configuration_missing',
      target,
    }),

    requiredDataMissing: (field: string): FaultOf<'required_data_missing', R, K> => ({
      code: 'required_data_missing',
      field,
    }),

    /** `details` reste une LISTE : joindre est une décision de langue, donc de la surface. */
    validationFailed: (details: ValidationIssue[]): FaultOf<'validation_failed', R, K> => ({
      code: 'validation_failed',
      details,
    }),

    /** Aucun champ à écrire. Sans opérande : il n'y a précisément rien à nommer. */
    emptyPatch: (): FaultOf<'empty_patch', R, K> => ({ code: 'empty_patch' }),

    /** Les prédicats qui refusent une déclaration, structurés — plus jamais un `error.message`. */
    registryIncoherent: (issues: RegistryIssue[]): FaultOf<'registry_incoherent', R, K> => ({
      code: 'registry_incoherent',
      issues,
    }),

    /** Ce que l'état de la base empêche, par opposition à ce que la déclaration a de fautif. */
    blockedPlan: (blockers: PlanBlocker[]): FaultOf<'blocked_plan', R, K> => ({
      code: 'blocked_plan',
      blockers,
    }),

    unknownReferenceTargets: (
      targets: string[],
    ): FaultOf<'unknown_reference_targets', R, K> => ({ code: 'unknown_reference_targets', targets }),

    unknownScopes: (scopes: string[]): FaultOf<'unknown_scopes', R, K> => ({
      code: 'unknown_scopes',
      scopes,
    }),

    externalOperationFailed: (operation: string): FaultOf<'external_operation_failed', R, K> => ({
      code: 'external_operation_failed',
      operation,
    }),

    /**
     * Ce qu'une surface PUBLIQUE rend quand le service ne répond pas.
     *
     * Sans opérande, délibérément : la précision qu'un opérateur mérite est du renseignement pour
     * un anonyme. Le domaine distingue toujours ses cas ; c'est la frontière qui réduit.
     */
    serviceUnavailable: (): FaultOf<'service_unavailable', R, K> => ({
      code: 'service_unavailable',
    }),
  };
}

/**
 * Les constructeurs du socle, nommables.
 *
 * DÉRIVÉ de la fabrique, jamais déclaré en parallèle : une interface écrite à la main serait un
 * second endroit où la liste peut diverger, ce qui est précisément le défaut que la fabrique retire.
 * `createPrincipalRegistry` déclare la sienne, avec quatre membres ; à vingt-sept, le compromis
 * s'inverse.
 */
export type SharedFaults<R extends string, K extends string> = ReturnType<
  typeof createFaults<R, K>
>;
