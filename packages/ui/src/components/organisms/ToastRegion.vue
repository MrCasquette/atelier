<!-- @statut mvp -->
<script setup lang="ts">
import { useToasts } from '../../composables/useToasts';
import Alert from '../atoms/Alert.vue';
import IconButton from '../atoms/IconButton.vue';

// La zone où s'affichent les notifications : à poser une fois, dans le gabarit de l'application. La
// zone existe en permanence, car un message n'est annoncé que s'il apparaît dans une zone déjà là.
const { toasts, dismiss } = useToasts();
</script>

<template>
  <div
    aria-live="polite"
    class="pointer-events-none fixed right-4 bottom-4 z-40 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2"
  >
    <div
      v-for="toast in toasts"
      :key="toast.id"
      class="pointer-events-auto flex items-start gap-2 rounded-md bg-surface shadow-float"
    >
      <Alert
        class="flex-1"
        :variant="toast.variant"
      >
        {{ toast.message }}
      </Alert>
      <IconButton
        label="Fermer la notification"
        @click="dismiss(toast.id)"
      >
        <svg
          class="size-4"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 4l8 8M12 4l-8 8"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
          />
        </svg>
      </IconButton>
    </div>
  </div>
</template>
