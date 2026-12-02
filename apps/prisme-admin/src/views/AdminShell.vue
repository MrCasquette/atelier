<script setup lang="ts">
import Alert from '@repo/ui/components/atoms/Alert.vue';
import NavLink from '@repo/ui/components/molecules/NavLink.vue';
import ToastRegion from '@repo/ui/components/organisms/ToastRegion.vue';
import UserMenu from '@repo/ui/components/organisms/UserMenu.vue';
import AdminLayout from '@repo/ui/components/templates/AdminLayout.vue';
import { computed, ref } from 'vue';
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router';
import { useAuth } from '@/composables/useAuth';

// Le cadre de toutes les pages connectées. Chaque écran ajoute ici son lien en arrivant : on ne
// montre pas de lien vers une page qui n'existe pas.
const router = useRouter();
const route = useRoute();
const auth = useAuth();

const fullName = computed(() => {
  const user = auth.user.value;
  return user ? `${user.firstName} ${user.lastName}` : '';
});

const failure = ref<string | undefined>(undefined);
const leaving = ref(false);

async function logout(): Promise<void> {
  failure.value = undefined;
  leaving.value = true;
  const closed = await auth.logout();
  leaving.value = false;
  if (closed) {
    await router.replace({ name: 'login' });
    return;
  }
  failure.value = 'La session n’a pas pu être fermée. Réessayez.';
}
</script>

<template>
  <AdminLayout name="Prisme">
    <template #nav>
      <RouterLink
        v-slot="{ href, navigate, isExactActive }"
        :to="{ name: 'home' }"
        custom
      >
        <NavLink
          :href="href"
          :active="isExactActive"
          @click="navigate"
        >
          Accueil
        </NavLink>
      </RouterLink>
      <RouterLink
        v-slot="{ href, navigate, isActive }"
        :to="{ name: 'pages' }"
        custom
      >
        <NavLink
          :href="href"
          :active="isActive || route.meta.section === 'pages'"
          @click="navigate"
        >
          Pages
        </NavLink>
      </RouterLink>
      <RouterLink
        v-slot="{ href, navigate, isActive }"
        :to="{ name: 'media' }"
        custom
      >
        <NavLink
          :href="href"
          :active="isActive"
          @click="navigate"
        >
          Médiathèque
        </NavLink>
      </RouterLink>
      <RouterLink
        v-slot="{ href, navigate, isActive }"
        :to="{ name: 'blocks' }"
        custom
      >
        <NavLink
          :href="href"
          :active="isActive"
          @click="navigate"
        >
          Blocs
        </NavLink>
      </RouterLink>
      <RouterLink
        v-slot="{ href, navigate, isActive }"
        :to="{ name: 'site-settings' }"
        custom
      >
        <NavLink
          :href="href"
          :active="isActive"
          @click="navigate"
        >
          Réglages du site
        </NavLink>
      </RouterLink>
      <RouterLink
        v-slot="{ href, navigate, isActive }"
        :to="{ name: 'api-keys' }"
        custom
      >
        <NavLink
          :href="href"
          :active="isActive"
          @click="navigate"
        >
          Clés d’API
        </NavLink>
      </RouterLink>
    </template>
    <template #user>
      <UserMenu
        v-if="auth.user.value"
        :name="fullName"
        :email="auth.user.value.email"
        :logging-out="leaving"
        @logout="logout"
      />
    </template>
    <Alert
      v-if="failure"
      variant="error"
    >
      {{ failure }}
    </Alert>
    <RouterView />
    <ToastRegion />
  </AdminLayout>
</template>
