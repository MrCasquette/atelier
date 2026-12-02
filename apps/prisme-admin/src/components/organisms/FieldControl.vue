<script setup lang="ts">
import Button from '@repo/ui/components/atoms/Button.vue';
import Checkbox from '@repo/ui/components/atoms/Checkbox.vue';
import Input from '@repo/ui/components/atoms/Input.vue';
import Select from '@repo/ui/components/atoms/Select.vue';
import Toggle from '@repo/ui/components/atoms/Toggle.vue';
import FormField from '@repo/ui/components/molecules/FormField.vue';
import { computed, inject } from 'vue';
import type { Field } from '@/lib/blocks';
import { fieldTypeLabel } from '@/lib/blocks';
import { emptyFields, isRecord, moveItem, type SectionData } from '@/lib/sections';
import ImageField from './ImageField.vue';
import ProseEditor from './ProseEditor.vue';
import RefField from './RefField.vue';
import { issuesKey, registryKey } from './sections-context';

// Le contrôle d'UN champ de bloc, choisi d'après son type. Il se rappelle lui-même pour les champs qui
// en contiennent d'autres (composant, liste, groupe répétable). `pointer` est l'adresse du champ depuis
// la liste des sections (`/2/titre`) : c'est elle que le serveur cite quand il refuse une valeur.
const props = defineProps<{ field: Field; pointer: string }>();

const model = defineModel<unknown>();

const registry = inject(registryKey);
const issues = inject(issuesKey, {});

const label = computed(() => props.field.label ?? props.field.name);
const error = computed(() => issues[props.pointer]);

// ── Valeurs lues du modèle, réduites par garde : le modèle est une frontière, pas un type ──────
const text = computed(() => (typeof model.value === 'string' ? model.value : ''));
const flag = computed(() => model.value === true);
const numberText = computed(() => (typeof model.value === 'number' ? String(model.value) : ''));
const chosen = computed(() =>
  Array.isArray(model.value) ? model.value.filter((v): v is string => typeof v === 'string') : [],
);
const record = computed<SectionData>(() => (isRecord(model.value) ? model.value : {}));
const items = computed<unknown[]>(() => (Array.isArray(model.value) ? model.value : []));

function onNumber(value: string | undefined): void {
  if (value === undefined || value === '') model.value = null;
  else {
    const parsed = Number(value);
    model.value = Number.isFinite(parsed) ? parsed : null;
  }
}

function toggleChoice(value: string, checked: boolean): void {
  model.value = checked ? [...chosen.value, value] : chosen.value.filter((v) => v !== value);
}

// ── Groupes : composant, liste de composants, groupe répétable ─────────────────────────────────
// Les champs que contient un élément : ceux du composant nommé, ou ceux du groupe lui-même.
const innerFields = computed<readonly Field[]>(() => {
  const field = props.field;
  switch (field.kind) {
    case 'component':
    case 'list':
      return registry?.components[field.of]?.fields ?? [];
    case 'repeater':
      return field.fields;
    default:
      return [];
  }
});

const componentKnown = computed(() => {
  const field = props.field;
  return (field.kind === 'component' || field.kind === 'list') && registry?.components[field.of] !== undefined;
});

function blankItem(): SectionData {
  return registry ? emptyFields(innerFields.value, registry) : {};
}

function setIn(source: unknown, name: string, value: unknown): SectionData {
  return { ...(isRecord(source) ? source : {}), [name]: value };
}

function setItem(index: number, value: unknown): void {
  model.value = items.value.map((item, i) => (i === index ? value : item));
}

function addItem(): void {
  model.value = [...items.value, blankItem()];
}

function removeItem(index: number): void {
  model.value = items.value.filter((_, i) => i !== index);
}

function moveBy(index: number, delta: number): void {
  model.value = moveItem(items.value, index, index + delta);
}

