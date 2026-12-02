<!-- @statut mvp -->
<script setup lang="ts">
// L'en-tête d'une page : son titre de niveau 1, une phrase qui dit à quoi elle sert, et ses actions.
defineProps<{ title: string; description?: string }>();
</script>

<template>
  <header class="flex flex-wrap items-start justify-between gap-4">
    <div class="min-w-0">
      <h1 class="text-[22px] font-semibold tracking-tight text-fg">
        {{ title }}
      </h1>
      <p
        v-if="description"
        class="mt-1 max-w-2xl text-sm text-fg-2"
      >
        {{ description }}
      </p>
    </div>
    <div
      v-if="$slots.actions"
      class="flex shrink-0 gap-2"
    >
      <slot name="actions" />
    </div>
  </header>
</template>
