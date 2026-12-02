<!-- @statut mvp -->
<script setup lang="ts">
import Button from '../atoms/Button.vue';
import Modal from '../molecules/Modal.vue';

// La confirmation d'un acte qu'on ne défait pas. Le focus arrive sur « Annuler » : valider demande un
// geste volontaire, jamais un Entrée tapé trop vite.
withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    cancelLabel?: string;
    /** Vrai pendant que l'acte est en cours : le bouton de confirmation ne déclenche plus rien. */
    loading?: boolean;
  }>(),
  { cancelLabel: 'Annuler', loading: false },
);

const emit = defineEmits<{ confirm: []; cancel: [] }>();
</script>

<template>
  <Modal
    :open="open"
    :title="title"
    :description="message"
    @close="emit('cancel')"
  >
    <template #footer>
      <Button
        autofocus
        @click="emit('cancel')"
      >
        {{ cancelLabel }}
      </Button>
      <Button
        variant="danger"
        :loading="loading"
        @click="emit('confirm')"
      >
        {{ confirmLabel }}
      </Button>
    </template>
  </Modal>
</template>