const choiceOptions = computed(() => (props.field.kind === 'enum' ? props.field.options : []));
const limits = computed(() =>
  props.field.kind === 'list' || props.field.kind === 'repeater'
    ? { min: props.field.min, max: props.field.max }
    : { min: undefined, max: undefined },
);
const canAdd = computed(() => limits.value.max === undefined || items.value.length < limits.value.max);
</script>

<template>
  <!-- Texte, nombre, date, heure : un champ de saisie simple. -->
  <FormField
    v-if="field.kind === 'text' || field.kind === 'number' || field.kind === 'date'"
    v-slot="slot"
    :label="label"
    :required="field.required"
    :help="field.hint"
    :error="error"
  >
    <Input
      v-if="field.kind === 'text'"
      v-bind="slot"
      :model-value="text"
      :placeholder="field.placeholder"
      :maxlength="field.maxLength"
      @update:model-value="model = $event"
    />
    <Input
      v-else-if="field.kind === 'number'"
      v-bind="slot"
      type="number"
      :model-value="numberText"
      :placeholder="field.placeholder"
      :min="field.min"
      :max="field.max"
      :step="field.integer ? 1 : 'any'"
      @update:model-value="onNumber"
    />
    <Input
      v-else
      v-bind="slot"
      :type="field.time ? 'datetime-local' : 'date'"
      :model-value="text"
      @update:model-value="model = $event"
    />
  </FormField>

  <!-- Texte enrichi : la source, son aperçu, et ce qui ne va pas. -->
  <FormField
    v-else-if="field.kind === 'richText'"
    v-slot="slot"
    :label="label"
    :required="field.required"
    :help="field.hint"
    :error="error"
  >
    <ProseEditor
      v-bind="slot"
      :model-value="text"
      @update:model-value="model = $event"
    />
  </FormField>

  <!-- Image : un fichier de la médiathèque, par son identifiant. -->
  <ImageField
    v-else-if="field.kind === 'image'"
    v-model="model"
    :label="label"
    :hint="field.hint"
    :required="field.required"
    :error="error"
  />

  <!-- Lien : une entité d'une cible (une page), par son identifiant. -->
  <RefField
    v-else-if="field.kind === 'ref'"
    v-model="model"
    :label="label"
    :target="field.to"
    :hint="field.hint"
    :required="field.required"
    :error="error"
  />

  <!-- Oui / non. -->
  <div
    v-else-if="field.kind === 'boolean'"
    class="flex flex-col gap-1"
  >
    <Toggle
      :model-value="flag"
      @update:model-value="model = $event === true"
    >
      {{ label }}
    </Toggle>
    <p
      v-if="field.hint"
      class="text-xs text-fg-3"
    >
      {{ field.hint }}
    </p>
  </div>

  <!-- Choix unique. -->
  <FormField
    v-else-if="field.kind === 'enum' && !field.multiple"
    v-slot="slot"
    :label="label"
    :required="field.required"
    :help="field.hint"
    :error="error"
  >
    <Select
      v-bind="slot"
      :model-value="text"
      :options="choiceOptions"
      placeholder="Choisir…"
      @update:model-value="model = $event"
    />
  </FormField>

  <!-- Choix multiples : une case par option. -->
  <fieldset
    v-else-if="field.kind === 'enum'"
    class="flex flex-col gap-2"
  >
    <legend class="mb-1 text-[13px] font-medium text-fg">
      {{ label }}<span
        v-if="field.required"
        aria-hidden="true"
      > *</span>
    </legend>
    <Checkbox
      v-for="option in choiceOptions"
      :key="option.value"
      :model-value="chosen.includes(option.value)"
      @update:model-value="toggleChoice(option.value, $event === true)"
    >
      {{ option.label }}
    </Checkbox>
    <p
      v-if="field.hint"
      class="text-xs text-fg-3"
    >
      {{ field.hint }}
    </p>
    <p
      v-if="error"
      class="text-xs text-err-ink"
    >
      <span class="sr-only">Erreur : </span>{{ error }}
    </p>
  </fieldset>

  <!-- Composant : un groupe de champs, une seule fois. -->
  <fieldset
    v-else-if="field.kind === 'component'"
    class="flex flex-col gap-3 rounded-md border border-line p-3"
  >
    <legend class="px-1 text-[13px] font-medium text-fg">
      {{ label }}
    </legend>
    <p
      v-if="field.hint"
      class="text-xs text-fg-3"
    >
      {{ field.hint }}
    </p>
    <p
      v-if="!componentKnown"
      class="text-sm text-fg-2"
    >
      Le composant « {{ field.of }} » n’existe plus dans les définitions : sa valeur est conservée telle quelle.
    </p>
    <FieldControl
      v-for="inner in innerFields"
      :key="inner.name"
      :field="inner"
      :pointer="`${pointer}/${inner.name}`"
      :model-value="record[inner.name]"
      @update:model-value="model = setIn(model, inner.name, $event)"
    />
  </fieldset>

  <!-- Liste de composants, groupe répétable : des éléments qu'on ajoute, ordonne et retire. -->
  <fieldset
    v-else-if="field.kind === 'list' || field.kind === 'repeater'"
    class="flex flex-col gap-3"
  >
    <legend class="mb-1 text-[13px] font-medium text-fg">
      {{ label }}
    </legend>
    <p
      v-if="field.hint"
      class="text-xs text-fg-3"
    >
      {{ field.hint }}
    </p>
    <p
      v-if="field.kind === 'list' && !componentKnown"
      class="text-sm text-fg-2"
    >
      Le composant « {{ field.of }} » n’existe plus dans les définitions : la liste est conservée telle quelle.
    </p>
    <template v-else>
      <ol class="flex flex-col gap-3">
        <li
          v-for="(item, index) in items"
          :key="index"
          class="flex flex-col gap-3 rounded-md border border-line p-3"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="text-[13px] font-medium text-fg">
              Élément {{ index + 1 }}
            </p>
            <div class="flex gap-1">
              <Button
                size="sm"
                variant="ghost"
                :disabled="index === 0"
                @click="moveBy(index, -1)"
              >
                Monter<span class="sr-only"> l’élément {{ index + 1 }}</span>
              </Button>
              <Button
                size="sm"
                variant="ghost"
                :disabled="index === items.length - 1"
                @click="moveBy(index, 1)"
              >
                Descendre<span class="sr-only"> l’élément {{ index + 1 }}</span>
              </Button>
              <Button
                size="sm"
                variant="ghost"
                @click="removeItem(index)"
              >
                Retirer<span class="sr-only"> l’élément {{ index + 1 }}</span>
              </Button>
            </div>
          </div>
          <FieldControl
            v-for="inner in innerFields"
            :key="inner.name"
            :field="inner"
            :pointer="`${pointer}/${index}/${inner.name}`"
            :model-value="isRecord(item) ? item[inner.name] : undefined"
            @update:model-value="setItem(index, setIn(item, inner.name, $event))"
          />
        </li>
      </ol>
      <p
        v-if="error"
        class="text-xs text-err-ink"
      >
        <span class="sr-only">Erreur : </span>{{ error }}
      </p>
      <div>
        <Button
          size="sm"
          :disabled="!canAdd"
          @click="addItem"
        >
          Ajouter un élément
        </Button>
      </div>
    </template>
  </fieldset>

  <!-- Un type de champ que cet écran ne connaît pas encore (ajouté au registre après lui) : la
       valeur existante est conservée, jamais perdue à l'enregistrement. -->
  <div
    v-else
    class="flex flex-col gap-1 rounded-md bg-surface-2 px-3 py-2"
  >
    <p class="text-[13px] font-medium text-fg">
      {{ label }}
    </p>
    <p class="text-xs text-fg-2">
      Ce champ ({{ fieldTypeLabel(field) }}) ne se modifie pas encore ici. Sa valeur actuelle est conservée à l’enregistrement.
    </p>
  </div>
</template>
