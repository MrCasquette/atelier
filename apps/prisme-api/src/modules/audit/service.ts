import {
  type AuditEntry,
  createAuditLogger,
  type SharedAuditAction,
  type SharedAuditEntity,
} from '@repo/auth';

export { getClientIp } from '@repo/auth';

// Le journal de Prisme : exactement ce que le socle connaît.
//
// Aucune action propre à joindre — Prisme n'a pas de domaine hors du contenu, comme pour son
// contrat de faute. C'est le cas SIMPLE de la composition : composer, ici, c'est n'ajouter rien, et
// le dire explicitement vaut mieux que de le sous-entendre.
//
// Le jour où le config-as-code aura ses propres actes à retenir — un déploiement refusé, une reprise
// après échec —, ils s'uniront ici, et le socle n'aura pas à les connaître.

export type AuditAction = SharedAuditAction;
export type EntityType = SharedAuditEntity;
export type LogAuditParams = AuditEntry<AuditAction, EntityType>;

export const logAudit = createAuditLogger<AuditAction, EntityType>();
