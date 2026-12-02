import type { EntityProjection, ReferenceRegistry } from './registry';

// Ce que le sélecteur de l'administration demande au registre : les cibles, une recherche, et le
// libellé d'identifiants déjà enregistrés. Sans base ni HTTP, comme le reste du paquet : chaque
// cible sait interroger sa table, ces fonctions ne font que l'aiguiller.

/** Le plafond d'une recherche, quel que soit ce que l'appelant demande. */
export const SEARCH_LIMIT_MAX = 100;

export type ReferenceTargetSummary = {
  name: string;
  label: string;
  /** Route déclarée, ou `null` pour les modes qui ne produisent pas d'URL depuis la seule entité. */
  route: string | null;
};

export type ReferenceLookup =
  | { outcome: 'found'; entities: EntityProjection[] }
  | { outcome: 'unknown-target' };

/** Les cibles inscrites, dans l'ordre du sélecteur. */
export function listReferenceTargets(registry: ReferenceRegistry): ReferenceTargetSummary[] {
  return registry.list().map((target) => ({
    name: target.name,
    label: target.label,
    route: target.link.mode === 'route' ? target.link.route : null,
  }));
}

/** Cherche des entités d'une cible par terme libre. Cible inconnue = issue typée, pas une exception. */
export async function searchTarget(
  registry: ReferenceRegistry,
  name: string,
  term: string,
  limit: number,
): Promise<ReferenceLookup> {
  const target = registry.get(name);
  if (!target) return { outcome: 'unknown-target' };

  return {
    outcome: 'found',
    entities: await target.search(term, Math.min(limit, SEARCH_LIMIT_MAX)),
  };
}

/** Projette des identifiants déjà stockés — sert au libellé d'une référence sélectionnée. */
export async function projectTarget(
  registry: ReferenceRegistry,
  name: string,
  ids: string[],
): Promise<ReferenceLookup> {
  const target = registry.get(name);
  if (!target) return { outcome: 'unknown-target' };
  if (ids.length === 0) return { outcome: 'found', entities: [] };

  return { outcome: 'found', entities: await target.project(ids) };
}

/**
 * Parmi ces identifiants, ceux qui désignent une entité existante de la cible `name`.
 *
 * Passe par `project()`, que chaque cible implémente déjà : le paquet n'apprend rien de sa table.
 * Une cible inconnue ne reconnaît rien — un champ lien qui la viserait n'a pu passer le registre,
 * qui refuse une cible non inscrite, mais le silence vaut refus plutôt qu'acceptation.
 */
export async function existingIds(
  registry: ReferenceRegistry,
  name: string,
  ids: readonly string[],
): Promise<ReadonlySet<string>> {
  const result = await projectTarget(registry, name, [...ids]);
  return new Set(result.outcome === 'found' ? result.entities.map((entity) => entity.id) : []);
}
