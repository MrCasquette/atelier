<!-- @statut mvp -->
<script setup lang="ts">
// Un bloc qui se déplie : le titre toujours visible, le détail à la demande. Sur l'élément natif
// `<details>` : le clavier (Entrée, Espace), l'état annoncé (« développé / réduit ») et le repli sont
// ceux du navigateur, rien n'est réécrit. `description` est la ligne qui complète le titre.
defineProps<{ title: string; description?: string }>();
</script>

<template>
  <details class="group rounded-xl border border-line bg-surface">
    <summary
      class="flex cursor-pointer list-none items-center gap-3 rounded-xl px-4 py-3 marker:hidden hover:bg-surface-2 [&::-webkit-details-marker]:hidden"
    >
      <svg
        class="size-4 shrink-0 text-fg-2 transition-transform group-open:rotate-90 motion-reduce:transition-none"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M6 4l4 4-4 4"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <span class="min-w-0 flex-1">
        <span class="block truncate text-sm font-semibold text-fg">{{ title }}</span>
        <span
          v-if="description"
          class="block truncate text-xs text-fg-2"
        >{{ description }}</span>
      </span>
      <slot name="aside" />
    </summary>
    <div class="border-t border-line p-4">
      <slot />
    </div>
  </details>
</template>
