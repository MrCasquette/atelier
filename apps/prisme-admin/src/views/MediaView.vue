<script setup lang="ts">
import Alert from '@repo/ui/components/atoms/Alert.vue';
import Button from '@repo/ui/components/atoms/Button.vue';
import Input from '@repo/ui/components/atoms/Input.vue';
import Select from '@repo/ui/components/atoms/Select.vue';
import Spinner from '@repo/ui/components/atoms/Spinner.vue';
import EmptyState from '@repo/ui/components/molecules/EmptyState.vue';
import FormField from '@repo/ui/components/molecules/FormField.vue';
import Modal from '@repo/ui/components/molecules/Modal.vue';
import PageHeader from '@repo/ui/components/molecules/PageHeader.vue';
import ConfirmDialog from '@repo/ui/components/organisms/ConfirmDialog.vue';
import { useToasts } from '@repo/ui/composables/useToasts';
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import FolderDialog from '@/components/organisms/FolderDialog.vue';
import FolderTree from '@/components/organisms/FolderTree.vue';
import MediaDetailDialog from '@/components/organisms/MediaDetailDialog.vue';
import MediaGrid from '@/components/organisms/MediaGrid.vue';
import {
  type MediaItem,
  type MediaMetadata,
  type MediaQuery,
  type MediaSort,
  type MediaTypeFilter,
  useMedia,
} from '@/composables/useMedia';
import { ACCEPTED_TYPES, folderChoices, folderPath, MAX_UPLOAD_MEGABYTES } from '@/lib/media';

const toast = useToasts();
const media = useMedia();

// ── Ce qu'on regarde ──────────────────────────────────────────────────────────────────────────
const query = reactive<MediaQuery>({ folder: null, search: '', type: 'all', sort: 'date-desc', page: 1 });

const TYPE_OPTIONS: { value: MediaTypeFilter; label: string }[] = [
  { value: 'all', label: 'Tous les fichiers' },
  { value: 'images', label: 'Images' },
  { value: 'pdf', label: 'PDF' },
];
const SORT_OPTIONS: { value: MediaSort; label: string }[] = [
  { value: 'date-desc', label: 'Les plus récents' },
  { value: 'date-asc', label: 'Les plus anciens' },
  { value: 'name-asc', label: 'Nom, de A à Z' },
  { value: 'name-desc', label: 'Nom, de Z à A' },
  { value: 'size-desc', label: 'Les plus lourds' },
  { value: 'size-asc', label: 'Les plus légers' },
];

const isType = (value: string | undefined): value is MediaTypeFilter => TYPE_OPTIONS.some((o) => o.value === value);
const isSort = (value: string | undefined): value is MediaSort => SORT_OPTIONS.some((o) => o.value === value);

const currentFolder = computed(() => media.folders.value.find((folder) => folder.id === query.folder) ?? null);
const path = computed(() => folderPath(media.folders.value, query.folder));
const searching = computed(() => query.search.trim() !== '');
const heading = computed(() =>
  searching.value ? `Résultats pour « ${query.search.trim()} »` : (currentFolder.value?.name ?? 'Racine'),
);

// ── Sélection ─────────────────────────────────────────────────────────────────────────────────
const selected = ref(new Set<string>());

function toggle(id: string, on: boolean): void {
  const next = new Set(selected.value);
  if (on) next.add(id);
  else next.delete(id);
  selected.value = next;
}

function clearSelection(): void {
  selected.value = new Set();
}

// ── Chargement ────────────────────────────────────────────────────────────────────────────────
async function reload(): Promise<void> {
  clearSelection();
  await media.loadItems(query);
}

// Une recherche ne part qu'après une pause dans la frappe : sinon une requête par touche.
const SEARCH_DELAY_MS = 300;
let searchTimer: ReturnType<typeof setTimeout> | undefined;
watch(
  () => query.search,
  () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      query.page = 1;
      void reload();
    }, SEARCH_DELAY_MS);
  },
);
watch(() => [query.folder, query.type, query.sort], () => {
  query.page = 1;
  void reload();
});
watch(() => query.page, () => void reload());

onMounted(async () => {
  await Promise.all([media.loadFolders(), media.loadItems(query)]);
});
onBeforeUnmount(() => clearTimeout(searchTimer));

function openFolder(id: string | null): void {
  query.search = '';
  query.folder = id;
}

// ── Envoi ─────────────────────────────────────────────────────────────────────────────────────
const fileInput = ref<HTMLInputElement | null>(null);
const refusals = ref<string[]>([]);
const dragging = ref(false);

