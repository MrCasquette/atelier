<!-- @statut mvp -->
<script setup lang="ts">
import {
  ACCENTS,
  APPEARANCES,
  useAppearance,
  type Accent,
  type Appearance,
} from '../../composables/useAppearance';
import Select from '../atoms/Select.vue';
import FormField from './FormField.vue';

// Les deux réglages de l'utilisateur (ADR-0078), branchés sur `useAppearance` : le composant les lit
// et les écrit lui-même, l'application n'a qu'à avoir appelé `bindAppearance` au démarrage.
const { appearance, accent, setAppearance, setAccent } = useAppearance();

const appearanceLabels: Record<Appearance, string> = { system: 'Système', light: 'Clair', dark: 'Sombre' };
const accentLabels: Record<Accent, string> = { lavande: 'Lavande', abricot: 'Abricot', sauge: 'Sauge' };
const appearanceOptions = APPEARANCES.map((value) => ({ value, label: appearanceLabels[value] }));
const accentOptions = ACCENTS.map((value) => ({ value, label: accentLabels[value] }));

// Une valeur hors liste ne peut pas sortir d'un `<select>` bâti sur la liste, mais le type de
// l'événement est `string` : on retrouve l'élément de la liste plutôt que de l'affirmer.
function onAppearance(value: string | undefined): void {
  const found = APPEARANCES.find((a) => a === value);
  if (found) setAppearance(found);
}

function onAccent(value: string | undefined): void {
  const found = ACCENTS.find((a) => a === value);
  if (found) setAccent(found);
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <FormField
      v-slot="field"
      label="Apparence"
    >
      <Select
        v-bind="field"
        :model-value="appearance"
        :options="appearanceOptions"
        @update:model-value="onAppearance"
      />
    </FormField>
    <FormField
      v-slot="field"
      label="Accent"
    >
      <Select
        v-bind="field"
        :model-value="accent"
        :options="accentOptions"
        @update:model-value="onAccent"
      />
    </FormField>
  </div>
</template>
