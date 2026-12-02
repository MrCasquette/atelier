import { ref } from 'vue';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/fault';
import type { IdentityBody, IdentityRead } from '@/lib/identity';
import type { Result } from './usePages';

export interface CountryOption {
  id: string;
  name: string;
}

const UNREACHABLE = 'Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.';

// L'identité du site et la liste des pays qui sert à choisir celui du siège. Les deux se chargent
// ensemble : sans l'un, le formulaire ne sait pas s'afficher.
export function useSiteIdentity() {
  const identity = ref<IdentityRead | null>(null);
  const countries = ref<CountryOption[]>([]);
  const loading = ref(true);
  const loadError = ref<string | undefined>(undefined);
  const saving = ref(false);

  async function load(): Promise<void> {
    loading.value = true;
    loadError.value = undefined;
    identity.value = null;
    try {
      const [read, list] = await Promise.all([api.identity.get(), api.identity.countries.get()]);
      if (read.error) loadError.value = errorMessage(read.error, 'Les réglages n’ont pas pu être chargés.');
      else if (list.error) loadError.value = errorMessage(list.error, 'La liste des pays n’a pas pu être chargée.');
      else {
        identity.value = read.data;
        countries.value = list.data.map(({ id, name }) => ({ id, name }));
      }
    } catch {
      loadError.value = UNREACHABLE;
    }
    loading.value = false;
  }

  async function save(body: IdentityBody): Promise<Result<IdentityRead>> {
    saving.value = true;
    try {
      const { data, error } = await api.identity.put(body);
      if (error) {
        return { ok: false, message: errorMessage(error, 'Les réglages n’ont pas pu être enregistrés. Réessayez.') };
      }
      identity.value = data;
      return { ok: true, value: data };
    } catch {
      return { ok: false, message: UNREACHABLE };
    } finally {
      saving.value = false;
    }
  }

  return { identity, countries, loading, loadError, saving, load, save };
}
