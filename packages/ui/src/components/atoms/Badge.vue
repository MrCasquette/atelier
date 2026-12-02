<!-- @statut mvp -->
<script setup lang="ts">
export type BadgeVariant = 'neutral' | 'brand' | 'success' | 'warning' | 'error';

// Un statut s'écrit toujours avec un mot : la pastille et la couleur n'en sont que l'appui.
withDefaults(defineProps<{ variant?: BadgeVariant }>(), { variant: 'neutral' });

const variants: Record<BadgeVariant, string> = {
  neutral: 'bg-surface-2 text-fg-2',
  brand: 'bg-primary-soft text-primary-ink',
  success: 'bg-ok-soft text-ok-ink',
  warning: 'bg-warn-soft text-warn-ink',
  error: 'bg-err-soft text-err-ink',
};
</script>

<template>
  <span
    :class="[
      'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
      variants[variant],
    ]"
  >
    <span
      aria-hidden="true"
      class="size-1.5 rounded-full bg-current"
    />
    <slot />
  </span>
</template>
