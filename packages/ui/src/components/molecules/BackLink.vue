<!-- @statut mvp -->
<script setup lang="ts">
// Le lien qui remonte d'un écran de détail à sa liste. Comme `NavLink`, il ne connaît aucun routeur :
// l'application donne l'adresse et garde la navigation (écouteur `click`, qui passe sur le lien).
defineProps<{ href: string }>();
</script>

<template>
  <a
    :href="href"
    class="inline-flex items-center gap-1.5 text-[13px] font-medium text-fg-2 hover:text-fg"
  >
    <svg
      class="size-4"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M10 4L6 8l4 4"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
    <slot />
  </a>
</template>