async function send(list: FileList | null | undefined): Promise<void> {
  const files = list ? [...list] : [];
  if (files.length === 0) return;
  refusals.value = [];
  const result = await media.upload(files, query.folder);
  if (result.ok) {
    toast.success(result.items.length === 1 ? 'Fichier envoyé.' : `${result.items.length} fichiers envoyés.`);
    await reload();
  } else {
    refusals.value = result.messages;
  }
}

async function onPick(event: Event): Promise<void> {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;
  await send(input.files);
  // Vidé pour qu'un même fichier, renvoyé après correction, redéclenche `change`.
  input.value = '';
}

function onDragOver(event: DragEvent): void {
  if (!event.dataTransfer?.types.includes('Files')) return;
  event.preventDefault();
  dragging.value = true;
}

async function onDrop(event: DragEvent): Promise<void> {
  event.preventDefault();
  dragging.value = false;
  await send(event.dataTransfer?.files);
}

// ── Détail d'un fichier ───────────────────────────────────────────────────────────────────────
const detail = ref<MediaItem | null>(null);
const detailSaving = ref(false);
const detailFailure = ref<string | undefined>(undefined);

function openDetail(item: MediaItem): void {
  detailFailure.value = undefined;
  detail.value = item;
}

async function saveDetail(metadata: MediaMetadata): Promise<void> {
  const item = detail.value;
  if (!item) return;
  detailSaving.value = true;
  const result = await media.updateMetadata(item.id, metadata);
  detailSaving.value = false;
  if (!result.ok) {
    detailFailure.value = result.message;
    return;
  }
  detail.value = null;
  toast.success('Fichier enregistré.');
  // Déplacé ailleurs, il quitte le dossier qu'on regarde.
  if (!searching.value && (result.value.folder ?? null) !== query.folder) await reload();
}

// ── Suppression ───────────────────────────────────────────────────────────────────────────────
const pendingDelete = ref<string[] | null>(null);
const deleting = ref(false);

function askDelete(ids: string[]): void {
  pendingDelete.value = ids;
}

const deleteMessage = computed(() =>
  pendingDelete.value?.length === 1
    ? 'Le fichier sera supprimé, et son adresse ne répondra plus. S’il est affiché par une page, il sera gardé.'
    : `Les ${pendingDelete.value?.length ?? 0} fichiers seront supprimés, et leurs adresses ne répondront plus. Ceux qu’une page affiche seront gardés.`,
);

function deleteSummary({ deleted, kept }: { deleted: number; kept: number }): string {
  const done = deleted === 1 ? 'Fichier supprimé.' : `${deleted} fichiers supprimés.`;
  if (kept === 0) return done;
  const held = kept === 1
    ? 'Un fichier est gardé : une page l’affiche. Retirez-le de la page avant de le supprimer.'
    : `${kept} fichiers sont gardés : des pages les affichent. Retirez-les des pages avant de les supprimer.`;
  return deleted === 0 ? held : `${done} ${held}`;
}

async function confirmDelete(): Promise<void> {
  const ids = pendingDelete.value;
  if (!ids) return;
  deleting.value = true;
  const result = await media.removeMany(ids);
  deleting.value = false;
  pendingDelete.value = null;
  if (!result.ok) {
    toast.error(result.message);
    return;
  }
  if (result.value.deleted > 0) detail.value = null;
  const message = deleteSummary(result.value);
  if (result.value.kept === 0) toast.success(message);
  else toast.error(message);
  await reload();
}

// ── Déplacement par lot ───────────────────────────────────────────────────────────────────────
const moving = ref(false);
const moveTarget = ref('');
const moveSaving = ref(false);
const moveChoices = computed(() => folderChoices(media.tree.value, 'Racine'));

function askMove(): void {
  moveTarget.value = query.folder ?? '';
  moving.value = true;
}

async function confirmMove(): Promise<void> {
  moveSaving.value = true;
  const result = await media.moveMany([...selected.value], moveTarget.value || null);
  moveSaving.value = false;
  moving.value = false;
  if (!result.ok) {
    toast.error(result.message);
    return;
  }
  toast.success(result.value === 1 ? 'Fichier déplacé.' : `${result.value} fichiers déplacés.`);
  await reload();
}

// ── Dossiers ──────────────────────────────────────────────────────────────────────────────────
const folderDialog = ref<{ mode: 'create' } | { mode: 'edit' } | null>(null);
const folderSaving = ref(false);
const folderFailure = ref<string | undefined>(undefined);
const confirmFolderDelete = ref(false);
const folderDeleting = ref(false);

