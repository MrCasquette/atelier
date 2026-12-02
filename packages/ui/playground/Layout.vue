<script setup lang="ts">
import { ref } from 'vue';
import NavLink from '../src/components/molecules/NavLink.vue';
import UserMenu from '../src/components/organisms/UserMenu.vue';
import AdminLayout from '../src/components/templates/AdminLayout.vue';

// Le gabarit des pages connectées, avec de fausses pages : `/layout.html` dans le catalogue.
const current = ref('home');
const pages = [
  { key: 'home', label: 'Accueil' },
  { key: 'pages', label: 'Pages' },
  { key: 'media', label: 'Médias' },
];
</script>

<template>
  <AdminLayout name="Prisme">
    <template #nav>
      <NavLink
        v-for="page in pages"
        :key="page.key"
        :href="`#${page.key}`"
        :active="current === page.key"
        @click.prevent="current = page.key"
      >
        {{ page.label }}
      </NavLink>
    </template>
    <template #user>
      <UserMenu
        name="Ada Lovelace"
        email="ada@example.org"
      />
    </template>
    <h1 class="text-[22px] font-semibold tracking-tight text-fg">
      {{ pages.find((p) => p.key === current)?.label }}
    </h1>
    <p class="text-sm text-fg-2">
      Contenu de la page.
    </p>
  </AdminLayout>
</template>
