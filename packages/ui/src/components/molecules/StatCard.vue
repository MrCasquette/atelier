<!-- @statut mvp -->
<script setup lang="ts">
// Un chiffre et ce qu'il compte, qui mène à l'écran où le détailler. Comme `NavLink`, le composant ne
// connaît aucun routeur : l'application donne l'adresse et garde la navigation (écouteur `click`).
// Le chiffre vient avant le libellé, à l'œil comme à la lecture : « 12 Pages ».
defineProps<{
  label: string;
  value: number;
  href: string;
}>();
</script>

<template>
  <a
    :href="href"
    class="flex flex-col gap-1 rounded-xl border border-line bg-surface px-5 py-4 hover:bg-surface-2"
  >
    <!-- L'espace est écrit : sans lui, le nom du lien se lirait « 12Pages ». -->
    <span class="text-[28px] font-semibold tabular-nums leading-tight text-fg">{{ value }}</span>{{ ' ' }}<span class="text-sm text-fg-2">{{ label }}</span>
  </a>
</template>
