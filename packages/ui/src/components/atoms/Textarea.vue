<!-- @statut mvp -->
<script setup lang="ts">
const model = defineModel<string>({ default: '' });

withDefaults(defineProps<{ rows?: number; invalid?: boolean }>(), { rows: 3, invalid: false });
</script>

<template>
  <textarea
    v-model="model"
    :rows="rows"
    :aria-invalid="invalid ? 'true' : undefined"
    :class="[
      'w-full resize-y rounded-md border bg-surface px-3 py-2 text-sm text-fg placeholder:text-fg-3',
      'disabled:cursor-not-allowed disabled:opacity-50',
      invalid ? 'border-err-ink' : 'border-field-border',
    ]"
  />
</template>
