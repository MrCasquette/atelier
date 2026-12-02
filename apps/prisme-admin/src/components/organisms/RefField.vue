<script setup lang="ts">
import Button from '@repo/ui/components/atoms/Button.vue';
import { computed, onMounted, ref, useId, watch } from 'vue';
import { type ReferenceEntity, useReferences } from '@/composables/useReferences';
import RefPickerDialog from './RefPickerDialog.vue';

// Un champ lien de bloc : sa valeur est l'identifiant d'une entité de la cible `target` (une page).
// Même conduite que le champ image : on montre ce que l'identifiant désigne, et s'il ne désigne
// plus rien, on le dit et on offre de le retirer.
const props = defineProps<{
  label: string;
  target: string;
  hint?: string;
  required?: boolean;
  error?: string;
}>();

const model = defineModel<unknown>();

const references = useReferences();
const labelId = useId();
const hintId = useId();
const errorId = useId();

type Shown =
  | { state: 'empty' }
  | { state: 'loading' }
  | { state: 'found'; entity: ReferenceEntity }
  | { state: 'missing' }
  | { state: 'failed'; message: string };

const shown = ref<Shown>({ state: 'empty' });
const picking = ref(false);
/** Le libellé de la cible (« Page ») ; son nom technique tant qu'on ne l'a pas. */
const targetLabel = ref(props.target);

onMounted(async () => {
  const result = await references.listTargets();
  if (result.ok) targetLabel.value = result.value.find((t) => t.name === props.target)?.label ?? props.target;
});

const currentId = (): string | null => (typeof model.value === 'string' && model.value !== '' ? model.value : null);

watch(
  () => model.value,
  async () => {
    const id = currentId();
    if (id === null) {
      shown.value = { state: 'empty' };
      return;
    }
    if (shown.value.state === 'found' && shown.value.entity.id === id) return;
    shown.value = { state: 'loading' };
    const result = await references.findOne(props.target, id);
    if (currentId() !== id) return;
    if (!result.ok) shown.value = { state: 'failed', message: result.message };
    else shown.value = result.value ? { state: 'found', entity: result.value } : { state: 'missing' };
  },
  { immediate: true },
);

function choose(entity: ReferenceEntity): void {
  shown.value = { state: 'found', entity };
  model.value = entity.id;
  picking.value = false;
}

function clear(): void {
  model.value = null;
}

const describedBy = computed(
  () => [props.hint ? hintId : null, props.error ? errorId : null].filter((id) => id !== null).join(' ') || undefined,
);
</script>

<template>
  <div
    role="group"
    :aria-labelledby="labelId"
    :aria-describedby="describedBy"
    class="flex flex-col gap-1.5"
  >
    <p
      :id="labelId"
      class="text-[13px] font-semibold text-fg"
    >
      {{ label }}
      <template v-if="required">
        <span
          aria-hidden="true"
          class="ml-0.5 text-err-ink"
        >*</span>
        <span class="sr-only"> (obligatoire)</span>
      </template>
    </p>
    <p
      v-if="hint"
      :id="hintId"
      class="text-xs text-fg-3"
    >
      {{ hint }}
    </p>

    <div
      :class="[
        'flex flex-wrap items-center gap-3 rounded-md border bg-surface px-3 py-2',
        error ? 'border-err-ink' : 'border-line',
      ]"
    >
      <p
        v-if="shown.state === 'found'"
        class="flex min-w-0 flex-1 flex-col"
      >
        <span class="truncate text-sm font-medium text-fg">{{ shown.entity.name }}</span>
        <span class="truncate text-xs text-fg-3">{{ targetLabel }} · {{ shown.entity.url ?? shown.entity.slug }}</span>
      </p>
      <p
        v-else-if="shown.state === 'loading'"
        class="flex-1 text-sm text-fg-2"
      >
        Chargement du lien…
      </p>
      <p
        v-else-if="shown.state === 'missing'"
        class="flex-1 text-sm text-err-ink"
      >
        Ce lien ne mène plus nulle part : sa cible a été supprimée. Choisissez-en une autre, ou retirez-le.
      </p>
      <p
        v-else-if="shown.state === 'failed'"
        class="flex-1 text-sm text-err-ink"
      >
        {{ shown.message }}
      </p>
      <p
        v-else
        class="flex-1 text-sm text-fg-2"
      >
        Aucun lien.
      </p>

      <div class="flex gap-2">
        <Button
          size="sm"
          @click="picking = true"
        >
          {{ shown.state === 'empty' ? 'Choisir' : 'Changer' }}
        </Button>
        <Button
          v-if="shown.state !== 'empty'"
          size="sm"
          variant="ghost"
          @click="clear"
        >
          Retirer
        </Button>
      </div>
    </div>

    <p
      v-if="error"
      :id="errorId"
      class="text-xs text-err-ink"
    >
      <span class="sr-only">Erreur : </span>{{ error }}
    </p>

    <RefPickerDialog
      :open="picking"
      :target="target"
      :target-label="targetLabel"
      :current="currentId()"
      @close="picking = false"
      @choose="choose"
    />
  </div>
</template>
