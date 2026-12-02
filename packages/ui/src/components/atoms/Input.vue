<!-- @statut mvp -->
<script setup lang="ts">
// Les attributs natifs (`id`, `placeholder`, `autocomplete`, `aria-describedby`…) passent sur le champ.
const model = defineModel<string>({ default: '' });

withDefaults(
  defineProps<{
    type?: 'text' | 'email' | 'password' | 'number' | 'url' | 'search' | 'date' | 'datetime-local';
    invalid?: boolean;
  }>(),
  { type: 'text', invalid: false },
);
</script>

<template>
  <input
    v-model="model"
    :type="type"
    :aria-invalid="invalid ? 'true' : undefined"
    :class="[
      'h-9 w-full rounded-md border bg-surface px-3 text-sm text-fg placeholder:text-fg-3',
      'disabled:cursor-not-allowed disabled:opacity-50',
      invalid ? 'border-err-ink' : 'border-field-border',
    ]"
  />
</template>
