<script setup lang="ts">
import Alert from '@repo/ui/components/atoms/Alert.vue';
import Badge from '@repo/ui/components/atoms/Badge.vue';
import Button from '@repo/ui/components/atoms/Button.vue';
import Spinner from '@repo/ui/components/atoms/Spinner.vue';
import Table from '@repo/ui/components/atoms/Table.vue';
import Disclosure from '@repo/ui/components/molecules/Disclosure.vue';
import EmptyState from '@repo/ui/components/molecules/EmptyState.vue';
import PageHeader from '@repo/ui/components/molecules/PageHeader.vue';
import { computed, onMounted } from 'vue';
import { useRegistry } from '@/composables/useRegistry';
import { fieldCountLabel, fieldTypeLabel } from '@/lib/blocks';

const { sections, components, loading, loadError, load } = useRegistry();

onMounted(load);

const groups = computed(() => [
  {
    key: 'sections',
    title: 'Blocs',
    description: 'Ce qu’on assemble pour composer une page.',
    entries: sections.value,
  },
  {
    key: 'components',
    title: 'Composants réutilisables',
    description: 'Des ensembles de champs que les blocs reprennent.',
    entries: components.value,
  },
]);

const isEmpty = computed(() => sections.value.length === 0 && components.value.length === 0);
</script>

<template>
  <PageHeader
    title="Blocs"
    description="Les blocs se déclarent dans le code de votre projet. Cette page les montre tels que Prisme les connaît ; pour les modifier, changez le code puis poussez-le."
  />

  <div
    v-if="loading"
    class="flex items-center gap-2 text-sm text-fg-2"
    role="status"
  >
    <Spinner />
    Chargement des blocs…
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

  <EmptyState
    v-else-if="isEmpty"
    title="Aucun bloc déclaré"
    description="Déclarez des blocs dans le code de votre projet, puis poussez-les vers Prisme : ils apparaîtront ici."
  />

  <template v-else>
    <template
      v-for="group in groups"
      :key="group.key"
    >
      <section
        v-if="group.entries.length > 0"
        class="flex flex-col gap-3"
        :aria-labelledby="`groupe-${group.key}`"
      >
        <div>
          <h2
            :id="`groupe-${group.key}`"
            class="text-[15px] font-semibold text-fg"
          >
            {{ group.title }}
          </h2>
          <p class="text-sm text-fg-2">
            {{ group.description }}
          </p>
        </div>
        <Disclosure
          v-for="entry in group.entries"
          :key="entry.name"
          :title="entry.title"
          :description="`${entry.name} · ${fieldCountLabel(entry.definition.fields.length)}`"
        >
          <p
            v-if="entry.definition.fields.length === 0"
            class="text-sm text-fg-2"
          >
            Ce bloc n’a aucun champ.
          </p>
          <Table
            v-else
            :caption="`Champs de « ${entry.title} »`"
          >
            <thead>
              <tr>
                <th scope="col">
                  Champ
                </th>
                <th scope="col">
                  Type
                </th>
                <th scope="col">
                  Saisie
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="field in entry.definition.fields"
                :key="field.name"
              >
                <td>
                  <p class="font-medium">
                    {{ field.label ?? field.name }}
                  </p>
                  <p class="font-mono text-xs text-fg-3">
                    {{ field.name }}
                  </p>
                  <p
                    v-if="field.hint"
                    class="mt-1 text-xs text-fg-2"
                  >
                    {{ field.hint }}
                  </p>
                </td>
                <td class="text-fg-2">
                  {{ fieldTypeLabel(field) }}
                </td>
                <td>
                  <Badge :variant="field.required ? 'brand' : 'neutral'">
                    {{ field.required ? 'Obligatoire' : 'Facultatif' }}
                  </Badge>
                </td>
              </tr>
            </tbody>
          </Table>
        </Disclosure>
      </section>
    </template>
  </template>
</template>
