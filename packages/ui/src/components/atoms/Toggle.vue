<!-- @statut mvp -->
<script setup lang="ts">
// Une case native au rôle `switch` : le clavier (Espace) et l'état sont ceux du navigateur. Le texte
// est le libellé, comme pour Checkbox.
defineOptions({ inheritAttrs: false });

const model = defineModel<boolean>({ default: false });
</script>

<template>
  <label class="inline-flex cursor-pointer items-center gap-3 text-sm text-fg">
    <input
      v-bind="$attrs"
      v-model="model"
      type="checkbox"
      role="switch"
      class="peer sr-only"
    />
    <span
      aria-hidden="true"
      class="relative h-5 w-9 shrink-0 rounded-full bg-field-border transition-colors peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary-ink peer-disabled:opacity-50 after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:bg-surface after:transition-transform peer-checked:after:translate-x-4 peer-checked:after:bg-on-primary motion-reduce:transition-none motion-reduce:after:transition-none"
    />
    <slot />
  </label>
</template>
