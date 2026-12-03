<script setup lang="ts">
import Alert from '@repo/ui/components/atoms/Alert.vue';
import Button from '@repo/ui/components/atoms/Button.vue';
import Spinner from '@repo/ui/components/atoms/Spinner.vue';
import StatCard from '@repo/ui/components/molecules/StatCard.vue';
import { computed, onMounted } from 'vue';
import { RouterLink, type RouteLocationRaw } from 'vue-router';
import { useAuth } from '@/composables/useAuth';
import { useDashboard } from '@/composables/useDashboard';
import { siteHref } from '@/lib/identity';

// L'accueil : le site d'un coup d'œil. Chaque chiffre mène à l'écran qui le détaille. D'autres
// cartes viendront (le référencement, une fois retravaillé côté pages) : ce sont des cartes de plus,
// pas un mécanisme d'extension.
const auth = useAuth();
const { dashboard, loading, loadError, load } = useDashboard();

onMounted(load);

const siteLink = computed(() => siteHref(dashboard.value?.siteUrl ?? null));

interface Stat {
  key: string;
  label: string;
  value: number;
  to: RouteLocationRaw;
}

const stats = computed<Stat[]>(() => {
  const counts = dashboard.value?.counts;
  if (!counts) return [];
  const all: (Stat | null)[] = [
    { key: 'pages', label: 'Pages', value: counts.pages, to: { name: 'pages' } },
    // `null` : ce compte n'a pas le droit de lire la médiathèque. La carte se tait.
    counts.media === null ? null : { key: 'media', label: 'Médias', value: counts.media, to: { name: 'media' } },
    { key: 'blocks', label: 'Blocs', value: counts.blocks, to: { name: 'blocks' } },
    { key: 'components', label: 'Composants réutilisables', value: counts.components, to: { name: 'blocks' } },
  ];
  return all.filter((stat): stat is Stat => stat !== null);
});
</script>

<template>
  <div class="flex flex-col gap-6">
    <h1 class="text-[22px] font-semibold tracking-tight text-fg">
      Bonjour{{ auth.user.value ? ` ${auth.user.value.firstName}` : '' }}
    </h1>

    <div
      v-if="loading"
      class="flex items-center gap-2 text-sm text-fg-2"
      role="status"
    >
      <Spinner />
      Chargement de l’accueil…
    </div>

    <Alert
      v-else-if="loadError"
      variant="error"
    >
      <div class="flex flex-wrap items-center justify-between gap-3">
        <span>{{ loadError }}</span>
        <Button
          size="sm"
          @click="load"
        >
          Réessayer
        </Button>
      </div>
    </Alert>

    <template v-else-if="dashboard">
      <p class="text-sm text-fg-2">
        Adresse du site :
        <a
          v-if="siteLink"
          :href="siteLink"
          target="_blank"
          rel="noopener noreferrer"
          class="font-medium text-primary-ink underline"
        >{{ siteLink }}</a>
        <span
          v-else-if="dashboard.siteUrl"
          class="font-medium text-fg"
        >{{ dashboard.siteUrl }}</span>
        <RouterLink
          v-else
          :to="{ name: 'site-settings' }"
          class="font-medium text-primary-ink underline"
        >
          à remplir
        </RouterLink>
      </p>

      <ul
        class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        aria-label="Le site en chiffres"
      >
        <li
          v-for="stat in stats"
          :key="stat.key"
        >
          <RouterLink
            v-slot="{ href, navigate }"
            :to="stat.to"
            custom
          >
            <StatCard
              :label="stat.label"
              :value="stat.value"
              :href="href"
              @click="navigate"
            />
          </RouterLink>
        </li>
      </ul>
    </template>
  </div>
</template>
