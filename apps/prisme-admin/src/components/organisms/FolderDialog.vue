<script setup lang="ts">
import Alert from '@repo/ui/components/atoms/Alert.vue';
import Button from '@repo/ui/components/atoms/Button.vue';
import Input from '@repo/ui/components/atoms/Input.vue';
import Select from '@repo/ui/components/atoms/Select.vue';
import FormField from '@repo/ui/components/molecules/FormField.vue';
import Modal from '@repo/ui/components/molecules/Modal.vue';
import { computed, ref, useId, watch } from 'vue';
import { type FolderNode, folderChoices } from '@/lib/media';

// Créer un dossier, ou renommer et déplacer un dossier existant. Un dossier ne se range pas dans
// l'un des siens : ceux-là ne sont pas proposés.
const props = defineProps<{
  open: boolean;
  tree: readonly FolderNode[];
  /** Absent pour une création. */
  folder?: { id: string; name: string; parent: string | null };
  /** Le parent proposé à la création : le dossier ouvert. */
  defaultParent?: string | null;
  saving?: boolean;
  failure?: string;
}>();

const emit = defineEmits<{ close: []; save: [input: { name: string; parent: string | null }] }>();

const formId = useId();
const name = ref('');
const parent = ref('');
const nameError = ref<string | undefined>(undefined);

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    name.value = props.folder?.name ?? '';
    parent.value = props.folder?.parent ?? props.defaultParent ?? '';
    nameError.value = undefined;
  },
  { immediate: true },
);

const choices = computed(() => folderChoices(props.tree, 'Racine', props.folder?.id));

function submit(): void {
  const trimmed = name.value.trim();
  nameError.value = trimmed ? undefined : 'Donnez un nom au dossier.';
  if (nameError.value) return;
  emit('save', { name: trimmed, parent: parent.value || null });
}
</script>

<template>
  <Modal
    :open="open"
    :title="folder ? 'Modifier le dossier' : 'Nouveau dossier'"
    @close="emit('close')"
  >
    <form
      :id="formId"
      class="flex flex-col gap-4"
      novalidate
      @submit.prevent="submit"
    >
      <Alert
        v-if="failure"
        variant="error"
      >
        {{ failure }}
      </Alert>
      <FormField
        v-slot="field"
        label="Nom"
        required
        :error="nameError"
      >
        <Input
          v-bind="field"
          v-model="name"
          autocomplete="off"
          maxlength="100"
        />
      </FormField>
      <FormField
        v-slot="field"
        label="Dans le dossier"
      >
        <Select
          v-bind="field"
          v-model="parent"
          :options="choices"
        />
      </FormField>
    </form>
    <template #footer>
      <Button @click="emit('close')">
        Annuler
      </Button>
      <Button
        type="submit"
        variant="primary"
        :form="formId"
        :loading="saving"
      >
        {{ folder ? 'Enregistrer' : 'Créer le dossier' }}
      </Button>
    </template>
  </Modal>
</template>
