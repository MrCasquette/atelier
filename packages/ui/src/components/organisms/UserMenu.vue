<!-- @statut mvp -->
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId } from 'vue';
import Button from '../atoms/Button.vue';
import AppearanceSettings from '../molecules/AppearanceSettings.vue';

// Le menu de la personne connectée : qui elle est, ses réglages d'apparence, la déconnexion. C'est un
// bouton qui déplie un panneau (motif « disclosure »), pas un `role="menu"` : le panneau contient des
// champs, et un vrai menu exigerait une navigation aux flèches qui les rendrait inaccessibles.
defineProps<{
  name: string;
  email: string;
  /** Vrai pendant que la fermeture de session est en cours. */
  loggingOut?: boolean;
}>();

const emit = defineEmits<{ logout: [] }>();

const panelId = useId();
const open = ref(false);
const root = ref<HTMLElement | null>(null);
const trigger = ref<InstanceType<typeof Button> | null>(null);

function close(restoreFocus: boolean): void {
  open.value = false;
  if (restoreFocus) trigger.value?.$el.focus();
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || !open.value) return;
  event.stopPropagation();
  close(true);
}

// Le focus qui sort du composant (Tab) le referme, ainsi qu'un clic ailleurs sur la page. Un clic dans
// le panneau, sur du texte, ne le ferme pas : c'est `pointerdown` qu'on écoute, pas la perte de focus.
function onFocusout(event: FocusEvent): void {
  const next = event.relatedTarget;
  if (open.value && next instanceof Node && !root.value?.contains(next)) close(false);
}

function onPointerdown(event: PointerEvent): void {
  if (open.value && event.target instanceof Node && !root.value?.contains(event.target)) close(false);
}

onMounted(() => document.addEventListener('pointerdown', onPointerdown));
onBeforeUnmount(() => document.removeEventListener('pointerdown', onPointerdown));
</script>

<template>
  <div
    ref="root"
    class="relative"
    @keydown="onKeydown"
    @focusout="onFocusout"
  >
    <Button
      ref="trigger"
      variant="ghost"
      :aria-expanded="open ? 'true' : 'false'"
      :aria-controls="panelId"
      @click="open = !open"
    >
      <span class="max-w-40 truncate">{{ name }}</span>
      <svg
        class="size-4"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M4 6l4 4 4-4"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </Button>
    <div
      v-if="open"
      :id="panelId"
      role="group"
      aria-label="Compte et réglages"
      class="absolute right-0 z-20 mt-2 flex w-72 flex-col gap-4 rounded-xl border border-line bg-surface p-4 shadow-float"
    >
      <div class="min-w-0">
        <p class="truncate text-sm font-semibold text-fg">
          {{ name }}
        </p>
        <p class="truncate text-xs text-fg-2">
          {{ email }}
        </p>
      </div>
      <AppearanceSettings />
      <Button
        class="w-full"
        :loading="loggingOut"
        @click="emit('logout')"
      >
        Se déconnecter
      </Button>
    </div>
  </div>
</template>
