import { computed, ref } from 'vue';
import { api, type ApiData } from '@/lib/api';
import { errorMessage, faultOf } from '@/lib/fault';
import { buildFolderTree, uploadRefusals } from '@/lib/media';
import type { Result } from './usePages';

export type MediaItem = ApiData<ReturnType<typeof api.media.get>>['data'][number];
export type MediaListMeta = ApiData<ReturnType<typeof api.media.get>>['meta'];
export type FolderItem = ApiData<ReturnType<typeof api.media.folders.get>>[number];

export type MediaTypeFilter = 'all' | 'images' | 'pdf';
export type MediaSort = 'date-desc' | 'date-asc' | 'name-asc' | 'name-desc' | 'size-desc' | 'size-asc';

export interface MediaQuery {
  folder: string | null;
  search: string;
  type: MediaTypeFilter;
  sort: MediaSort;
  page: number;
  /** Toute la médiathèque, sans tenir compte du dossier : ce que parcourt un sélecteur d'image. */
  everywhere?: boolean;
}

export interface MediaMetadata {
  title: string;
  alt: string | null;
  description: string | null;
  folder: string | null;
}

/** Un envoi refusé dit pourquoi, fichier par fichier ; un échec d'une autre nature, en une phrase. */
export type UploadResult = { ok: true; items: MediaItem[] } | { ok: false; messages: string[] };

const UNREACHABLE = 'Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.';
const PAGE_SIZE = 24;

const SORT_PARAMS: Record<MediaSort, { sort: 'date' | 'name' | 'size'; order: 'asc' | 'desc' }> = {
  'date-desc': { sort: 'date', order: 'desc' },
  'date-asc': { sort: 'date', order: 'asc' },
  'name-asc': { sort: 'name', order: 'asc' },
  'name-desc': { sort: 'name', order: 'desc' },
  'size-desc': { sort: 'size', order: 'desc' },
  'size-asc': { sort: 'size', order: 'asc' },
};

