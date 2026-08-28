import { faults, type ProtectedResource, RESOURCES } from '@prisme/core';
import {
  type Action,
  type Authority,
  createPrincipalRegistry,
  getPermissionsForRole,
  getPermissionsForRoleKey,
  getSessionFromToken,
  granted,
  holds,
  isSelfOnly,
  type PermissionSet,
  type Principal,
  type PrincipalRequest,
  type SessionRole,
  type SessionUser,
} from '@repo/auth';
import { faultBody, readableCookies } from '@repo/http';
import { Elysia } from 'elysia';
import { resolveApiKey } from '../api-key/service';
import { COOKIE_NAME } from './session';

export type { PermissionSet };

/**
 * L'identité qu'un principal de Prisme projette dans le contexte des routes.
 *
 * Deux champs là où Échoppe en a trois : il n'y a pas de client dans un CMS. Ils sont toujours
 * présents, à `null` près — c'est ce qui permet à `checkPermission` de n'avoir aucune branche par
 * type de principal.
 */
export type PrismeIdentity = {
  currentUser: SessionUser | null;
  currentRole: SessionRole | null;
};

export type PrismePrincipal = Principal<PrismeIdentity>;

const ANONYMOUS: PrismeIdentity = { currentUser: null, currentRole: null };

/**
 * Les rangs qui gouvernent, par clé de rôle système.
 *
 * Le propriétaire n'y figure pas : il est reconnu par son autorité `total`, qui ne dépend d'aucun
 * rôle. `key` est immuable et portée par le code (ADR-0038) ; `name` est de l'affichage et ne doit
 * jamais servir ici.
 *
 * C'est cette donnée qui MESURE `PrismeRank` : `first_rank` y était déclaré par anticipation le
 * temps que ce fichier existe.
 */
const FIRST_RANK_ROLE_KEYS = new Set(['admin']);

/**
 * Ce rôle confère-t-il le premier rang ?
 *
 * Le rang ne se déduit PAS des permissions : un rôle sur mesure peut porter exactement les mêmes
 * droits qu'un administrateur sans être du premier rang, et c'est voulu (ADR-0047, décision 4).
 */
export function isFirstRankRoleKey(key: string | null): boolean {
  return key !== null && FIRST_RANK_ROLE_KEYS.has(key);
}

/**
 * Ce que l'Administrateur NE détient pas (ADR-0047).
 *
 * **Ce qui s'énumère est ce qu'on retire** : toute ressource future lui revient donc par défaut,
 * ce qui est exactement l'écart qui a produit cette décision — `entity:<nom>` naît après le seed,
 * et aucune liste écrite avant ne pouvait le contenir.
 *
 * Vocabulaire du PRODUIT : Prisme réserve les credentials d'envoi, là où Échoppe réserve en plus
 * ceux du paiement. Il n'a pas de paiement.
 */
const ADMINISTRATOR: Authority = {
  kind: 'except',
  // Des credentials : les lire, c'est les avoir. Ils restent au propriétaire.
  reserved: new Set<ProtectedResource>([RESOURCES.COMMUNICATION_CONFIG]),
  // Un journal d'audit qui se modifie ne vaut rien.
  readOnly: new Set<ProtectedResource>([RESOURCES.AUDIT_LOG]),
  // Chaque administrateur gère SES clés, pas celles des autres.
  ownRowsOnly: new Set<ProtectedResource>([RESOURCES.API_KEY]),
};

/**
 * L'autorité d'une session d'administration.
 *
 * Le propriétaire détient tout. Le premier rang détient tout **moins** ce qui est nommé ci-dessus.
 * Tout autre rôle n'a que ce que ses lignes accordent.
 */
async function sessionAuthority(user: SessionUser, role: SessionRole): Promise<Authority> {
  if (user.isOwner) return { kind: 'total' };
  if (role.key !== null && FIRST_RANK_ROLE_KEYS.has(role.key)) return ADMINISTRATOR;
  return granted(await getPermissionsForRole(role.id));
}

// ── Principaux de Prisme ──────────────────────────────────────────────────────────────────────
//
// L'ordre d'enregistrement est l'ordre d'essai : la clé machine d'abord (en-tête explicite), puis
// la session, l'anonyme en dernier recours. Deux résolveurs et un repli, là où Échoppe en a trois
// et un repli — `customer` est du commerce.
//
// C'est ici qu'un mode d'identité externe entrerait un jour (ADR-0051) : un résolveur de plus, et
// rien d'autre ne bougerait.

const principals = createPrincipalRegistry<PrismeIdentity>();

principals.register({
  type: 'apikey',
  async resolve({ authHeader }) {
    const apiKeyPrincipal = await resolveApiKey(authHeader);
    if (!apiKeyPrincipal) return null;
    return {
      type: 'apikey',
      // Jamais d'autorité totale : ce n'est pas un humain. Et pas de « soi » à filtrer — les
      // permissions viennent des scopes de la clé, pas d'un compte.
      authority: granted(apiKeyPrincipal.permissions),
      privileged: true,
      hasSubject: false,
      identity: ANONYMOUS,
    };
  },
});

principals.register({
  type: 'admin',
  // Seul résolveur habilité au court-circuit : le propriétaire de l'installation est un humain de
  // l'administration, et rien d'autre ne l'est.
  mayBypass: true,
  async resolve({ cookie }) {
    const token = cookie[COOKIE_NAME]?.value;
    if (!token) return null;

    const session = await getSessionFromToken(token);
    if (!session.isAuthenticated || !session.currentUser || !session.currentRole) return null;

    return {
      type: 'admin',
      authority: await sessionAuthority(session.currentUser, session.currentRole),
      privileged: true,
      hasSubject: true,
      identity: { currentUser: session.currentUser, currentRole: session.currentRole },
    };
  },
});

