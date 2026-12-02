<!-- @statut mvp -->
<script setup lang="ts">
export type AlertVariant = 'error' | 'warning' | 'success' | 'info';

withDefaults(defineProps<{ variant?: AlertVariant }>(), { variant: 'info' });

const variants: Record<AlertVariant, string> = {
  error: 'bg-err-soft text-err-ink',
  warning: 'bg-warn-soft text-warn-ink',
  success: 'bg-ok-soft text-ok-ink',
  info: 'bg-primary-soft text-primary-ink',
};

// Une erreur ou une alerte s'annonce à son apparition (rôle `alert`) ; le reste attend la lecture
// (rôle `status`). Le commentaire est ici et non dans le gabarit : placé avant la racine, il en ferait
// un fragment, et les attributs du parent ne s'appliqueraient plus.

// Le mot qui précède le message : la couleur ne porte jamais seule l'information.
const labels: Record<AlertVariant, string> = {
  error: 'Erreur',
  warning: 'Attention',
  success: 'Succès',
  info: 'Information',
};
</script>

<template>
  <div
    :role="variant === 'error' || variant === 'warning' ? 'alert' : 'status'"
    :class="['rounded-md px-3 py-2.5 text-sm', variants[variant]]"
  >
    <span class="sr-only">{{ labels[variant] }} : </span><slot />
  </div>
</template>
