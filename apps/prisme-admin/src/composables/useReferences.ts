import { api, type ApiData } from '@/lib/api';
import { errorMessage } from '@/lib/fault';
import type { Result } from './usePages';

export type ReferenceTarget = ApiData<ReturnType<(typeof api.content)['reference-targets']['get']>>[number];
export type ReferenceEntity = ApiData<
  ReturnType<ReturnType<(typeof api.content)['reference-targets']>['options']['get']>
>[number];

const UNREACHABLE = 'Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.';
const SEARCH_LIMIT = 20;

// Les cibles ne changent qu'avec le registre du produit : demandées une fois par session de
// l'administration, et redemandées seulement si la première demande a échoué.
let targetsOnce: Promise<Result<ReferenceTarget[]>> | undefined;

// Ce que le champ lien demande au serveur : les cibles (pour les nommer), une recherche, et ce que
// désigne un identifiant déjà enregistré.
export function useReferences() {
  const targets = api.content['reference-targets'];

  function listTargets(): Promise<Result<ReferenceTarget[]>> {
    targetsOnce ??= fetchTargets().then((result) => {
      if (!result.ok) targetsOnce = undefined;
      return result;
    });
    return targetsOnce;
  }

  async function fetchTargets(): Promise<Result<ReferenceTarget[]>> {
    try {
      const { data, error } = await targets.get();
      if (error) return { ok: false, message: errorMessage(error, 'Les cibles de lien n’ont pas pu être chargées.') };
      return { ok: true, value: data };
    } catch {
      return { ok: false, message: UNREACHABLE };
    }
  }

  async function search(target: string, term: string): Promise<Result<ReferenceEntity[]>> {
    try {
      const { data, error } = await targets({ name: target }).options.get({
        query: { search: term.trim(), limit: SEARCH_LIMIT },
      });
      if (error) return { ok: false, message: errorMessage(error, 'La recherche n’a pas abouti. Réessayez.') };
      return { ok: true, value: data };
    } catch {
      return { ok: false, message: UNREACHABLE };
    }
  }

  /** Ce que désigne un identifiant enregistré. `null` s'il ne désigne plus rien. */
  async function findOne(target: string, id: string): Promise<Result<ReferenceEntity | null>> {
    try {
      const { data, error } = await targets({ name: target }).entities.get({ query: { ids: id } });
      if (error) return { ok: false, message: errorMessage(error, 'Le lien n’a pas pu être chargé.') };
      return { ok: true, value: data.find((entity) => entity.id === id) ?? null };
    } catch {
      return { ok: false, message: UNREACHABLE };
    }
  }

  return { listTargets, search, findOne };
}
