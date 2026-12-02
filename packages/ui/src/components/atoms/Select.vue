<!-- @statut mvp -->
<script setup lang="ts">
export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

// Les attributs natifs passent sur le `<select>`, pas sur l'enveloppe qui porte la flèche.
defineOptions({ inheritAttrs: false });

const model = defineModel<string>({ default: '' });

withDefaults(
  defineProps<{
    options: readonly SelectOption[];
    placeholder?: string;
    invalid?: boolean;
  }>(),
  { placeholder: undefined, invalid: false },
);
</script>

<template>
  <div class="relative">
    <select
      v-bind="$attrs"
      v-model="model"
      :aria-invalid="invalid ? 'true' : undefined"
      :class="[
        'h-9 w-full cursor-pointer appearance-none rounded-md border bg-surface pr-9 pl-3 text-sm text-fg',
        'disabled:cursor-not-allowed disabled:opacity-50',
        invalid ? 'border-err-ink' : 'border-field-border',
      ]"
    >
      <option
        v-if="placeholder"
        value=""
        disabled
      >
        {{ placeholder }}
      </option>
      <option
        v-for="option in options"
        :key="option.value"
        :value="option.value"
        :disabled="option.disabled"
      >
        {{ option.label }}
      </option>
    </select>
    <svg
      class="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-fg-2"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 6l4 4 4-4"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  </div>
</template>
