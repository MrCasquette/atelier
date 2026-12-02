<!-- @statut mvp -->
<script setup lang="ts">
// Un lien de la navigation. Le composant ne connaît aucun routeur : l'application lui donne l'adresse
// et dit si c'est la page courante, et garde la navigation à elle (écouteur `click`, qui passe sur le
// lien). Avec vue-router :
//
//   <RouterLink v-slot="{ href, navigate, isActive }" :to="{ name: 'home' }" custom>
//     <NavLink :href="href" :active="isActive" @click="navigate">Accueil</NavLink>
//   </RouterLink>
defineProps<{
  href: string;
  /** Vrai sur la page courante : le lien est alors annoncé comme tel et se distingue des autres. */
  active?: boolean;
}>();
</script>

<template>
  <a
    :href="href"
    :aria-current="active ? 'page' : undefined"
    :class="[
      'flex h-9 items-center rounded-md px-3 text-[13px] font-medium',
      active ? 'bg-primary-soft font-semibold text-primary-ink' : 'text-fg-2 hover:bg-surface-2 hover:text-fg',
    ]"
  >
    <slot />
  </a>
</template>
