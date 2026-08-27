import { describe, expect, it } from 'bun:test';

import { faults } from './fault';
import type { PrismeFault, PrismeFaultCode, PrismeResource } from './fault-resources';

// Le verrou que la fabrique du socle NE remplace PAS (ADR-0072, « ce que cela ne décide pas ») : le
// socle ne peut pas vérifier qu'un catalogue couvre des codes dont une partie lui serait inconnue,
// donc l'exhaustivité se tient chez le produit. Prisme n'ajoute rien aujourd'hui ; le verrou est là
// pour le jour où il ajoutera.
//
// S'y ajoute une garde que Prisme est SEUL à pouvoir tenir : son vocabulaire ne contient aucun
// commerce. C'est ADR-0058 rendu vérifiable — Échoppe est ce CMS plus le commerce, donc ce qui
// manque ici doit être exactement marchand.

/**
 * Un échantillon par code, produit PAR le constructeur correspondant.
 *
 * `Record<PrismeFaultCode, …>` est le verrou : ajouter un code sans son constructeur ne compile
 * plus. Les valeurs sont du vocabulaire de CONTENU — c'est ce qui distingue ce fichier de son
 * homologue d'Échoppe, où les mêmes lignes citent des produits et des commandes.
 */
const SAMPLES: Record<PrismeFaultCode, PrismeFault> = {
  not_found: faults.notFound('page'),
  already_exists: faults.alreadyExists('page', 'slug'),
  in_use: faults.inUse('media', 'page'),
  invalid_state: faults.invalidState('page', 'published', 'draft'),
  unauthenticated: faults.unauthenticated(),
  invalid_credentials: faults.invalidCredentials(),
  invalid_token: faults.invalidToken(),
  permission_denied: faults.permissionDenied('update', 'entity:article'),
  protected_subject: faults.protectedSubject('user'),
  self_action_forbidden: faults.selfActionForbidden('deactivate'),
  self_only: faults.selfOnly('update_password'),
  rank_reserved: faults.rankReserved('transfer_ownership', 'owner'),
  undelegatable_grants: faults.undelegatableGrants([
    { grant: 'schema', reason: 'rank_bound' },
    { grant: 'page:update', reason: 'not_held' },
  ]),
  forbidden_resource: faults.forbiddenResource('session'),
  redirect_url_rejected: faults.redirectUrlRejected('successUrl'),
  cardinality_exceeded: faults.cardinalityExceeded('entity'),
  destructive_plan: faults.destructivePlan([{ kind: 'drop_column', target: 'article.chapo' }]),
  configuration_missing: faults.configurationMissing('SMTP_URL'),
  required_data_missing: faults.requiredDataMissing('locale'),
  validation_failed: faults.validationFailed([{ path: '/titre', reason: 'required' }]),
  empty_patch: faults.emptyPatch(),
  registry_incoherent: faults.registryIncoherent([
    { path: 'hero.titre', reason: 'duplicate_field' },
  ]),
  blocked_plan: faults.blockedPlan([
    { reason: 'still_referenced', target: 'auteur', holders: ['article.auteur'] },
  ]),
  unknown_reference_targets: faults.unknownReferenceTargets(['page']),
  unknown_scopes: faults.unknownScopes(['content']),
  external_operation_failed: faults.externalOperationFailed('email.send'),
  service_unavailable: faults.serviceUnavailable(),
};

describe('le catalogue de constructeurs couvre l’union', () => {
  it('range chaque échantillon sous son propre code', () => {
    // Le `Record` garantit qu'il existe une entrée par code ; ceci garantit que l'entrée a bien été
    // produite par le constructeur de CE code, et non recopiée d'une ligne voisine.
    for (const [code, fault] of Object.entries(SAMPLES)) {
      expect<string>(fault.code).toBe(code);
    }
  });

  it('n’émet aucune prose — ni phrase, ni ponctuation d’affichage', () => {
    // ADR-0050 §3 : un paquet de domaine n'écrit pas d'interface. Le test gèle l'intention.
    const operands = Object.values(SAMPLES).flatMap((fault) =>
      Object.entries(fault)
        .filter(([key]) => key !== 'code')
        .flatMap(([, value]) => (Array.isArray(value) ? value : [value]))
        .filter((value): value is string => typeof value === 'string'),
    );

    for (const value of operands) expect(value).not.toMatch(/[«»—·]/);
  });
});

describe('le vocabulaire est celui du contenu, et il est fermé', () => {
  it('refuse une ressource hors vocabulaire à la compilation', () => {
    // @ts-expect-error `produit` est du français, pas du vocabulaire de ressources.
    faults.notFound('produit');
    // @ts-expect-error l'échelle de rang est fermée : `admin` est une clé de rôle, pas un rang.
    faults.rankReserved('revoke', 'admin');
    // @ts-expect-error la raison d'un refus de délégation est un code du contrat, pas une phrase.
    faults.undelegatableGrants([{ grant: 'schema', reason: 'tient au rang' }]);

    // Ce sont les directives ci-dessus qui portent l'assertion : si la fermeture tombait, `tsc`
    // échouerait sur une directive devenue inutile.
    expect(true).toBe(true);
  });

  it('ne connaît AUCUN vocabulaire de commerce', () => {
    // La garde de fond (ADR-0058) : un CMS ne nomme ni catalogue, ni panier, ni paiement. Elle est
    // portée à la COMPILATION — `Excludes` vaut `never` si l'un de ces mots entrait dans l'union,
    // et le type ci-dessous cesserait de valoir `true`.
    type Commerce = 'product' | 'variant' | 'cart' | 'order' | 'payment' | 'customer' | 'stock';
    type NoCommerce = Extract<PrismeResource, Commerce> extends never ? true : false;
    const closed: NoCommerce = true;

    expect(closed).toBe(true);
  });
});
