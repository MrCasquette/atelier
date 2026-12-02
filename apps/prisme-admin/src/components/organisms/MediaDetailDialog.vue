<script setup lang="ts">
import Alert from '@repo/ui/components/atoms/Alert.vue';
import Button from '@repo/ui/components/atoms/Button.vue';
import Input from '@repo/ui/components/atoms/Input.vue';
import Select from '@repo/ui/components/atoms/Select.vue';
import Textarea from '@repo/ui/components/atoms/Textarea.vue';
import FormField from '@repo/ui/components/molecules/FormField.vue';
import Modal from '@repo/ui/components/molecules/Modal.vue';
import { computed, ref, useId, watch } from 'vue';
import type { MediaItem, MediaMetadata } from '@/composables/useMedia';
import { assetUrl } from '@/lib/asset-url';
import { formatDateTime } from '@/lib/format';
import { altOf, type FolderNode, folderChoices, formatSize, isImage, typeLabel } from '@/lib/media';

// Le détail d'un fichier : son aperçu, ce qu'on sait de lui, et ce qu'on peut en changer. Le texte
// alternatif n'est demandé que pour une image : un PDF n'en a pas l'usage.
const props = defineProps<{
  item: MediaItem | null;
  tree: readonly FolderNode[];
  saving?: boolean;
  failure?: string;
}>();

const emit = defineEmits<{ close: []; save: [metadata: MediaMetadata]; remove: [] }>();

const formId = useId();
const title = ref('');
const alt = ref('');
const description = ref('');
const folder = ref('');
const titleError = ref<string | undefined>(undefined);
const copied = ref(false);

watch(
  () => props.item,
  (item) => {
    if (!item) return;
    title.value = item.title ?? '';
    alt.value = item.alt ?? '';
    description.value = item.description ?? '';
    folder.value = item.folder ?? '';
    titleError.value = undefined;
    copied.value = false;
  },
  { immediate: true },
);

const choices = computed(() => folderChoices(props.tree, 'Racine'));
const url = computed(() => (props.item ? assetUrl(props.item.id) : ''));
const facts = computed(() => {
  const item = props.item;
  if (!item) return [];
  return [
    { label: 'Type', value: typeLabel(item.mimeType) },
    { label: 'Taille', value: formatSize(item.size) },
    ...(item.width && item.height ? [{ label: 'Dimensions', value: `${item.width} × ${item.height} px` }] : []),
    { label: 'Nom d’origine', value: item.filenameOriginal },
    { label: 'Ajouté le', value: formatDateTime(item.dateCreated) },
  ];
});

async function copy(): Promise<void> {
  try {
    await navigator.clipboard.writeText(url.value);
    copied.value = true;
  } catch {
    // Presse-papiers refusé : l'adresse reste affichée, à sélectionner à la main.
    copied.value = false;
  }
}

function submit(): void {
  const trimmed = title.value.trim();
  titleError.value = trimmed ? undefined : 'Donnez un titre au fichier.';
  if (titleError.value) return;
  emit('save', {
    title: trimmed,
    alt: alt.value.trim() || null,
    description: description.value.trim() || null,
    folder: folder.value || null,
  });
}
</script>

<template>
  <Modal
    :open="item !== null"
    :title="item ? item.title || item.filenameOriginal : ''"
    @close="emit('close')"
  >
    <template v-if="item">
      <div class="flex max-h-64 items-center justify-center overflow-hidden rounded-md bg-surface-2">
        <img
          v-if="isImage(item.mimeType)"
          :src="url"
          :alt="altOf(item)"
          :width="item.width ?? undefined"
          :height="item.height ?? undefined"
          class="max-h-64 w-auto object-contain"
        />
        <a
          v-else
          :href="url"
          target="_blank"
          rel="noopener"
          class="px-4 py-8 text-sm font-medium text-primary-ink underline"
        >Ouvrir le {{ typeLabel(item.mimeType) }} dans un nouvel onglet</a>
      </div>

      <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <template
          v-for="fact in facts"
          :key="fact.label"
        >
          <dt class="text-fg-3">
            {{ fact.label }}
          </dt>
          <dd class="min-w-0 truncate text-fg">
            {{ fact.value }}
          </dd>
        </template>
      </dl>

      <form
        :id="formId"
        class="flex flex-col gap-4"
        novalidate
        @submit.prevent="submit"
      >
        <Alert
          v-if="failure"
          variant="error"
        >
          {{ failure }}
        </Alert>
        <FormField
          v-slot="field"
          label="Titre"
          required
          :error="titleError"
        >
          <Input
            v-bind="field"
            v-model="title"
            autocomplete="off"
            maxlength="255"
          />
        </FormField>
        <FormField
          v-if="isImage(item.mimeType)"
          v-slot="field"
          label="Texte alternatif"
          help="Ce qu’un lecteur d’écran dit de l’image. Laissez vide si elle est décorative."
        >
          <Input
            v-bind="field"
            v-model="alt"
            autocomplete="off"
            maxlength="255"
          />
        </FormField>
        <FormField
          v-slot="field"
          label="Description"
        >
          <Textarea
            v-bind="field"
            v-model="description"
          />
        </FormField>
        <FormField
          v-slot="field"
          label="Dossier"
        >
          <Select
            v-bind="field"
            v-model="folder"
            :options="choices"
          />
        </FormField>
        <FormField
          v-slot="field"
          label="Adresse publique"
          help="C’est l’adresse que portent les pages."
        >
          <div class="flex gap-2">
            <Input
              v-bind="field"
              :model-value="url"
              readonly
            />
            <Button @click="copy">
              Copier
            </Button>
          </div>
          <!-- Dit à qui ne voit pas l'écran que la copie a eu lieu ; un toast passerait sous la fenêtre. -->
          <p
            role="status"
            class="text-xs text-ok-ink"
          >
            {{ copied ? 'Adresse copiée.' : '' }}
          </p>
        </FormField>
      </form>
    </template>

    <template #footer>
      <Button
        variant="danger"
        class="mr-auto"
        @click="emit('remove')"
      >
        Supprimer
      </Button>
      <Button @click="emit('close')">
        Annuler
      </Button>
      <Button
        type="submit"
        variant="primary"
        :form="formId"
        :loading="saving"
      >
        Enregistrer
      </Button>
    </template>
  </Modal>
</template>
