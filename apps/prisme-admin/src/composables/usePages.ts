import { ref } from 'vue';
import { api, type ApiData } from '@/lib/api';
import { errorMessage } from '@/lib/fault';

export type PageListItem = ApiData<ReturnType<typeof api.content.pages.get>>[number];
export type PageStatus = PageListItem['status'];
export type Result<T> = { ok: true; value: T } | { ok: false; message: string };

export interface NewPage {
  title: string;
  slug: string;
  status: PageStatus;
}

const UNREACHABLE = 'Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.';

export function usePages() {
  const pages = ref<PageListItem[]>([]);
  const loading = ref(true);
  const loadError = ref<string | undefined>(undefined);
  const saving = ref(false);

  async function load(): Promise<void> {
    loading.value = true;
    loadError.value = undefined;
    try {
      const { data, error } = await api.content.pages.get();
      if (error) loadError.value = errorMessage(error, 'Les pages n’ont pas pu être chargées.');
      else pages.value = data;
    } catch {
      loadError.value = UNREACHABLE;
    }
    loading.value = false;
  }

  async function create(input: NewPage): Promise<Result<PageListItem>> {
    saving.value = true;
    try {
      const { data, error } = await api.content.pages.post(input);
      if (error) return { ok: false, message: errorMessage(error, 'La page n’a pas pu être créée. Réessayez.') };
      return { ok: true, value: data };
    } catch {
      return { ok: false, message: UNREACHABLE };
    } finally {
      saving.value = false;
    }
  }

  async function remove(id: string): Promise<Result<null>> {
    try {
      const { error } = await api.content.pages({ id }).delete();
      if (error) return { ok: false, message: errorMessage(error, 'La page n’a pas pu être supprimée. Réessayez.') };
      return { ok: true, value: null };
    } catch {
      return { ok: false, message: UNREACHABLE };
    }
  }

  return { pages, loading, loadError, saving, load, create, remove };
}
