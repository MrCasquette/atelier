import {
  type AuditEntry,
  createAuditLogger,
  type SharedAuditAction,
  type SharedAuditEntity,
} from '@repo/auth';

export { getClientIp } from '@repo/auth';

// Le journal d'Échoppe : ce que le socle connaît, plus le commerce.
//
// La forme et l'écriture vivent dans `@repo/auth`, qui possède la table. Ne reste ici que le
// vocabulaire marchand — vingt-sept actions sur quarante-neuf —, uni à celui du socle par le même
// geste que le contrat de faute (ADR-0070) et le vocabulaire RBAC.

/** Ce que le COMMERCE journalise, et qu'un CMS n'a pas. */
export type CommerceAuditAction =
  // Catalogue
  | 'product.create'
  | 'product.update'
  | 'product.delete'
  | 'variant.create'
  | 'variant.update'
  | 'variant.delete'
  | 'category.create'
  | 'category.update'
  | 'category.delete'
  | 'collection.create'
  | 'collection.update'
  | 'collection.delete'
  // Commandes
  | 'order.create'
  | 'order.update'
  | 'order.status_change'
  | 'order.cancel'
  | 'order.refund'
  // Clients
  | 'customer.create'
  | 'customer.update'
  | 'customer.delete'
  | 'customer.anonymize'
  // Stock, livraison, paiement
  | 'stock.adjust'
  | 'shipping.config_update'
  | 'shipment.create'
  | 'payment.config_update'
  | 'payment.received'
  | 'payment.refund';

/** Les types d'entité que le commerce désigne. */
export type CommerceAuditEntity =
  | 'product'
  | 'variant'
  | 'category'
  | 'collection'
  | 'order'
  | 'customer'
  | 'stock'
  | 'shipment'
  | 'payment';

export type AuditAction = SharedAuditAction | CommerceAuditAction;
export type EntityType = SharedAuditEntity | CommerceAuditEntity;

export type LogAuditParams = AuditEntry<AuditAction, EntityType>;

/**
 * Le journal d'Échoppe, fermé sur son vocabulaire.
 *
 * Les vingt-sept sites d'appel ne changent pas : ils importaient déjà `logAudit` d'ici.
 */
export const logAudit = createAuditLogger<AuditAction, EntityType>();
