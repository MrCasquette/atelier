<!-- @statut mvp -->
<script setup lang="ts">
import Spinner from './Spinner.vue';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

const props = withDefaults(
  defineProps<{
    variant?: ButtonVariant;
    size?: ButtonSize;
    type?: 'button' | 'submit' | 'reset';
    loading?: boolean;
    disabled?: boolean;
  }>(),
  { variant: 'secondary', size: 'md', type: 'button', loading: false, disabled: false },
);

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:brightness-110',
  secondary: 'border border-line bg-surface text-fg hover:bg-surface-2',
  ghost: 'text-fg-2 hover:bg-surface-2 hover:text-fg',
  danger: 'border border-err-ink bg-surface text-err-ink hover:bg-err-soft',
};

const sizes: Record<ButtonSize, string> = { sm: 'h-8 px-3', md: 'h-9 px-4' };

// Un bouton en chargement garde le focus (il n'est pas `disabled`) mais ne déclenche plus rien :
// l'écouteur du parent, fusionné après celui-ci, n'est pas appelé.
function onClick(event: MouseEvent): void {
  if (!props.loading) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}
</script>

<template>
  <button
    :type="type"
    :disabled="disabled"
    :aria-busy="loading ? 'true' : undefined"
    :class="[
      'inline-flex items-center justify-center gap-2 rounded-md text-[13px] font-semibold whitespace-nowrap',
      variants[variant],
      sizes[size],
      disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
    ]"
    @click="onClick"
  >
    <Spinner
      v-if="loading"
      size="sm"
    />
    <slot />
  </button>
</template>
