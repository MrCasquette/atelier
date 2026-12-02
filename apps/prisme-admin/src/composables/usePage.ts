import { ref } from 'vue';
import { api, type ApiData } from '@/lib/api';
import { errorMessage, faultOf } from '@/lib/fault';
import type { SectionInput, ServerIssue } from '@/lib/sections';
import type { PageStatus, Result } from './usePages';

export type PageDetail = ApiData<ReturnType<ReturnType<typeof api.content.pages>['get']>>;

/** Les réglages d'une page, tels que le formulaire les édite : le vide s'écrit `null` pour le serveur. */
export interface PageSettings {
  title: string;
  slug: string;
  seoTitle: string | null;
  seoDescription: string | null;
  status: PageStatus;
}

export type SectionsResult =
  | { ok: true }
  | { ok: false; message: string; issues: ServerIssue[] };

const UNREACHABLE = 'Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.';

// Une page, en lecture et en modification. Les sections s'y ajouteront : le détail les porte déjà.
export function usePage(id: () => string) {
  const page = ref<PageDetail | null>(null);
  const loading = ref(true);
  const loadError = ref<string | undefined>(undefined);
  const saving = ref(false);

  async function load(): Promise<void> {
    loading.value = true;
    loadError.value = undefined;
    page.value = null;
    try {
      const { data, error } = await api.content.pages({ id: id() }).get();
      if (error) loadError.value = errorMessage(error, 'La page n’a pas pu être chargée.');
      else page.value = data;
    } catch {
      loadError.value = UNREACHABLE;
    }
    loading.value = false;
  }

  async function saveSettings(settings: PageSettings): Promise<Result<PageDetail>> {
    saving.value = true;
    try {
      const { data, error } = await api.content.pages({ id: id() }).patch(settings);
      if (error) return { ok: false, message: errorMessage(error, 'La page n’a pas pu être enregistrée. Réessayez.') };
      page.value = data;
      return { ok: true, value: data };
    } catch {
      return { ok: false, message: UNREACHABLE };
    } finally {
      saving.value = false;
    }
  }

  const savingSections = ref(false);

  /** Remplace toutes les sections. Un refus de validation rend ses raisons, rangées par champ. */
  async function saveSections(inputs: SectionInput[]): Promise<SectionsResult> {
    savingSections.value = true;
    try {
      const { error } = await api.content.pages({ id: id() }).sections.put(inputs);
      if (!error) return { ok: true };
      const fault = faultOf(error);
      if (fault?.code === 'validation_failed') {
        return {
          ok: false,
          message: 'Certaines sections ne sont pas valides. Les champs concernés sont signalés.',
          issues: fault.details,
        };
      }
      return {
        ok: false,
        message: errorMessage(error, 'Les sections n’ont pas pu être enregistrées. Réessayez.'),
        issues: [],
      };
    } catch {
      return { ok: false, message: UNREACHABLE, issues: [] };
    } finally {
      savingSections.value = false;
    }
  }

  return { page, loading, loadError, saving, savingSections, load, saveSettings, saveSections };
}
