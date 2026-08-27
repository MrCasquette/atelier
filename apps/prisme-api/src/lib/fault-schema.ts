import type {
  PrismeErrorResponse,
  PrismeFault,
  PrismeRank,
  PrismeResource,
} from '@prisme/core';
import { type Static, t } from 'elysia';

// La forme du contrat de faute de Prisme telle qu'elle SORT SUR LE FIL (ADR-0050).
//
// Ce fichier vit dans l'application, et non dans `@repo/shared` avec le type qu'il décrit, pour la
// raison qu'ADR-0069 §5 a fixée : TypeBox est une préoccupation de TRANSPORT, et la faire remonter
// dans le paquet le plus bas du socle imposerait une dépendance de frontière à tout paquet qui
// refuse quelque chose, y compris ceux qui ne servent jamais de HTTP.
//
// Il est en revanche le SECOND de sa forme — `apps/echoppe-api/src/lib/fault-schema.ts` est le
// premier —, et la vingtaine de membres qu'ils ont en commun est une duplication réelle. Elle est
// assumée le temps d'une décision, parce que la factoriser déplacerait l'ordre des membres dans
// l'union et donc dans les types figés du SDK d'Échoppe, qui est un artefact publié. Le geste est
// mécanique et la décision ne l'est pas : elle est au backlog.
//
// Le prix payé ici est une seconde écriture de la forme. Il est VERROUILLÉ : les gardes de
// compilation en bas de fichier font échouer `type-check` dès que le type et le schéma divergent —
// un code ajouté au socle, un champ renommé, une ressource déclarée par un paquet partagé.

/**
 * Le vocabulaire de ressources de Prisme, en valeurs.
 *
 * Les paquets déclarent leurs ressources comme des TYPES (`AssetsResource = 'media' | …`) : rien
 * n'en subsiste à l'exécution, et un schéma a besoin de valeurs.
 *
 * Les littéraux sont écrits un par un, et non dérivés d'une liste par `.map` : `Static` s'en sort,
 * mais Elysia, en typant la réponse d'une route, résout un `t.Union` construit sur un tableau
 * non-tuple en `never`. La verbosité est le prix de l'inférence ; la garde de compilation en bas de
 * fichier interdit qu'elle dérive.
 *
 * Vingt valeurs, et pas une de commerce — c'est la mesure d'ADR-0058 : les vingt et une qu'Échoppe
 * nomme en plus sont exactement marchandes.
 */
const resourceSchema = t.Union(
  [
    // @repo/assets
    t.Literal('media'),
    t.Literal('folder'),
    t.Literal('file'),
    // @repo/auth
    t.Literal('user'),
    t.Literal('role'),
    t.Literal('permission'),
    t.Literal('api_key'),
    t.Literal('session'),
    // @repo/communication
    t.Literal('email_template'),
    t.Literal('communication_provider'),
    // @repo/entities
    t.Literal('entity'),
    t.Literal('entity_row'),
    // @repo/identity
    t.Literal('site'),
    t.Literal('legal_entity'),
    t.Literal('country'),
    // @repo/menus
    t.Literal('menu'),
    // @repo/pages
    t.Literal('page'),
    t.Literal('section'),
    t.Literal('definition'),
    // @repo/references
    t.Literal('reference_target'),
  ],
  { description: 'Ressource concernée par la faute' },
);

/**
 * L'échelle des rangs, en valeurs.
 *
 * Même règle que ci-dessus : écrits à la main, jamais dérivés d'une liste. Ils énumèrent
 * `PrismeRank`, et la garde de compilation le vérifie.
 */
const rankSchema = t.Union([t.Literal('owner'), t.Literal('first_rank')], {
  description: 'Rang exigé pour cet acte',
});

/**
 * Union discriminée sur `code`, plate — la forme d'ADR-0050.
 *
 * `additionalProperties: false` n'est PAS demandé : Elysia valide les réponses, et un membre plus
 * riche servi par une version plus récente doit passer, pas échouer. La compatibilité additive
 * promise par l'ADR se joue ici.
 */
