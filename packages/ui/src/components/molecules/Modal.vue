<!-- @statut mvp -->
<script setup lang="ts">
import { onMounted, useId, useTemplateRef, watch } from 'vue';

// Une fenêtre modale sur l'élément natif `<dialog>` : le navigateur fournit le piège à focus, l'inertie
// du reste de la page et le retour du focus à l'élément qui l'a ouverte. Le composant n'ajoute que
// l'état `open` du parent, et son titre comme nom accessible.
//
// Échap et le clic sur le fond demandent la fermeture par `close` ; c'est le parent qui ferme, en
// passant `open` à faux. `dismissible` à faux les retire : pour une fenêtre qu'on ne doit pas quitter
// par mégarde, comme celle qui montre un secret une seule fois.
//
// `size` élargit la fenêtre pour ce qui se parcourt (une grille d'images) ; un formulaire garde la
// largeur par défaut, qui tient la ligne lisible.
type ModalSize = 'md' | 'lg';

const SIZE_CLASSES: Record<ModalSize, string> = {
  md: 'max-w-lg',
  lg: 'max-w-3xl',
};

const props = withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    description?: string;
    dismissible?: boolean;
    size?: ModalSize;
  }>(),
  { description: undefined, dismissible: true, size: 'md' },
);

const emit = defineEmits<{ close: [] }>();

const dialog = useTemplateRef<HTMLDialogElement>('dialog');
const titleId = useId();
const descriptionId = useId();

function sync(): void {
  const element = dialog.value;
  if (!element) return;
  if (props.open && !element.open) element.showModal();
  if (!props.open && element.open) element.close();
}

onMounted(sync);
watch(() => props.open, sync);

// Échap : le navigateur fermerait de lui-même, hors du contrôle du parent. On reprend la main.
function onCancel(event: Event): void {
  event.preventDefault();
  if (props.dismissible) emit('close');
}

// Un clic sur le fond tombe sur le `<dialog>` lui-même, jamais sur son contenu.
function onClick(event: MouseEvent): void {
  if (props.dismissible && event.target === dialog.value) emit('close');
}
</script>

<template>
  <!-- Le fond porte le clic de fermeture ; le clavier a Échap, d'où l'absence d'équivalent clavier. -->
  <dialog
    ref="dialog"
    :aria-labelledby="titleId"
    :aria-describedby="description ? descriptionId : undefined"
    :class="['m-auto w-[calc(100%-2rem)] rounded-xl border border-line bg-surface p-0 text-fg shadow-float backdrop:bg-fg/40', SIZE_CLASSES[size]]"
    @cancel="onCancel"
    @click="onClick"
  >
    <div
      v-if="open"
      class="flex flex-col gap-4 p-6"
    >
      <header class="flex flex-col gap-1">
        <h2
          :id="titleId"
          class="text-lg font-semibold tracking-tight text-fg"
        >
          {{ title }}
        </h2>
        <p
          v-if="description"
          :id="descriptionId"
          class="text-sm text-fg-2"
        >
          {{ description }}
        </p>
      </header>
      <slot />
      <footer
        v-if="$slots.footer"
        class="flex flex-wrap justify-end gap-2"
      >
        <slot name="footer" />
      </footer>
    </div>
  </dialog>
</template>
