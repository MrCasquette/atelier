import { db } from '@repo/db';
import { auditLog } from './schema';

// Le journal d'audit : ce qui s'est produit, et par qui.
//
// La TABLE vivait déjà ici ; l'écriture, elle, est restée dans l'application d'Échoppe par ordre
// d'écriture — c'est le motif qu'ADR-0058 nomme, et il a coûté : la connexion de Prisme ne
// journalisait rien alors que sa table l'attendait.
//
// Le vocabulaire d'actions SE COMPOSE, exactement comme le contrat de faute (ADR-0070) et le
// vocabulaire RBAC : le socle porte ce qui vaut pour tous — comptes, rôles, médias, identité du
// site —, le produit unit les siennes. Mesuré le 2026-08-28 : sur quarante-neuf actions d'Échoppe,
// vingt-deux sont partagées et vingt-sept sont marchandes.
//
// Et l'écriture passe par une FABRIQUE, jamais par une fonction générique libre
// ([ADR-0072](../../../docs-internal/decisions/ADR-0072-un-vocabulaire-se-ferme-a-la-fabrique.md)) :
// un paramètre de type qui apparaît dans un argument s'infère depuis cet argument, donc ne ferme
// rien. `logAudit({ action: 'nawak' })` compilerait.

/**
 * Les actions qu'un produit journalise, quel qu'il soit.
 *
 * Ni catalogue, ni commande, ni paiement : ce sont des actes d'administration et de contenu, que
 * possède tout produit bâti sur ce socle.
 */
export type SharedAuditAction =
  // Comptes
  | 'user.create'
  | 'user.update'
  | 'user.delete'
  | 'user.login'
  | 'user.logout'
  /**
   * Invitation et déblocage (ADR-0048). Les variantes `_link_shown` disent que le lien est passé
   * par CELUI QUI INVITE, faute de fournisseur d'envoi : c'est le seul moment où quelqu'un d'autre
   * que le destinataire a pu le voir, et ça doit rester lisible après coup.
   */
  | 'user.invite'
  | 'user.invite_link_shown'
  | 'user.password_reset'
  | 'user.password_reset_link_shown'
  | 'user.password_set'
  /**
   * Sans retour pour celui qui le fait, et seul le nouveau propriétaire peut le rendre : c'est
   * exactement ce qu'un journal d'audit existe pour retenir (ADR-0047, décision 6).
   */
  | 'user.ownership_transfer'
  // Rôles et permissions
  | 'role.create'
  | 'role.update'
  | 'role.delete'
  | 'permission.update'
  // Médias
  | 'media.upload'
  | 'media.update'
  | 'media.delete'
  | 'folder.create'
  | 'folder.update'
  | 'folder.delete'
  // Identité du site
  | 'identity.update';

/** Les types d'entité que ces actions désignent. */
export type SharedAuditEntity =
  | 'user'
  | 'role'
  | 'permission'
  | 'media'
  | 'folder'
  | 'identity';

/** Ce qu'une entrée de journal porte, fermé sur le vocabulaire d'un produit. */
export type AuditEntry<A extends string, E extends string> = {
  userId?: string;
  action: A;
  entityType?: E;
  entityId?: string;
  data?: Record<string, unknown>;
  ipAddress?: string;
};

/**
 * Le journal d'un produit, fermé sur son vocabulaire.
 *
 * Sans argument à l'exécution : `A` et `E` sont des vocabulaires, donc des types, dont rien ne
 * subsiste. C'est le geste de `createFaults` et de `createPrincipalRegistry`.
 */
export function createAuditLogger<A extends string, E extends string>() {
  /**
   * Enregistre une action. **Ne lève jamais** : un journal qui fait échouer l'opération qu'il
   * observe transforme une trace manquante en panne.
   */
  return async function logAudit(entry: AuditEntry<A, E>): Promise<void> {
    try {
      await db.insert(auditLog).values({
        user: entry.userId ?? null,
        action: entry.action,
        entityType: entry.entityType ?? null,
        entityId: entry.entityId ?? null,
        data: entry.data ?? null,
        ipAddress: entry.ipAddress ?? null,
      });
    } catch (error) {
      console.error('[Audit] Failed to log action:', entry.action, error);
    }
  };
}

/**
 * L'IP de l'appelant : en-têtes de proxy d'abord, socket ensuite.
 *
 * Aucun vocabulaire de produit ici — c'est du transport, et les deux produits sont derrière le
 * même genre de proxy.
 */
export function getClientIp(
  headers: Headers,
  server?: { requestIP?: (req: Request) => { address: string } | null },
  request?: Request,
): string | undefined {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]?.trim();

  const realIp = headers.get('x-real-ip');
  if (realIp) return realIp;

  if (server?.requestIP && request) {
    const ip = server.requestIP(request)?.address;
    if (ip) return ip;
  }

  return undefined;
}
