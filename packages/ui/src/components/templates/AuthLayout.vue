<!-- @statut mvp -->
<script setup lang="ts">
// Le cadre d'une page qu'on voit avant d'être connecté : une carte centrée, sans navigation.
// `name` est le nom du produit, en texte : Atelier n'a pas encore de logo.
defineProps<{
  name: string;
  title: string;
  description?: string;
}>();
</script>

<template>
  <main class="grid min-h-screen place-items-center bg-canvas px-4 py-12">
    <div class="flex w-full max-w-sm flex-col gap-6">
      <p class="text-center text-lg font-semibold tracking-tight text-fg">
        {{ name }}
      </p>
      <div class="rounded-xl border border-line bg-surface p-8">
        <h1 class="text-[22px] font-semibold tracking-tight text-fg">
          {{ title }}
        </h1>
        <p
          v-if="description"
          class="mt-1 text-sm text-fg-2"
        >
          {{ description }}
        </p>
        <div class="mt-6">
          <slot />
        </div>
      </div>
      <slot name="footer" />
    </div>
  </main>
</template>