function openFolderDialog(mode: 'create' | 'edit'): void {
  folderFailure.value = undefined;
  folderDialog.value = { mode };
}

async function saveFolder(input: { name: string; parent: string | null }): Promise<void> {
  folderSaving.value = true;
  const editing = folderDialog.value?.mode === 'edit' ? currentFolder.value : null;
  const result = await media.saveFolder({ ...(editing ? { id: editing.id } : {}), ...input });
  folderSaving.value = false;
  if (!result.ok) {
    folderFailure.value = result.message;
    return;
  }
  folderDialog.value = null;
  toast.success(editing ? 'Dossier enregistré.' : 'Dossier créé.');
  if (!editing) openFolder(result.value.id);
}

async function deleteFolder(): Promise<void> {
  const folder = currentFolder.value;
  if (!folder) return;
  folderDeleting.value = true;
  const result = await media.removeFolder(folder.id);
  folderDeleting.value = false;
  confirmFolderDelete.value = false;
  if (!result.ok) {
    toast.error(result.message);
    return;
  }
  toast.success('Dossier supprimé.');
  openFolder(folder.parent);
}
</script>

<template>
  <PageHeader
    title="Médiathèque"
    description="Les images et les documents du site. Une page les affiche par leur adresse publique."
  >
    <template #actions>
      <Button
        variant="primary"
        :loading="media.uploading.value"
        @click="fileInput?.click()"
      >
        Envoyer des fichiers
      </Button>
    </template>
  </PageHeader>

  <input
    ref="fileInput"
    type="file"
    aria-label="Fichiers à envoyer"
    multiple
    :accept="ACCEPTED_TYPES"
    hidden
    @change="onPick"
  />

  <Alert
    v-if="refusals.length > 0"
    variant="error"
  >
    <p>Aucun fichier n’a été envoyé :</p>
    <ul class="mt-1 list-disc pl-5">
      <li
        v-for="refusal in refusals"
        :key="refusal"
      >
        {{ refusal }}
      </li>
    </ul>
  </Alert>

  <div class="grid gap-6 md:grid-cols-[14rem_1fr]">
    <!-- Les dossiers. -->
    <nav
      aria-label="Dossiers"
      class="flex flex-col gap-3"
    >
      <FolderTree
        :nodes="media.tree.value"
        :current="query.folder"
        root-label="Racine"
        @select="openFolder"
      />
      <Button
        size="sm"
        @click="openFolderDialog('create')"
      >
        Nouveau dossier
      </Button>
    </nav>

    <!-- Les fichiers du dossier ouvert, ou les résultats d'une recherche. -->
    <section
      aria-labelledby="media-heading"
      :class="['flex min-w-0 flex-col gap-4 rounded-lg', dragging ? 'outline-2 outline-dashed outline-primary' : '']"
      @dragover="onDragOver"
      @dragleave="dragging = false"
      @drop="onDrop"
    >
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="min-w-0">
          <p
            v-if="!searching && path.length > 1"
            class="truncate text-xs text-fg-3"
          >
            Racine / {{ path.slice(0, -1).map((step) => step.name).join(' / ') }}
          </p>
          <h2
            id="media-heading"
            class="truncate text-[15px] font-semibold text-fg"
          >
            {{ heading }}
          </h2>
        </div>
        <div
          v-if="currentFolder && !searching"
          class="flex gap-2"
        >
          <Button
            size="sm"
            variant="ghost"
            @click="openFolderDialog('edit')"
          >
            Modifier le dossier
          </Button>
          <Button
            size="sm"
            variant="ghost"
            @click="confirmFolderDelete = true"
          >
            Supprimer le dossier
          </Button>
        </div>
      </div>

      <div class="grid gap-3 sm:grid-cols-3">
        <FormField
          v-slot="field"
          label="Rechercher"
          help="Dans toute la médiathèque."
        >
          <Input
            v-bind="field"
            v-model="query.search"
            type="search"
            autocomplete="off"
          />
        </FormField>
        <FormField
          v-slot="field"
          label="Type"
        >
          <Select
            v-bind="field"
            :model-value="query.type"
            :options="TYPE_OPTIONS"
            @update:model-value="(value) => { if (isType(value)) query.type = value; }"
          />
        </FormField>
        <FormField
          v-slot="field"
          label="Trier"
        >
          <Select
            v-bind="field"
            :model-value="query.sort"
            :options="SORT_OPTIONS"
            @update:model-value="(value) => { if (isSort(value)) query.sort = value; }"
          />
        </FormField>
      </div>

      <!-- La barre d'actions de la sélection n'existe que quand il y a quelque chose de sélectionné. -->
      <div
        v-if="selected.size > 0"
        class="flex flex-wrap items-center gap-2 rounded-md bg-primary-soft px-3 py-2"
      >
        <p class="mr-auto text-sm font-medium text-primary-ink">
          {{ selected.size === 1 ? '1 fichier sélectionné' : `${selected.size} fichiers sélectionnés` }}
        </p>
        <Button
          size="sm"
          @click="askMove"
        >
          Déplacer
        </Button>
        <Button
          size="sm"
          variant="danger"
          @click="askDelete([...selected])"
        >
          Supprimer
        </Button>
        <Button
          size="sm"
          variant="ghost"
          @click="clearSelection"
        >
          Tout désélectionner
        </Button>
      </div>

      <div
        v-if="media.loading.value"
        class="flex items-center gap-2 text-sm text-fg-2"
        role="status"
      >
        <Spinner />
        Chargement des fichiers…
      </div>

      <Alert
        v-else-if="media.loadError.value"
        variant="error"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <span>{{ media.loadError.value }}</span>
          <Button
            size="sm"
            @click="reload"
          >
            Réessayer
          </Button>
        </div>
      </Alert>

      <EmptyState
        v-else-if="media.items.value.length === 0"
        :title="searching ? 'Aucun fichier ne correspond' : 'Ce dossier est vide'"
        :description="searching
          ? 'Essayez un autre mot, ou un autre type.'
          : `Envoyez des images ou des PDF, jusqu’à ${MAX_UPLOAD_MEGABYTES} Mo chacun. Vous pouvez aussi les déposer ici.`"
      >
        <Button
          v-if="!searching"
          @click="fileInput?.click()"
        >
          Envoyer des fichiers
        </Button>
      </EmptyState>

      <template v-else>
        <MediaGrid
          :items="media.items.value"
          :selected="selected"
          @open="openDetail"
          @toggle="toggle"
        />
        <nav
          v-if="media.meta.value && media.meta.value.totalPages > 1"
          aria-label="Pages de fichiers"
          class="flex items-center justify-between gap-3 text-sm text-fg-2"
        >
          <Button
            size="sm"
            :disabled="!media.meta.value.hasPrevPage"
            @click="query.page -= 1"
          >
            Précédent
          </Button>
          <p>Page {{ media.meta.value.page }} sur {{ media.meta.value.totalPages }} · {{ media.meta.value.total }} fichiers</p>
          <Button
            size="sm"
            :disabled="!media.meta.value.hasNextPage"
            @click="query.page += 1"
          >
            Suivant
          </Button>
        </nav>
      </template>
    </section>
  </div>

  <MediaDetailDialog
    :item="detail"
    :tree="media.tree.value"
    :saving="detailSaving"
    :failure="detailFailure"
    @close="detail = null"
    @save="saveDetail"
    @remove="detail && askDelete([detail.id])"
  />

  <ConfirmDialog
    :open="pendingDelete !== null"
    :title="pendingDelete?.length === 1 ? 'Supprimer ce fichier ?' : 'Supprimer ces fichiers ?'"
    :message="deleteMessage"
    confirm-label="Supprimer"
    :loading="deleting"
    @confirm="confirmDelete"
    @cancel="pendingDelete = null"
  />

  <Modal
    :open="moving"
    title="Déplacer la sélection"
    @close="moving = false"
  >
    <FormField
      v-slot="field"
      label="Vers le dossier"
    >
      <Select
        v-bind="field"
        v-model="moveTarget"
        :options="moveChoices"
      />
    </FormField>
    <template #footer>
      <Button @click="moving = false">
        Annuler
      </Button>
      <Button
        variant="primary"
        :loading="moveSaving"
        @click="confirmMove"
      >
        Déplacer
      </Button>
    </template>
  </Modal>

  <FolderDialog
    :open="folderDialog !== null"
    :tree="media.tree.value"
    :folder="folderDialog?.mode === 'edit' && currentFolder ? currentFolder : undefined"
    :default-parent="query.folder"
    :saving="folderSaving"
    :failure="folderFailure"
    @close="folderDialog = null"
    @save="saveFolder"
  />

  <ConfirmDialog
    :open="confirmFolderDelete"
    title="Supprimer ce dossier ?"
    message="Le dossier disparaît ; ses fichiers et ses sous-dossiers remontent d’un niveau. Aucun fichier n’est supprimé."
    confirm-label="Supprimer le dossier"
    :loading="folderDeleting"
    @confirm="deleteFolder"
    @cancel="confirmFolderDelete = false"
  />
</template>
