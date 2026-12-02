<!-- @statut mvp -->
<script setup lang="ts">
// Ce qu'on montre quand une liste est vide : dire pourquoi, et offrir le geste qui la remplit.
defineProps<{ title: string; description?: string }>();
</script>

<template>
  <div class="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line bg-surface px-6 py-12 text-center">
    <p class="text-[15px] font-semibold text-fg">
      {{ title }}
    </p>
    <p
      v-if="description"
      class="max-w-md text-sm text-fg-2"
    >
      {{ description }}
    </p>
    <slot />
  </div>
</template>
