<script setup lang="ts">
import Checkbox from '@repo/ui/components/atoms/Checkbox.vue';
import type { MediaItem } from '@/composables/useMedia';
import { assetUrl } from '@/lib/asset-url';
import { formatSize, isImage, typeLabel } from '@/lib/media';

// Une page de fichiers en vignettes. Chaque vignette s'ouvre (bouton, nommé par le titre du fichier)
// et se sélectionne (case, nommée elle aussi). La sélection vit chez le parent : la grille ne fait que
// la montrer et la demander.
defineProps<{
  items: readonly MediaItem[];
  selected: ReadonlySet<string>;
}>();

const emit = defineEmits<{ open: [item: MediaItem]; toggle: [id: string, selected: boolean] }>();

const nameOf = (item: MediaItem): string => item.title || item.filenameOriginal;
</script>

<template>
  <ul class="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3">
    <li
      v-for="item in items"
      :key="item.id"
      :class="[
        'relative flex flex-col overflow-hidden rounded-lg border bg-surface',
        selected.has(item.id) ? 'border-primary ring-2 ring-primary' : 'border-line',
      ]"
    >
      <button
        type="button"
        class="flex flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
        @click="emit('open', item)"
      >
        <span class="flex aspect-[4/3] items-center justify-center bg-surface-2">
          <!-- Les dimensions viennent du serveur : la place est réservée avant le chargement. -->
          <img
            v-if="isImage(item.mimeType)"
            :src="assetUrl(item.id)"
            alt=""
            :width="item.width ?? undefined"
            :height="item.height ?? undefined"
            loading="lazy"
            class="size-full object-cover"
          />
          <span
            v-else
            class="rounded-md border border-line bg-surface px-2 py-1 text-xs font-semibold text-fg-2"
            aria-hidden="true"
          >{{ typeLabel(item.mimeType) }}</span>
        </span>
        <span class="flex flex-col gap-0.5 px-2.5 py-2">
          <span class="truncate text-[13px] font-medium text-fg">{{ nameOf(item) }}</span>
          <span class="text-xs text-fg-3">{{ typeLabel(item.mimeType) }} · {{ formatSize(item.size) }}</span>
        </span>
      </button>
      <div class="absolute top-2 left-2 rounded bg-surface/90 p-1">
        <Checkbox
          :model-value="selected.has(item.id)"
          @update:model-value="emit('toggle', item.id, $event === true)"
        >
          <span class="sr-only">Sélectionner « {{ nameOf(item) }} »</span>
        </Checkbox>
      </div>
    </li>
  </ul>
</template>
