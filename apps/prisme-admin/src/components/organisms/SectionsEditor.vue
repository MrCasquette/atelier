<script setup lang="ts">
import Badge from '@repo/ui/components/atoms/Badge.vue';
import Button from '@repo/ui/components/atoms/Button.vue';
import Select from '@repo/ui/components/atoms/Select.vue';
import EmptyState from '@repo/ui/components/molecules/EmptyState.vue';
import FormField from '@repo/ui/components/molecules/FormField.vue';
import { computed, provide, reactive, ref, watchEffect } from 'vue';
import { entriesOf, type Registry } from '@/lib/blocks';
import { emptyFields, moveItem, type SectionDraft } from '@/lib/sections';
import FieldControl from './FieldControl.vue';
import { issuesKey, registryKey } from './sections-context';

// Les sections d'une page : ce qu'on assemble, dans l'ordre, chacune éditée par le formulaire que sa
// définition décrit. L'éditeur ne sait rien du serveur : il reçoit la liste, la rend modifiée.
const props = defineProps<{
  registry: Registry;
  /** Les refus du serveur, par pointeur (`/2/titre`) : chaque champ lit le sien. */
  issues: Record<string, string>;
  saving: boolean;
  /** Vrai quand la liste diffère de ce qui est enregistré. */
  dirty: boolean;
}>();

const emit = defineEmits<{ save: [] }>();
const drafts = defineModel<SectionDraft[]>({ required: true });

// Les champs lisent le registre et les refus par injection : ils s'imbriquent sur plusieurs niveaux.
provide(registryKey, props.registry);
const sharedIssues = reactive<Record<string, string>>({});
provide(issuesKey, sharedIssues);
// `reactive` partagé plutôt que la prop : on le remplace sur place, pour que l'injection reste vivante.
watchEffect(() => {
  for (const key of Object.keys(sharedIssues)) delete sharedIssues[key];
  Object.assign(sharedIssues, props.issues);
});

const blocks = computed(() => entriesOf(props.registry.sections));
const blockOptions = computed(() => blocks.value.map((b) => ({ value: b.name, label: b.title })));
const chosenBlock = ref('');

function titleOf(type: string): string {
  const definition = props.registry.sections[type];
  return definition ? (definition.label ?? type) : type;
}

function addSection(): void {
  const definition = props.registry.sections[chosenBlock.value];
  if (!definition) return;
  drafts.value = [
    ...drafts.value,
    {
      key: crypto.randomUUID(),
      type: chosenBlock.value,
      name: null,
      data: emptyFields(definition.fields, props.registry),
    },
  ];
  chosenBlock.value = '';
}

function removeSection(index: number): void {
  drafts.value = drafts.value.filter((_, i) => i !== index);
}

function moveSection(index: number, delta: number): void {
  drafts.value = moveItem(drafts.value, index, index + delta);
}

function setData(index: number, name: string, value: unknown): void {
  drafts.value = drafts.value.map((draft, i) =>
    i === index ? { ...draft, data: { ...draft.data, [name]: value } } : draft,
  );
}
</script>

<template>
  <section
    class="flex flex-col gap-4"
    aria-labelledby="sections-titre"
  >
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2
          id="sections-titre"
          class="text-[15px] font-semibold text-fg"
        >
          Sections
        </h2>
        <p class="text-sm text-fg-2">
          Le contenu de la page, section par section, dans l’ordre où il s’affiche.
        </p>
      </div>
      <Badge
        v-if="dirty"
        variant="warning"
      >
        Modifications non enregistrées
      </Badge>
    </div>

    <EmptyState
      v-if="drafts.length === 0"
      title="Cette page n’a pas encore de section"
      description="Ajoutez un bloc ci-dessous pour commencer."
    />

    <ol
      v-else
      class="flex flex-col gap-4"
    >
      <li
        v-for="(draft, index) in drafts"
        :key="draft.key"
        class="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-sm font-semibold text-fg">
            {{ index + 1 }}. {{ titleOf(draft.type) }}
          </h3>
          <div class="flex gap-1">
            <Button
              size="sm"
              variant="ghost"
              :disabled="index === 0"
              @click="moveSection(index, -1)"
            >
              Monter<span class="sr-only"> la section {{ index + 1 }}</span>
            </Button>
            <Button
              size="sm"
              variant="ghost"
              :disabled="index === drafts.length - 1"
              @click="moveSection(index, 1)"
            >
              Descendre<span class="sr-only"> la section {{ index + 1 }}</span>
            </Button>
            <Button
              size="sm"
              variant="ghost"
              @click="removeSection(index)"
            >
              Retirer<span class="sr-only"> la section {{ index + 1 }}</span>
            </Button>
          </div>
        </div>

        <p
          v-if="!registry.sections[draft.type]"
          class="rounded-md bg-warn-soft px-3 py-2 text-sm text-warn-ink"
        >
          Le bloc « {{ draft.type }} » n’existe plus dans les définitions. Son contenu est conservé tel
          quel ; retirez la section pour l’enlever, ou redéclarez le bloc.
        </p>
        <template v-else>
          <FieldControl
            v-for="field in registry.sections[draft.type]?.fields ?? []"
            :key="field.name"
            :field="field"
            :pointer="`/${index}/${field.name}`"
            :model-value="draft.data[field.name]"
            @update:model-value="setData(index, field.name, $event)"
          />
        </template>
      </li>
    </ol>

    <div class="flex flex-wrap items-end gap-3 border-t border-line pt-4">
      <div class="min-w-48 flex-1 sm:max-w-xs">
        <FormField
          v-slot="field"
          label="Ajouter une section"
        >
          <Select
            v-bind="field"
            v-model="chosenBlock"
            :options="blockOptions"
            placeholder="Choisir un bloc…"
          />
        </FormField>
      </div>
      <Button
        :disabled="!chosenBlock"
        @click="addSection"
      >
        Ajouter
      </Button>
      <div class="ml-auto">
        <Button
          variant="primary"
          :loading="saving"
          @click="emit('save')"
        >
          Enregistrer les sections
        </Button>
      </div>
    </div>
  </section>
</template>