principals.registerFallback({
  type: 'public',
  async resolve() {
    return {
      type: 'public',
      authority: granted(await getPermissionsForRoleKey('public')),
      privileged: false,
      hasSubject: false,
      identity: ANONYMOUS,
    };
  },
});

/**
 * Le premier rang : propriétaire et administrateur.
 *
 * **Retirer un droit est un acte de gouvernance, pas un acte de domaine.** Accorder est additif et
 * se borne à ce qu'on détient ; retirer est destructeur, et son rayon d'action n'est pas borné par
 * la portée de celui qui retire. Le rang est donc le bon critère, pas la possession.
 */
export function isFirstRank(principal: PrismePrincipal): boolean {
  if (principal.authority.kind === 'total') return true;

  const key = principal.identity.currentRole?.key;
  return key !== null && key !== undefined && FIRST_RANK_ROLE_KEYS.has(key);
}

/**
 * Vrai si la requête vient d'un principal privilégié.
 *
 * Sert aux routes publiques dont la VISIBILITÉ dépend de l'appelant : un anonyme ne voit que le
 * contenu publié, l'administration voit tout — sans dupliquer l'endpoint.
 */
export async function isPrivilegedRequest(
  cookie: Record<string, { value?: unknown }>,
  authHeader?: string,
): Promise<boolean> {
  return (await getPrincipal(cookie, authHeader)).privileged;
}

/** Résout le principal de la requête via le registre. */
export async function getPrincipal(
  cookie: Record<string, { value?: unknown }>,
  authHeader?: string,
): Promise<PrismePrincipal> {
  const request: PrincipalRequest = { cookie: readableCookies(cookie), authHeader };
  return principals.resolve(request);
}

/**
 * Le principal a-t-il la permission demandée ?
 *
 * Aucune branche par type de principal, et aucune dérogation pour le propriétaire : son autorité
 * `total` répond `true` comme les autres répondent ce qu'elles savent (ADR-0047).
 */
export function checkPermission(
  principal: PrismePrincipal,
  resource: ProtectedResource,
  action: Action,
): PrismeIdentity & { allowed: boolean; selfOnly: boolean } {
  return {
    allowed: holds(principal.authority, resource, action),
    selfOnly: principal.hasSubject && isSelfOnly(principal.authority, resource),
    ...principal.identity,
  };
}

/**
 * Garde d'une ressource fixée à la déclaration de la route.
 *
 * `adminOnly` la restreint aux principaux privilégiés : nécessaire quand le rôle Public possède
 * déjà l'action — `content:read` sert le front — mais que l'endpoint doit rester à l'administration.
 * Sans lui, le bit de permission seul laisserait passer un anonyme.
 *
 * L'instance est NOMMÉE : sans nom, un plugin Elysia est ré-exécuté à chaque montage au lieu
 * d'être dédupliqué.
 */
export function permissionGuard(
  resource: ProtectedResource,
  action: Action,
  options?: { adminOnly?: boolean },
) {
  return new Elysia({
    name: `permission-${resource}-${action}${options?.adminOnly ? '-admin' : ''}`,
  }).macro({
    permission: {
      async resolve({ cookie, headers, status }) {
        const principal = await getPrincipal(cookie, headers.authorization);

        // `privileged` et `!allowed` rendent la MÊME faute : pour l'appelant, « tu n'as pas ce
        // droit » dans les deux cas. Le seuil `privileged` n'est pas un rang — il ne dit pas qui
        // gouverne mais qui est de confiance —, donc `rank_reserved` ne lui conviendrait pas.
        if (options?.adminOnly && !principal.privileged) {
          return status(403, faultBody(faults.permissionDenied(action, resource)));
        }

        const result = checkPermission(principal, resource, action);
        if (!result.allowed) {
          return status(403, faultBody(faults.permissionDenied(action, resource)));
        }

        return {
          currentUser: result.currentUser,
          currentRole: result.currentRole,
          selfOnly: result.selfOnly,
          principal,
        };
      },
    },
  });
}

/**
 * Garde d'une ressource d'ENTITÉ, dont le nom n'est connu qu'à la requête.
 *
 * `permissionGuard` fige sa ressource à la déclaration, ce qui ne peut pas marcher ici : la route
 * est générique — une seule pour toutes les entités — et c'est un choix imposé par le contrat figé
 * (ADR-0027). La ressource est donc dérivée du paramètre `:name`, à chaque requête.
 */
export function entityPermissionGuard(action: Action) {
  return new Elysia({ name: `permission-entity-${action}` }).macro({
    entityPermission: {
      async resolve({ cookie, headers, params, status }) {
        const name =
          params && typeof params === 'object' && 'name' in params ? String(params.name) : '';

        const principal = await getPrincipal(cookie, headers.authorization);

        // Écrire dans une entité est un acte d'administration : le rôle Public peut détenir
        // `canRead` pour servir le front, il ne doit pas pour autant pouvoir écrire.
        if (!principal.privileged) {
          return status(403, faultBody(faults.permissionDenied(action, `entity:${name}`)));
        }

        const result = checkPermission(principal, `entity:${name}`, action);
        if (!result.allowed) {
          return status(403, faultBody(faults.permissionDenied(action, `entity:${name}`)));
        }

        return {
          currentUser: result.currentUser,
          currentRole: result.currentRole,
          selfOnly: result.selfOnly,
          principal,
        };
      },
    },
  });
}
