<!-- @statut mvp -->
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId } from 'vue';
import IconButton from '../atoms/IconButton.vue';

// Le cadre d'une page qu'on voit une fois connecté : barre latérale de navigation, barre du haut pour
// la personne connectée, contenu. Sur un écran étroit, la barre latérale se replie derrière un bouton.
// `name` est le nom du produit, en texte : Atelier n'a pas encore de logo.
defineProps<{ name: string }>();

const navId = useId();
const navOpen = ref(false);

function closeNav(): void {
  navOpen.value = false;
}

// Choisir une page referme la navigation : le lien est dans la navigation, la page change derrière.
function onNavClick(event: MouseEvent): void {
  if (event.target instanceof Element && event.target.closest('a')) closeNav();
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && navOpen.value) closeNav();
}

onMounted(() => document.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown));
</script>

<template>
  <div class="min-h-screen bg-canvas">
    <!-- Premier élément atteint au clavier : passe la navigation, qu'il faudrait sinon retraverser à chaque page. -->
    <a
      href="#contenu"
      class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-30 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:text-fg"
    >
      Aller au contenu
    </a>

    <aside
      :class="[
        'fixed inset-y-0 left-0 z-10 flex w-60 flex-col gap-6 border-r border-line bg-surface p-4',
        'md:translate-x-0',
        // Replié, il sort de l'écran et du parcours au clavier (`invisible`), sinon on tabulerait dans le vide.
        navOpen ? 'translate-x-0' : 'max-md:invisible -translate-x-full',
      ]"
    >
      <p class="px-3 text-lg font-semibold tracking-tight text-fg">
        {{ name }}
      </p>
      <nav
        :id="navId"
        aria-label="Navigation principale"
        class="flex flex-col gap-1"
        @click="onNavClick"
      >
        <slot name="nav" />
      </nav>
    </aside>

    <div
      v-if="navOpen"
      class="fixed inset-0 z-[5] bg-fg/40 md:hidden"
      aria-hidden="true"
      @click="closeNav"
    />

    <div class="md:pl-60">
      <header class="flex h-14 items-center justify-between gap-3 border-b border-line bg-surface px-4">
        <IconButton
          class="md:hidden"
          label="Ouvrir la navigation"
          :aria-expanded="navOpen ? 'true' : 'false'"
          :aria-controls="navId"
          @click="navOpen = !navOpen"
        >
          <svg
            class="size-4"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M2.5 4h11M2.5 8h11M2.5 12h11"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
            />
          </svg>
        </IconButton>
        <div class="ml-auto">
          <slot name="user" />
        </div>
      </header>
      <main
        id="contenu"
        tabindex="-1"
        class="mx-auto flex max-w-5xl flex-col gap-6 p-4 focus:outline-none sm:p-8"
      >
        <slot />
      </main>
    </div>
  </div>
</template>
