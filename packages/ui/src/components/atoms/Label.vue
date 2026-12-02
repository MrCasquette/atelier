<!-- @statut mvp -->
<script setup lang="ts">
// Reste un `<label>` natif : l'attribut `for` passe tel quel, sans propriété déclarée.
defineProps<{ required?: boolean }>();
</script>

<template>
  <label class="text-[13px] font-semibold text-fg">
    <slot />
    <template v-if="required">
      <span
        aria-hidden="true"
        class="ml-0.5 text-err-ink"
      >*</span>
      <span class="sr-only"> (obligatoire)</span>
    </template>
  </label>
</template>
