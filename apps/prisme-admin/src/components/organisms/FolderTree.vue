<script setup lang="ts">
import type { FolderNode } from '@/lib/media';

// L'arbre des dossiers de la médiathèque : une liste imbriquée de boutons, le dossier ouvert marqué
// `aria-current`. L'imbrication des listes dit la hiérarchie au lecteur d'écran ; le retrait la dit
// à l'œil. Le composant se rappelle lui-même pour chaque niveau.
defineProps<{
  nodes: readonly FolderNode[];
  /** Le dossier ouvert, `null` pour la racine. */
  current: string | null;
  /** Nommé au premier niveau seulement : c'est lui qui porte l'entrée « racine ». */
  rootLabel?: string;
}>();

const emit = defineEmits<{ select: [id: string | null] }>();

const itemClass = (active: boolean) => [
  'flex w-full items-center rounded-md px-2 py-1.5 text-left text-sm',
  active ? 'bg-primary-soft font-semibold text-primary-ink' : 'text-fg-2 hover:bg-surface-2 hover:text-fg',
];

function select(id: string | null): void {
  emit('select', id);
}
</script>

<template>
  <ul class="flex flex-col gap-0.5">
    <li v-if="rootLabel !== undefined">
      <button
        type="button"
        :class="itemClass(current === null)"
        :aria-current="current === null ? 'true' : undefined"
        @click="select(null)"
      >
        {{ rootLabel }}
      </button>
    </li>
    <li
      v-for="node in nodes"
      :key="node.id"
    >
      <button
        type="button"
        :class="itemClass(current === node.id)"
        :aria-current="current === node.id ? 'true' : undefined"
        @click="select(node.id)"
      >
        {{ node.name }}
      </button>
      <FolderTree
        v-if="node.children.length > 0"
        class="ml-3 border-l border-line pl-2"
        :nodes="node.children"
        :current="current"
        @select="select"
      />
    </li>
  </ul>
</template>
