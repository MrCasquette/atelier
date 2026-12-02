<script setup lang="ts">
import Alert from '@repo/ui/components/atoms/Alert.vue';
import Button from '@repo/ui/components/atoms/Button.vue';
import Input from '@repo/ui/components/atoms/Input.vue';
import Spinner from '@repo/ui/components/atoms/Spinner.vue';
import FormField from '@repo/ui/components/molecules/FormField.vue';
import Modal from '@repo/ui/components/molecules/Modal.vue';
import { onBeforeUnmount, reactive, ref, useId, watch } from 'vue';
import { type MediaItem, type MediaQuery, useMedia } from '@/composables/useMedia';
import { assetUrl } from '@/lib/asset-url';
import { ACCEPTED_IMAGE_TYPES, isImage, MAX_UPLOAD_MEGABYTES } from '@/lib/media';

// Choisir UNE image de la médiathèque, ou en envoyer une nouvelle sans quitter la page qu'on édite.
//
// Le choix est un groupe de boutons radio : la flèche passe d'une image à l'autre, Espace choisit,
// et le lecteur d'écran annonce « 3 sur 24 ». La vignette est décorative ; c'est le titre qui nomme.
// Rien n'est rendu au parent avant « Choisir » : parcourir ne change pas la page.
const props = defineProps<{ open: boolean; current?: string | null }>();
const emit = defineEmits<{ close: []; choose: [item: MediaItem] }>();

const media = useMedia();
const groupName = useId();
const query = reactive<MediaQuery>({
  folder: null,
  search: '',
  type: 'images',
  sort: 'date-desc',
  page: 1,
  everywhere: true,
});
const picked = ref<string | null>(null);
const refusals = ref<string[]>([]);
const fileInput = ref<HTMLInputElement | null>(null);

const nameOf = (item: MediaItem): string => item.title || item.filenameOriginal;

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    picked.value = props.current ?? null;
    refusals.value = [];
    query.search = '';
    query.page = 1;
    void media.loadItems(query);
  },
  { immediate: true },
);

const SEARCH_DELAY_MS = 300;
let searchTimer: ReturnType<typeof setTimeout> | undefined;
watch(
  () => query.search,
  () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      query.page = 1;
      void media.loadItems(query);
    }, SEARCH_DELAY_MS);
  },
);
onBeforeUnmount(() => clearTimeout(searchTimer));

function goTo(page: number): void {
  query.page = page;
  void media.loadItems(query);
}

function confirm(): void {
  const item = media.items.value.find((candidate) => candidate.id === picked.value);
  if (item) emit('choose', item);
}

// Une image envoyée d'ici est choisie d'emblée : c'est pour elle qu'on l'a envoyée.
async function onPick(event: Event): Promise<void> {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  refusals.value = [];
  // Le type annoncé n'est qu'un indice, mais il suffit à épargner un envoi inutile.
  if (file.type !== '' && !isImage(file.type)) {
    refusals.value = [`« ${file.name} » n’est pas une image.`];
    return;
  }
  const result = await media.upload([file], null);
  if (!result.ok) {
    refusals.value = result.messages;
    return;
  }
  // Le serveur juge sur le contenu : un fichier sans type annoncé peut se révéler un PDF.
  const [item] = result.items;
  if (item && !isImage(item.mimeType)) {
    refusals.value = [`« ${file.name} » est un PDF : il est rangé dans la médiathèque, mais ne peut pas servir d’image.`];
    return;
  }
  if (item) emit('choose', item);
}
</script>

<template>
  <Modal
    :open="open"
    title="Choisir une image"
    size="lg"
    @close="emit('close')"
  >
    <div class="flex flex-wrap items-end gap-3">
      <FormField
        v-slot="field"
        label="Rechercher une image"
        class="min-w-0 flex-1"
      >
        <Input
          v-bind="field"
          v-model="query.search"
          type="search"
          autocomplete="off"
        />
      </FormField>
      <Button
        :loading="media.uploading.value"
        @click="fileInput?.click()"
      >
        Envoyer une image
      </Button>
      <input
        ref="fileInput"
        type="file"
        aria-label="Image à envoyer"
        :accept="ACCEPTED_IMAGE_TYPES"
        hidden
        @change="onPick"
      />
    </div>

    <Alert
      v-if="refusals.length > 0"
      variant="error"
    >
      <p
        v-for="refusal in refusals"
        :key="refusal"
      >
        {{ refusal }}
      </p>
    </Alert>

    <div
      v-if="media.loading.value"
      class="flex items-center gap-2 text-sm text-fg-2"
      role="status"
    >
      <Spinner />
      Chargement des images…
    </div>

    <Alert
      v-else-if="media.loadError.value"
      variant="error"
    >
      {{ media.loadError.value }}
    </Alert>

    <p
      v-else-if="media.items.value.length === 0"
      class="py-8 text-center text-sm text-fg-2"
    >
      {{ query.search.trim()
        ? 'Aucune image ne correspond.'
        : `La médiathèque n’a pas encore d’image. Envoyez-en une, jusqu’à ${MAX_UPLOAD_MEGABYTES} Mo.` }}
    </p>

    <fieldset
      v-else
      class="max-h-[50vh] overflow-y-auto"
    >
      <legend class="sr-only">
        Images
      </legend>
      <div class="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-3 p-1">
        <label
          v-for="item in media.items.value"
          :key="item.id"
          class="flex cursor-pointer flex-col overflow-hidden rounded-lg border border-line bg-surface has-[:checked]:border-primary has-[:checked]:ring-2 has-[:checked]:ring-primary has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary"
        >
          <input
            v-model="picked"
            type="radio"
            :name="groupName"
            :value="item.id"
            class="sr-only"
          />
          <span class="flex aspect-square items-center justify-center bg-surface-2">
            <img
              :src="assetUrl(item.id)"
              alt=""
              :width="item.width ?? undefined"
              :height="item.height ?? undefined"
              loading="lazy"
              class="size-full object-cover"
            />
          </span>
          <span class="truncate px-2 py-1.5 text-xs font-medium text-fg">{{ nameOf(item) }}</span>
        </label>
      </div>
    </fieldset>

    <nav
      v-if="media.meta.value && media.meta.value.totalPages > 1"
      aria-label="Pages d’images"
      class="flex items-center justify-between gap-3 text-sm text-fg-2"
    >
      <Button
        size="sm"
        :disabled="!media.meta.value.hasPrevPage"
        @click="goTo(query.page - 1)"
      >
        Précédent
      </Button>
      <p>Page {{ media.meta.value.page }} sur {{ media.meta.value.totalPages }}</p>
      <Button
        size="sm"
        :disabled="!media.meta.value.hasNextPage"
        @click="goTo(query.page + 1)"
      >
        Suivant
      </Button>
    </nav>

    <template #footer>
      <Button @click="emit('close')">
        Annuler
      </Button>
      <Button
        variant="primary"
        :disabled="!media.items.value.some((item) => item.id === picked)"
        @click="confirm"
      >
        Choisir
      </Button>
    </template>
  </Modal>
</template>