export const faultSchema = t.Union(
  [
    t.Object({ code: t.Literal('not_found'), resource: resourceSchema }),
    t.Object({
      code: t.Literal('already_exists'),
      resource: resourceSchema,
      field: t.String(),
    }),
    t.Object({ code: t.Literal('in_use'), resource: resourceSchema, usedBy: resourceSchema }),
    t.Object({
      code: t.Literal('invalid_state'),
      resource: resourceSchema,
      current: t.String(),
      expected: t.String(),
    }),
    t.Object({ code: t.Literal('unauthenticated') }),
    t.Object({ code: t.Literal('invalid_credentials') }),
    t.Object({ code: t.Literal('invalid_token') }),
    // `resource` libre : le RBAC porte l'espace ouvert `entity:<nom>` (ADR-0038).
    t.Object({
      code: t.Literal('permission_denied'),
      action: t.String(),
      resource: t.String(),
    }),
    t.Object({ code: t.Literal('protected_subject'), resource: resourceSchema }),
    t.Object({ code: t.Literal('self_action_forbidden'), action: t.String() }),
    t.Object({ code: t.Literal('self_only'), action: t.String() }),
    t.Object({
      code: t.Literal('rank_reserved'),
      action: t.String(),
      requires: rankSchema,
      // Rempli par la seule révocation en masse, où l'appelant ne voit pas ce qu'il retire.
      grants: t.Optional(t.Array(t.String())),
    }),
    t.Object({
      code: t.Literal('undelegatable_grants'),
      grants: t.Array(
        t.Object({
          grant: t.String(),
          reason: t.Union([
            t.Literal('not_held'),
            t.Literal('rank_bound'),
            t.Literal('self_only_widened'),
          ]),
        }),
      ),
    }),
    t.Object({ code: t.Literal('forbidden_resource'), resource: resourceSchema }),
    t.Object({ code: t.Literal('redirect_url_rejected'), field: t.String() }),
    t.Object({ code: t.Literal('cardinality_exceeded'), resource: resourceSchema }),
    t.Object({
      code: t.Literal('destructive_plan'),
      steps: t.Array(
        t.Object({
          kind: t.Union([
            t.Literal('recreate_table'),
            t.Literal('drop_column'),
            t.Literal('drop_table'),
          ]),
          target: t.String(),
        }),
      ),
    }),
    t.Object({ code: t.Literal('configuration_missing'), target: t.String() }),
    t.Object({ code: t.Literal('required_data_missing'), field: t.String() }),
    t.Object({
      code: t.Literal('validation_failed'),
      details: t.Array(
        t.Object({
          path: t.String(),
          reason: t.Union([
            t.Literal('required'),
            t.Literal('type'),
            t.Literal('not_allowed'),
            t.Literal('too_small'),
            t.Literal('too_large'),
            t.Literal('format'),
          ]),
        }),
      ),
    }),
    t.Object({ code: t.Literal('empty_patch') }),
    t.Object({
      code: t.Literal('registry_incoherent'),
      issues: t.Array(
        t.Object({
          path: t.String(),
          reason: t.Union([
            t.Literal('duplicate_field'),
            t.Literal('unknown_component'),
            t.Literal('circular_component'),
            t.Literal('invalid_name'),
            t.Literal('name_mismatch'),
            t.Literal('link_cardinality'),
            t.Literal('link_unknown_field'),
            t.Literal('link_field_type'),
          ]),
        }),
      ),
    }),
    t.Object({
      code: t.Literal('blocked_plan'),
      blockers: t.Array(
        t.Union([
          t.Object({ reason: t.Literal('rows_present'), target: t.String() }),
          t.Object({
            reason: t.Literal('dangling_rows'),
            target: t.String(),
            references: t.String(),
          }),
          t.Object({
            reason: t.Literal('still_referenced'),
            target: t.String(),
            holders: t.Array(t.String()),
          }),
          t.Object({ reason: t.Literal('unmanaged_column'), target: t.String() }),
        ]),
      ),
    }),
    t.Object({ code: t.Literal('unknown_reference_targets'), targets: t.Array(t.String()) }),
    t.Object({ code: t.Literal('unknown_scopes'), scopes: t.Array(t.String()) }),
    t.Object({ code: t.Literal('external_operation_failed'), operation: t.String() }),
    t.Object({ code: t.Literal('service_unavailable') }),
  ],
  {
    description:
      'Faute structurée : `code` est le discriminant, les autres champs sont ses opérandes.',
  },
);

/** Ce qu'une route rend quand elle refuse : la faute, et rien qu'elle. */
export const errorResponseSchema = t.Object(
  {
    fault: faultSchema,
    incident: t.Optional(
      t.String({
        description: 'Corrélation opaque vers la trace serveur, si des champs ont été retirés',
      }),
    ),
  },
  { description: 'Réponse d’erreur (ADR-0050)' },
);

// ============================================
// Gardes de compilation
// ============================================
//
// Le seul mécanisme qui empêche le schéma et le type de diverger. `Equal` est strict : une union
// élargie, un champ devenu optionnel ou une ressource oubliée cassent `type-check`, jamais un test
// d'exécution qu'on pourrait ne pas lancer.
//
// Elles gardent ici plus qu'un accord local : `PrismeResource` étant l'union de ce que les huit
// paquets partagés déclarent, une ressource ajoutée par l'un d'eux fait tomber ce fichier. C'est le
// seul endroit où l'oubli se voit.

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Expect<T extends true> = T;

/**
 * Exporté parce qu'un type local inutilisé est une erreur (`noUnusedLocals`) — pas parce qu'un
 * appelant en a l'usage. Aucune valeur ne traverse : ces quatre lignes n'existent que pour être
 * vérifiées.
 */
export type ContractGuards = [
  /** Les littéraux couvrent EXACTEMENT ce que les huit paquets partagés déclarent. */
  Expect<Equal<Static<typeof resourceSchema>, PrismeResource>>,
  /** Et l'échelle de rang, qui grandira quand l'auth d'administration la mesurera. */
  Expect<Equal<Static<typeof rankSchema>, PrismeRank>>,
  /** Le schéma décrit EXACTEMENT la faute que Prisme émet. */
  Expect<Equal<Static<typeof faultSchema>, PrismeFault>>,
  /** Et l'enveloppe, de même. */
  Expect<Equal<Static<typeof errorResponseSchema>, PrismeErrorResponse>>,
];
