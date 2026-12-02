<!-- @statut mvp -->
<script setup lang="ts">
// Le texte est le libellé : `<label>` enveloppe la case, donc aucun `for` ni `id` à relier.
defineOptions({ inheritAttrs: false });

const model = defineModel<boolean>({ default: false });
</script>

<template>
  <label class="inline-flex cursor-pointer items-center gap-2 text-sm text-fg">
    <span class="relative inline-flex size-4 shrink-0">
      <input
        v-bind="$attrs"
        v-model="model"
        type="checkbox"
        class="peer size-4 cursor-pointer appearance-none rounded-sm border border-field-border bg-surface checked:border-primary checked:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
      />
      <svg
        class="pointer-events-none absolute inset-0 hidden text-on-primary peer-checked:block"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M3.5 8.5l3 3 6-6.5"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </span>
    <slot />
  </label>
</template>
