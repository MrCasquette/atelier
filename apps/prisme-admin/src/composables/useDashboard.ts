import { ref } from 'vue';
import { api, type ApiData } from '@/lib/api';
import { errorMessage } from '@/lib/fault';

export type Dashboard = ApiData<ReturnType<typeof api.dashboard.get>>;

const UNREACHABLE = 'Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.';

// L'accueil de l'administration, en lecture : relu à chaque ouverture, sans cache à invalider.
export function useDashboard() {
  const dashboard = ref<Dashboard | null>(null);
  const loading = ref(true);
  const loadError = ref<string | undefined>(undefined);

  async function load(): Promise<void> {
    loading.value = true;
    loadError.value = undefined;
    try {
      const { data, error } = await api.dashboard.get();
      if (error) loadError.value = errorMessage(error, 'L’accueil n’a pas pu être chargé.');
      else dashboard.value = data;
    } catch {
      loadError.value = UNREACHABLE;
    }
    loading.value = false;
  }

  return { dashboard, loading, loadError, load };
}