// La médiathèque : les dossiers, une page de fichiers, et ce qu'on leur fait.
export function useMedia() {
  const folders = ref<FolderItem[]>([]);
  const items = ref<MediaItem[]>([]);
  const meta = ref<MediaListMeta | null>(null);
  const loading = ref(true);
  const loadError = ref<string | undefined>(undefined);
  const uploading = ref(false);

  const tree = computed(() => buildFolderTree(folders.value));

  async function loadFolders(): Promise<void> {
    try {
      const { data, error } = await api.media.folders.get();
      if (error) loadError.value = errorMessage(error, 'Les dossiers n’ont pas pu être chargés.');
      else folders.value = data;
    } catch {
      loadError.value = UNREACHABLE;
    }
  }

  /**
   * Une recherche porte sur toute la médiathèque, pas sur le dossier ouvert : on cherche un fichier
   * dont on ne sait justement pas où il a été rangé.
   */
  async function loadItems(query: MediaQuery): Promise<void> {
    loading.value = true;
    loadError.value = undefined;
    const searching = query.search.trim() !== '';
    const everywhere = searching || query.everywhere === true;
    try {
      const { data, error } = await api.media.get({
        query: {
          ...(everywhere ? { all: 'true' } : {}),
          ...(searching ? { search: query.search.trim() } : {}),
          ...(!everywhere && query.folder ? { folder: query.folder } : {}),
          ...(query.type === 'all' ? {} : { type: query.type }),
          ...SORT_PARAMS[query.sort],
          page: query.page,
          limit: PAGE_SIZE,
        },
      });
      if (error) loadError.value = errorMessage(error, 'Les fichiers n’ont pas pu être chargés.');
      else {
        items.value = data.data;
        meta.value = data.meta;
      }
    } catch {
      loadError.value = UNREACHABLE;
    }
    loading.value = false;
  }

  /** Un fichier par son identifiant. `null` s'il n'existe plus : un champ peut garder un identifiant orphelin. */
  async function findOne(id: string): Promise<Result<MediaItem | null>> {
    try {
      const { data, error } = await api.media({ id }).get();
      if (!error) return { ok: true, value: data };
      if (error.status === 404) return { ok: true, value: null };
      return { ok: false, message: errorMessage(error, 'Le fichier n’a pas pu être chargé.') };
    } catch {
      return { ok: false, message: UNREACHABLE };
    }
  }

  /** Les fichiers envoyés, tels que le serveur les a enregistrés : un sélecteur choisit le premier. */
  async function upload(files: File[], folder: string | null): Promise<UploadResult> {
    uploading.value = true;
    try {
      const { data, error } = await api.media.upload.post({
        file: files.length === 1 && files[0] ? files[0] : files,
        ...(folder ? { folder } : {}),
      });
      if (!error) return { ok: true, items: Array.isArray(data) ? data : [data] };
      const fault = faultOf(error);
      if (fault?.code === 'validation_failed') {
        const messages = uploadRefusals(files.map((file) => file.name), fault.details);
        if (messages.length > 0) return { ok: false, messages };
      }
      return { ok: false, messages: [errorMessage(error, 'Les fichiers n’ont pas pu être envoyés. Réessayez.')] };
    } catch {
      return { ok: false, messages: [UNREACHABLE] };
    } finally {
      uploading.value = false;
    }
  }

  async function updateMetadata(id: string, metadata: MediaMetadata): Promise<Result<MediaItem>> {
    try {
      const { data, error } = await api.media({ id }).put({
        title: metadata.title,
        alt: metadata.alt ?? '',
        description: metadata.description ?? '',
        folder: metadata.folder,
      });
      if (error) return { ok: false, message: errorMessage(error, 'Le fichier n’a pas pu être enregistré. Réessayez.') };
      items.value = items.value.map((item) => (item.id === id ? data : item));
      return { ok: true, value: data };
    } catch {
      return { ok: false, message: UNREACHABLE };
    }
  }

  /** Supprime ce qui est libre ; ce qu'une page affiche est gardé, et compté à part. */
  async function removeMany(ids: string[]): Promise<Result<{ deleted: number; kept: number }>> {
    try {
      const { data, error } = await api.media.batch.delete({ ids });
      if (error) return { ok: false, message: errorMessage(error, 'Les fichiers n’ont pas pu être supprimés. Réessayez.') };
      return { ok: true, value: { deleted: data.count, kept: data.inUse.length } };
    } catch {
      return { ok: false, message: UNREACHABLE };
    }
  }

  async function moveMany(ids: string[], folder: string | null): Promise<Result<number>> {
    try {
      const { data, error } = await api.media.batch.move.put({ ids, folder });
      if (error) return { ok: false, message: errorMessage(error, 'Les fichiers n’ont pas pu être déplacés. Réessayez.') };
      return { ok: true, value: data.count };
    } catch {
      return { ok: false, message: UNREACHABLE };
    }
  }

  async function saveFolder(input: { id?: string; name: string; parent: string | null }): Promise<Result<FolderItem>> {
    try {
      const body = { name: input.name, parent: input.parent };
      const { data, error } = input.id
        ? await api.media.folders({ id: input.id }).put(body)
        : await api.media.folders.post(body);
      if (error) return { ok: false, message: errorMessage(error, 'Le dossier n’a pas pu être enregistré. Réessayez.') };
      await loadFolders();
      return { ok: true, value: data };
    } catch {
      return { ok: false, message: UNREACHABLE };
    }
  }

  async function removeFolder(id: string): Promise<Result<null>> {
    try {
      const { error } = await api.media.folders({ id }).delete();
      if (error) return { ok: false, message: errorMessage(error, 'Le dossier n’a pas pu être supprimé. Réessayez.') };
      await loadFolders();
      return { ok: true, value: null };
    } catch {
      return { ok: false, message: UNREACHABLE };
    }
  }

  return {
    folders,
    tree,
    items,
    meta,
    loading,
    loadError,
    uploading,
    loadFolders,
    loadItems,
    findOne,
    upload,
    updateMetadata,
    removeMany,
    moveMany,
    saveFolder,
    removeFolder,
  };
}
