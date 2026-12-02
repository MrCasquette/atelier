<script setup lang="ts">
import Alert from '@repo/ui/components/atoms/Alert.vue';
import Button from '@repo/ui/components/atoms/Button.vue';
import Input from '@repo/ui/components/atoms/Input.vue';
import Spinner from '@repo/ui/components/atoms/Spinner.vue';
import FormField from '@repo/ui/components/molecules/FormField.vue';
import Modal from '@repo/ui/components/molecules/Modal.vue';
import { onBeforeUnmount, ref, useId, watch } from 'vue';
import { type ReferenceEntity, useReferences } from '@/composables/useReferences';

// Choisir UNE entité d'une cible (une page, aujourd'hui) par une recherche. Même geste que le
// choix d'une image : un groupe de boutons radio, et rien n'est rendu au parent avant « Choisir ».
const props = defineProps<{
  open: boolean;
  /** Le nom de la cible, celui que porte le `to` du champ. */
  target: string;
  /** Son libellé, pour le titre : « Page ». */
  targetLabel: string;
  current?: string | null;
}>();
const emit = defineEmits<{ close: []; choose: [entity: ReferenceEntity] }>();

const references = useReferences();
const groupName = useId();
const term = ref('');
const results = ref<ReferenceEntity[]>([]);
const loading = ref(false);
const failure = ref<string | undefined>(undefined);
const picked = ref<string | null>(null);

// Une réponse plus ancienne qu'une autre déjà partie est ignorée : la frappe va plus vite que le
// réseau, et l'ordre d'arrivée n'est pas celui d'envoi.
let latest = 0;
async function run(): Promise<void> {
  const ticket = ++latest;
  loading.value = true;
  failure.value = undefined;
  const result = await references.search(props.target, term.value);
  if (ticket !== latest) return;
  loading.value = false;
  if (result.ok) results.value = result.value;
  else failure.value = result.message;
}

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    term.value = '';
    picked.value = props.current ?? null;
    void run();
  },
  { immediate: true },
);

const SEARCH_DELAY_MS = 300;
let timer: ReturnType<typeof setTimeout> | undefined;
watch(term, () => {
  clearTimeout(timer);
  timer = setTimeout(() => void run(), SEARCH_DELAY_MS);
});
onBeforeUnmount(() => clearTimeout(timer));

function confirm(): void {
  const entity = results.value.find((candidate) => candidate.id === picked.value);
  if (entity) emit('choose', entity);
}
</script>

<template>
  <Modal
    :open="open"
    :title="`Choisir : ${targetLabel}`"
    @close="emit('close')"
  >
    <FormField
      v-slot="field"
      label="Rechercher"
    >
      <Input
        v-bind="field"
        v-model="term"
        type="search"
        autocomplete="off"
      />
    </FormField>

    <div
      v-if="loading"
      class="flex items-center gap-2 text-sm text-fg-2"
      role="status"
    >
      <Spinner />
      Recherche…
    </div>

    <Alert
      v-else-if="failure"
      variant="error"
    >
      {{ failure }}
    </Alert>

    <p
      v-else-if="results.length === 0"
      class="py-6 text-center text-sm text-fg-2"
    >
      {{ term.trim() ? 'Aucun résultat.' : 'Rien à proposer pour l’instant.' }}
    </p>

    <fieldset
      v-else
      class="max-h-[50vh] overflow-y-auto"
    >
      <legend class="sr-only">
        Résultats
      </legend>
      <div class="flex flex-col gap-1 p-1">
        <label
          v-for="entity in results"
          :key="entity.id"
          class="flex cursor-pointer items-center gap-3 rounded-md border border-line px-3 py-2 has-[:checked]:border-primary has-[:checked]:bg-primary-soft has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary"
        >
          <input
            v-model="picked"
            type="radio"
            :name="groupName"
            :value="entity.id"
            class="sr-only"
          />
          <span class="flex min-w-0 flex-col">
            <span class="truncate text-sm font-medium text-fg">{{ entity.name }}</span>
            <span class="truncate text-xs text-fg-3">{{ entity.url ?? entity.slug }}</span>
          </span>
        </label>
      </div>
    </fieldset>

    <template #footer>
      <Button @click="emit('close')">
        Annuler
      </Button>
      <Button
        variant="primary"
        :disabled="!results.some((entity) => entity.id === picked)"
        @click="confirm"
      >
        Choisir
      </Button>
    </template>
  </Modal>
</template>
