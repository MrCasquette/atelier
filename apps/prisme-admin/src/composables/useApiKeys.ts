import { ref } from 'vue';
import { api, type ApiData } from '@/lib/api';
import { parseScope } from '@/lib/api-key';
import { errorMessage } from '@/lib/fault';

export type ApiKey = ApiData<ReturnType<(typeof api)['api-keys']['get']>>[number];
/** La clé fraîchement créée : seule réponse qui porte le secret en clair, une seule fois. */
export type CreatedApiKey = ApiData<ReturnType<(typeof api)['api-keys']['post']>>;

export type Result<T> = { ok: true; value: T } | { ok: false; message: string };

export interface NewApiKey {
  name: string;
  scopes: string[];
  /** Date-heure ISO, ou `null` : la clé n'expire pas. */
  expiresAt: string | null;
}

const UNREACHABLE = 'Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.';

// Le contrat type `scopes` en union littérale ; les cases cochées viennent d'une liste du serveur, donc
// de simples chaînes. Un garde les réduit à la grammaire `action:ressource` plutôt qu'un cast ; le
// serveur reste juge du vocabulaire et de ce qu'on peut déléguer.
type Scope = Parameters<(typeof api)['api-keys']['post']>[0]['scopes'][number];
const isScope = (value: string): value is Scope => parseScope(value) !== null;

export function useApiKeys() {
  const keys = ref<ApiKey[]>([]);
  const scopes = ref<string[]>([]);
  const loading = ref(true);
  const loadError = ref<string | undefined>(undefined);
  const saving = ref(false);

  /** Charge la liste et les portées offertes. `loadError` dit pourquoi, quand l'une des deux manque. */
  async function load(): Promise<void> {
    loading.value = true;
    loadError.value = undefined;
    try {
      const [list, offered] = await Promise.all([api['api-keys'].get(), api['api-keys'].scopes.get()]);
      if (list.error) {
        loadError.value = errorMessage(list.error, 'Les clés n’ont pas pu être chargées.');
      } else if (offered.error) {
        loadError.value = errorMessage(offered.error, 'Les portées n’ont pas pu être chargées.');
      } else {
        keys.value = list.data;
        scopes.value = offered.data;
      }
    } catch {
      loadError.value = UNREACHABLE;
    }
    loading.value = false;
  }

  async function create(form: NewApiKey): Promise<Result<CreatedApiKey>> {
    saving.value = true;
    try {
      const { data, error } = await api['api-keys'].post({
        name: form.name,
        scopes: form.scopes.filter(isScope),
        expiresAt: form.expiresAt,
      });
      if (error) return { ok: false, message: errorMessage(error, 'La clé n’a pas pu être créée. Réessayez.') };
      return { ok: true, value: data };
    } catch {
      return { ok: false, message: UNREACHABLE };
    } finally {
      saving.value = false;
    }
  }

  async function revoke(id: string): Promise<Result<null>> {
    try {
      const { error } = await api['api-keys']({ id }).delete();
      if (error) return { ok: false, message: errorMessage(error, 'La clé n’a pas pu être révoquée. Réessayez.') };
      return { ok: true, value: null };
    } catch {
      return { ok: false, message: UNREACHABLE };
    }
  }

  return { keys, scopes, loading, loadError, saving, load, create, revoke };
}
