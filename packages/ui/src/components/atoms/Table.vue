<!-- @statut mvp -->
<script setup lang="ts">
// Un tableau de données : le gabarit de ses cellules, rien de plus. Le contenu s'écrit en `<thead>` et
// `<tbody>` natifs, dans l'emplacement. `caption` nomme le tableau pour les lecteurs d'écran, sans
// l'afficher. Sur écran étroit, le tableau défile dans son cadre plutôt que de déborder de la page.
defineProps<{ caption: string }>();
</script>

<template>
  <div class="overflow-x-auto rounded-xl border border-line bg-surface">
    <table
      class="w-full border-collapse text-left text-sm text-fg [&_td]:border-t [&_td]:border-line [&_td]:px-4 [&_td]:py-3 [&_th]:px-4 [&_th]:py-2.5 [&_th]:text-xs [&_th]:font-semibold [&_th]:text-fg-2 [&_thead]:bg-surface-2"
    >
      <caption class="sr-only">
        {{ caption }}
      </caption>
      <slot />
    </table>
  </div>
</template>
