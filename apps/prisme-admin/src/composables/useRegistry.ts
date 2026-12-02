import { computed, ref } from 'vue';
import { api } from '@/lib/api';
import { entriesOf, type Registry } from '@/lib/blocks';
import { errorMessage } from '@/lib/fault';

const UNREACHABLE = 'Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.';

// Le registre des définitions de blocs, en lecture. Il ne change que quand le développeur pousse
// ses définitions : on le relit à l'ouverture de l'écran, sans cache à invalider.
export function useRegistry() {
  const registry = ref<Registry | null>(null);
  const loading = ref(true);
  const loadError = ref<string | undefined>(undefined);

  const sections = computed(() => (registry.value ? entriesOf(registry.value.sections) : []));
  const components = computed(() => (registry.value ? entriesOf(registry.value.components) : []));

  async function load(): Promise<void> {
    loading.value = true;
    loadError.value = undefined;
    try {
      const { data, error } = await api.content.registry.get();
      if (error) loadError.value = errorMessage(error, 'Les blocs n’ont pas pu être chargés.');
      else registry.value = data;
    } catch {
      loadError.value = UNREACHABLE;
    }
    loading.value = false;
  }

  return { registry, sections, components, loading, loadError, load };
}
