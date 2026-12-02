<!-- @statut mvp -->
<script setup lang="ts">
import { computed, useId } from 'vue';
import Label from '../atoms/Label.vue';

// Relie le libellé, l'aide et l'erreur au champ qu'on lui donne. Le champ reçoit ce qu'il lui faut par
// la portée de l'emplacement :
//
//   <FormField v-slot="field" label="Titre" :error="errors.title">
//     <Input v-bind="field" v-model="title" />
//   </FormField>
const props = defineProps<{
  label: string;
  required?: boolean;
  help?: string;
  error?: string;
}>();

const id = useId();
const helpId = `${id}-help`;
const errorId = `${id}-error`;

// Un objet et non des `:aria-…` sur `<slot>` : le compilateur de Vue met en camelCase le nom d'une
// propriété d'emplacement, et le champ ne recevrait jamais `aria-describedby`.
const field = computed(() => {
  const ids: string[] = [];
  if (props.help) ids.push(helpId);
  if (props.error) ids.push(errorId);
  return {
    id,
    'aria-describedby': ids.length > 0 ? ids.join(' ') : undefined,
    'aria-required': props.required ? 'true' : undefined,
    invalid: Boolean(props.error),
  };
});
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <Label
      :for="id"
      :required="required"
    >
      {{ label }}
    </Label>
    <slot v-bind="field" />
    <p
      v-if="help"
      :id="helpId"
      class="text-xs text-fg-3"
    >
      {{ help }}
    </p>
    <!-- Toujours présente : un message qui apparaît dans une zone déjà là est annoncé. -->
    <div aria-live="polite">
      <p
        v-if="error"
        :id="errorId"
        class="text-xs text-err-ink"
      >
        <span class="sr-only">Erreur : </span>{{ error }}
      </p>
    </div>
  </div>
</template>
