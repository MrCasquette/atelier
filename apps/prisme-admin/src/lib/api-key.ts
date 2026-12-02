// Ce que l'écran des clés d'API sait des portées et des dates. Pur : aucun appel, aucun composant.

const RESOURCE_LABELS: Record<string, string> = {
  content: 'Contenu (pages, menus)',
  media: 'Médias',
  schema: 'Structure du contenu',
  country: 'Pays',
  identity: 'Identité du site',
  user: 'Utilisateurs',
  role: 'Rôles',
  permission: 'Permissions',
  audit_log: 'Journal d’audit',
  communication_config: 'Envoi d’e-mails',
};

const ENTITY_PREFIX = 'entity:';

export type ScopeAction = 'read' | 'write';

export interface ParsedScope {
  action: ScopeAction;
  resource: string;
}

/** Découpe `write:entity:article` sur le PREMIER `:` : la ressource peut en contenir un. */
export function parseScope(scope: string): ParsedScope | null {
  const separator = scope.indexOf(':');
  const action = scope.slice(0, separator);
  const resource = scope.slice(separator + 1);
  if ((action !== 'read' && action !== 'write') || !resource) return null;
  return { action, resource };
}

/**
 * Le nom d'une ressource, en français. Le catalogue est partiel, comme celui des fautes : une
 * ressource qu'il ne connaît pas encore (une entité déclarée, ou née après cet écran) s'affiche sous
 * son nom d'origine, jamais masquée.
 */
export function resourceLabel(resource: string): string {
  if (resource.startsWith(ENTITY_PREFIX)) return `Entité « ${resource.slice(ENTITY_PREFIX.length)} »`;
  return RESOURCE_LABELS[resource] ?? resource;
}

const ACTION_LABELS: Record<ScopeAction, string> = { read: 'Lecture', write: 'Écriture' };

export function actionLabel(action: ScopeAction): string {
  return ACTION_LABELS[action];
}

/** « Lecture · Médias » : la portée en mots, pour la liste. Une portée illisible reste telle quelle. */
export function scopeLabel(scope: string): string {
  const parsed = parseScope(scope);
  return parsed ? `${actionLabel(parsed.action)} · ${resourceLabel(parsed.resource)}` : scope;
}

export interface ScopeRow {
  resource: string;
  label: string;
  read?: string;
  write?: string;
}

/** Les portées offertes, regroupées par ressource : une ligne, deux cases au plus. */
export function groupScopes(scopes: readonly string[]): ScopeRow[] {
  const rows = new Map<string, ScopeRow>();
  for (const scope of scopes) {
    const parsed = parseScope(scope);
    if (!parsed) continue;
    const row = rows.get(parsed.resource) ?? { resource: parsed.resource, label: resourceLabel(parsed.resource) };
    row[parsed.action] = scope;
    rows.set(parsed.resource, row);
  }
  return [...rows.values()];
}

/**
 * Le jour choisi (`2026-12-31`) devient la fin de ce jour, à l'heure de la personne : une clé qui
 * « expire le 31 » sert encore le 31. Vide : la clé n'expire pas.
 */
export function expiryToIso(day: string): string | null {
  if (!day) return null;
  const end = new Date(`${day}T23:59:59`);
  return Number.isNaN(end.getTime()) ? null : end.toISOString();
}

export function isExpired(date: Date | string | null, now: Date = new Date()): boolean {
  return date !== null && new Date(date) < now;
}
