import { createHash, randomBytes } from 'node:crypto';
import { db, eq } from '@repo/db';
import type { PermissionSet } from './principal';
import { apiKey } from './schema';

// Les clés d'API machine : authentification non interactive, par `Authorization: Bearer <préfixe>…`.
//
// La TABLE vivait déjà ici ; le service était resté dans l'application d'Échoppe par ordre
// d'écriture. Sur ses cent trente lignes, trois seulement lui appartenaient — le vocabulaire RBAC
// et le préfixe de clé. C'est le motif d'ADR-0058, et il n'a aucune raison de survivre : une clé
// machine n'est pas du commerce, et elle est plus centrale à un CMS headless qu'à une boutique.
//
// Modèle : une clé porte des SCOPES (`read:<ressource>` / `write:<ressource>`) choisis à la
// création, ancrés sur le vocabulaire RBAC du produit — aucun vocabulaire parallèle. À la
// résolution, les scopes sont dérivés en `PermissionSet` par ressource, exactement comme les
// permissions d'un rôle : les gardes existantes marchent sans changement.
//
// FABRIQUE, comme partout où un vocabulaire se ferme (ADR-0072) : le préfixe et la liste des
// ressources se fixent une fois, au moment où le produit se dote de ses clés.

/**
 * Ce qu'un scope peut viser.
 *
 * `api_key` est EXCLU : une clé ne peut jamais être scopée sur les clés — ni gérer d'autres clés,
 * ni elle-même. Garanti par construction : sans le scope, elle n'obtient jamais la permission.
 *
 * L'espace `entity:` reste ouvert, comme sur `ProtectedResource` (ADR-0038) : une entité est
 * déclarée APRÈS la compilation, donc aucune union fermée ne peut la nommer.
 */
export type ScopableResource<R extends string> = Exclude<R, 'api_key'> | `entity:${string}`;

/** Le vocabulaire de scopes d'un produit, dérivé de son vocabulaire RBAC. */
export type ApiKeyScope<R extends string> =
  | `read:${ScopableResource<R>}`
  | `write:${ScopableResource<R>}`;

/** Ce qu'une clé résolue apporte à la requête. */
export type ApiKeyPrincipal = {
  keyId: string;
  scopes: string[];
  permissions: Map<string, PermissionSet>;
};

/**
 * Scopes → permissions RBAC.
 *
 * `write` vaut create + update + delete (composite, façon lecture/écriture de GitHub). Le détail
 * granulaire reste possible via le RBAC des rôles humains ; les clés machine restent simples.
 *
 * Hors de la fabrique : cette conversion ne dépend d'aucun vocabulaire, seulement de la grammaire
 * `action:ressource`.
 */
export function permissionsFromScopes(scopes: string[]): Map<string, PermissionSet> {
  const permissions = new Map<string, PermissionSet>();

  const ensure = (resource: string): PermissionSet => {
    const existing = permissions.get(resource);
    if (existing) return existing;
    const created: PermissionSet = {
      canCreate: false,
      canRead: false,
      canUpdate: false,
      canDelete: false,
      selfOnly: false,
    };
    permissions.set(resource, created);
    return created;
  };

  for (const scope of scopes) {
    // Découpe sur le PREMIER `:` seulement : une ressource peut en contenir
    // (`write:entity:article`). Un `split(':')` naïf en ferait `entity`, et la clé obtiendrait des
    // droits sur une ressource qui n'existe pas — ou pire, sur la mauvaise.
    const separator = scope.indexOf(':');
    if (separator < 0) continue;
    const action = scope.slice(0, separator);
    const resource = scope.slice(separator + 1);
    if (!resource) continue;

    const permission = ensure(resource);
    if (action === 'read') {
      permission.canRead = true;
    } else if (action === 'write') {
      permission.canCreate = true;
      permission.canUpdate = true;
      permission.canDelete = true;
    }
  }

  return permissions;
}

/** L'empreinte d'une clé. La base ne garde jamais autre chose. */
export const hashApiKey = (plaintext: string): string =>
  createHash('sha256').update(plaintext).digest('hex');

/** Ce que le produit apporte : son préfixe de clé, et son vocabulaire de ressources. */
export type ApiKeyConfig<R extends string> = {
  /**
   * Le préfixe des clés en clair — `eck_`, `prk_`. Il rend une clé reconnaissable dans un log ou
   * un scanner de secrets, et il DISTINGUE les produits : une clé d'un produit ne doit pas
   * ressembler à celle d'un autre.
   */
  readonly prefix: string;
  /** Le vocabulaire RBAC du produit, d'où les scopes sont dérivés — jamais une liste parallèle. */
  readonly resources: readonly R[];
};

/** Échappe ce qui, dans un préfixe, aurait un sens en expression régulière. */
const escapeForRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function createApiKeyService<R extends string>(config: ApiKeyConfig<R>) {
  const bearerPattern = new RegExp(`^Bearer\\s+(${escapeForRegExp(config.prefix)}[A-Za-z0-9_-]+)$`);

  /** Le vocabulaire de scopes, en valeurs. Figé à la compilation, comme `resources`. */
  const SCOPES: string[] = config.resources
    .filter((resource) => resource !== 'api_key')
    .flatMap((resource) => [`read:${resource}`, `write:${resource}`]);

  const isValidScope = (scope: string): boolean => SCOPES.includes(scope);

  return {
    SCOPES,
    isValidScope,

    /**
     * Le vocabulaire ÉLARGI aux entités déclarées (ADR-0038).
     *
     * `SCOPES` est figé à la compilation, alors qu'une entité est déclarée après : une clé de CI
     * qui doit écrire des articles a besoin de `write:entity:article`, que la liste statique ne
     * connaîtra jamais. Les noms viennent du registre — passés en argument plutôt que lus ici,
     * pour que ce module reste sans opinion sur ce qui existe.
     */
    isValidScopeFor(scope: string, entityNames: string[]): boolean {
      if (isValidScope(scope)) return true;

      // Découpe sur le PREMIER `:` : la ressource en contient un (`write:entity:article`).
      const separator = scope.indexOf(':');
      const action = scope.slice(0, separator);
      const resource = scope.slice(separator + 1);
      if (action !== 'read' && action !== 'write') return false;

      return entityNames.some((name) => resource === `entity:${name}`);
    },

    hashApiKey,

    generateApiKey(): { plaintext: string; hash: string } {
      const plaintext = config.prefix + randomBytes(32).toString('base64url');
      return { plaintext, hash: hashApiKey(plaintext) };
    },

    permissionsFromScopes,

    /** Résout une clé depuis l'en-tête `Authorization`, ou rend `null`. */
    async resolveApiKey(authHeader: string | undefined): Promise<ApiKeyPrincipal | null> {
      if (!authHeader) return null;

      const match = authHeader.match(bearerPattern);
      const plaintext = match?.[1];
      if (!plaintext) return null;

      const [row] = await db.select().from(apiKey).where(eq(apiKey.hash, hashApiKey(plaintext)));
      if (!row) return null;
      if (row.expiresAt && row.expiresAt.getTime() < Date.now()) return null;

      // Trace d'usage : les clés machine sont de faible volume, un write par appel est acceptable.
      await db.update(apiKey).set({ lastUsedAt: new Date() }).where(eq(apiKey.id, row.id));

      return {
        keyId: row.id,
        scopes: row.scopes,
        permissions: permissionsFromScopes(row.scopes),
      };
    },
  };
}
