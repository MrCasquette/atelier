<script setup lang="ts">
import { useAuth } from '@/composables/useAuth';

// Page d'attente : elle disparaît quand le premier écran de contenu prend sa place.
const auth = useAuth();
</script>

<template>
  <h1 class="text-[22px] font-semibold tracking-tight text-fg">
    Bienvenue{{ auth.user.value ? `, ${auth.user.value.firstName}` : '' }}
  </h1>
  <p class="text-sm text-fg-2">
    Le contenu de votre site s’administrera ici.
  </p>
</template>
