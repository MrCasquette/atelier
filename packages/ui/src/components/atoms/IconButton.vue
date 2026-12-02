<!-- @statut mvp -->
<script setup lang="ts">
export type IconButtonVariant = 'ghost' | 'secondary';

withDefaults(
  defineProps<{
    /** Le nom accessible : ce que fait le bouton, puisqu'il n'a pas de texte visible. */
    label: string;
    variant?: IconButtonVariant;
    disabled?: boolean;
  }>(),
  { variant: 'ghost', disabled: false },
);

const variants: Record<IconButtonVariant, string> = {
  ghost: 'text-fg-2 hover:bg-surface-2 hover:text-fg',
  secondary: 'border border-line bg-surface text-fg-2 hover:bg-surface-2 hover:text-fg',
};
</script>

<template>
  <button
    type="button"
    :aria-label="label"
    :title="label"
    :disabled="disabled"
    :class="[
      'inline-flex size-8 shrink-0 items-center justify-center rounded-md',
      variants[variant],
      disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
    ]"
  >
    <slot />
  </button>
</template>
