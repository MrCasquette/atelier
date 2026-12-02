<script setup lang="ts">
import Button from '@repo/ui/components/atoms/Button.vue';
import { ref, useId, watch } from 'vue';
import { type MediaItem, useMedia } from '@/composables/useMedia';
import { assetUrl } from '@/lib/asset-url';
import { altOf } from '@/lib/media';
import MediaPickerDialog from './MediaPickerDialog.vue';

// Un champ image de bloc : sa valeur est l'identifiant d'un fichier de la médiathèque.
//
// Le champ montre ce que l'identifiant désigne, pas l'identifiant. S'il ne désigne plus rien (le
// fichier a été supprimé), il le dit et offre de retirer la valeur : la page, sinon, afficherait un
// trou sans que personne ne sache pourquoi.
const props = defineProps<{
  label: string;
  hint?: string;
  required?: boolean;
  error?: string;
}>();

const model = defineModel<unknown>();

const media = useMedia();
const labelId = useId();
const hintId = useId();
const errorId = useId();

type Shown =
  | { state: 'empty' }
  | { state: 'loading' }
  | { state: 'found'; item: MediaItem }
  | { state: 'missing' }
  | { state: 'failed'; message: string };

const shown = ref<Shown>({ state: 'empty' });
const picking = ref(false);

const currentId = (): string | null => (typeof model.value === 'string' && model.value !== '' ? model.value : null);

watch(
  () => model.value,
  async () => {
    const id = currentId();
    if (id === null) {
      shown.value = { state: 'empty' };
      return;
    }
    // Déjà connu (on vient de le choisir) : rien à redemander.
    if (shown.value.state === 'found' && shown.value.item.id === id) return;
    shown.value = { state: 'loading' };
    const result = await media.findOne(id);
    if (currentId() !== id) return; // une autre valeur est arrivée entre-temps
    if (!result.ok) shown.value = { state: 'failed', message: result.message };
    else shown.value = result.value ? { state: 'found', item: result.value } : { state: 'missing' };
  },
  { immediate: true },
);

function choose(item: MediaItem): void {
  shown.value = { state: 'found', item };
  model.value = item.id;
  picking.value = false;
}

function clear(): void {
  model.value = null;
}

const describedBy = (): string | undefined =>
  [props.hint ? hintId : null, props.error ? errorId : null].filter((id) => id !== null).join(' ') || undefined;
</script>

<template>
  <div
    role="group"
    :aria-labelledby="labelId"
    :aria-describedby="describedBy()"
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
        'flex flex-wrap items-center gap-3 rounded-md border bg-surface p-2',
        error ? 'border-err-ink' : 'border-line',
      ]"
    >
      <template v-if="shown.state === 'found'">
        <img
          :src="assetUrl(shown.item.id)"
          :alt="altOf(shown.item)"
          :width="shown.item.width ?? undefined"
          :height="shown.item.height ?? undefined"
          class="size-16 shrink-0 rounded object-cover"
        />
        <p class="min-w-0 flex-1 truncate text-sm text-fg">
          {{ shown.item.title || shown.item.filenameOriginal }}
        </p>
      </template>
      <p
        v-else-if="shown.state === 'loading'"
        class="flex-1 text-sm text-fg-2"
      >
        Chargement de l’image…
      </p>
      <p
        v-else-if="shown.state === 'missing'"
        class="flex-1 text-sm text-err-ink"
      >
        L’image choisie n’existe plus dans la médiathèque. Choisissez-en une autre, ou retirez-la.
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
        Aucune image.
      </p>

      <div class="flex gap-2">
        <Button
          size="sm"
          @click="picking = true"
        >
          {{ shown.state === 'empty' ? 'Choisir une image' : 'Changer' }}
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

    <MediaPickerDialog
      :open="picking"
      :current="currentId()"
      @close="picking = false"
      @choose="choose"
    />
  </div>
</template>
