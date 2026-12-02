<script setup lang="ts">
import Alert from '@repo/ui/components/atoms/Alert.vue';
import Button from '@repo/ui/components/atoms/Button.vue';
import Input from '@repo/ui/components/atoms/Input.vue';
import Select from '@repo/ui/components/atoms/Select.vue';
import Spinner from '@repo/ui/components/atoms/Spinner.vue';
import Textarea from '@repo/ui/components/atoms/Textarea.vue';
import BackLink from '@repo/ui/components/molecules/BackLink.vue';
import FormField from '@repo/ui/components/molecules/FormField.vue';
import PageHeader from '@repo/ui/components/molecules/PageHeader.vue';
import { useToasts } from '@repo/ui/composables/useToasts';
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { type PageDetail, usePage } from '@/composables/usePage';
import { type PageStatus } from '@/composables/usePages';
import { useRegistry } from '@/composables/useRegistry';
import SectionsEditor from '@/components/organisms/SectionsEditor.vue';
import { formatDateTime } from '@/lib/format';
import {
  draftsFromPage,
  issuesByPath,
  type SectionDraft,
  snapshotOf,
  toSectionInputs,
} from '@/lib/sections';
import { isValidSlug } from '@/lib/slug';

const route = useRoute();
const toast = useToasts();

const pageId = () => String(route.params.id);
const { page, loading, loadError, saving, savingSections, load, saveSettings, saveSections } = usePage(pageId);
const registryState = useRegistry();

const STATUS_OPTIONS: { value: PageStatus; label: string }[] = [
  { value: 'draft', label: 'Brouillon' },
  { value: 'published', label: 'Publiée' },
];

function isStatus(value: string | undefined): value is PageStatus {
  return STATUS_OPTIONS.some((option) => option.value === value);
}

const form = ref<HTMLElement | null>(null);
const title = ref('');
const slug = ref('');
const seoTitle = ref('');
const seoDescription = ref('');
const status = ref<PageStatus>('draft');
const fieldErrors = reactive<{ title?: string; slug?: string }>({});
const failure = ref<string | undefined>(undefined);

// Le formulaire se remplit à chaque chargement de la page, y compris après un enregistrement : ce
// qu'il montre est toujours ce que le serveur a retenu.
function fill(detail: PageDetail): void {
  title.value = detail.title;
  slug.value = detail.slug;
  seoTitle.value = detail.seoTitle ?? '';
  seoDescription.value = detail.seoDescription ?? '';
  status.value = detail.status;
}

watch(page, (detail) => {
  if (detail) fill(detail);
});

// ── Sections ──────────────────────────────────────────────────────────────────────────────────
// Les brouillons ne se refont qu'au chargement : un enregistrement des réglages ne doit pas effacer
// des sections en cours d'édition, ni l'inverse.
const drafts = ref<SectionDraft[]>([]);
const savedSnapshot = ref(snapshotOf([]));
const sectionIssues = ref<Record<string, string>>({});
const sectionsFailure = ref<string | undefined>(undefined);
const sectionsForm = ref<HTMLElement | null>(null);

const sectionsDirty = computed(() => snapshotOf(drafts.value) !== savedSnapshot.value);

async function reload(): Promise<void> {
  await Promise.all([load(), registryState.load()]);
  const detail = page.value;
  if (!detail) return;
  drafts.value = draftsFromPage(detail.sections);
  savedSnapshot.value = snapshotOf(drafts.value);
  sectionIssues.value = {};
  sectionsFailure.value = undefined;
}

async function submitSections(): Promise<void> {
  const registry = registryState.registry.value;
  if (!registry) return;
  sectionsFailure.value = undefined;
  sectionIssues.value = {};

  const result = await saveSections(toSectionInputs(drafts.value, registry));
  if (result.ok) {
    savedSnapshot.value = snapshotOf(drafts.value);
    toast.success('Sections enregistrées.');
    return;
  }
  sectionsFailure.value = result.message;
  sectionIssues.value = issuesByPath(result.issues);
  // Le focus va au premier champ refusé : l'erreur est lue par qui n'a pas vu l'écran changer.
  await nextTick();
  sectionsForm.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
}

// Passer d'une page à une autre sans quitter l'écran recharge celle de l'adresse.
watch(() => route.params.id, reload);

onMounted(reload);

function onStatus(value: string | undefined): void {
  if (isStatus(value)) status.value = value;
}

async function submit(): Promise<void> {
  failure.value = undefined;
  fieldErrors.title = title.value.trim() ? undefined : 'Donnez un titre à la page.';
  if (!slug.value) fieldErrors.slug = 'Choisissez l’adresse de la page.';
  else if (!isValidSlug(slug.value)) {
    fieldErrors.slug = 'Utilisez des lettres minuscules, des chiffres et des tirets, par exemple « mentions-legales ».';
  } else fieldErrors.slug = undefined;

  if (fieldErrors.title || fieldErrors.slug) {
    await nextTick();
    form.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    return;
  }

  const result = await saveSettings({
    title: title.value.trim(),
    slug: slug.value,
    seoTitle: seoTitle.value.trim() || null,
    seoDescription: seoDescription.value.trim() || null,
    status: status.value,
  });
  if (result.ok) toast.success('Page enregistrée.');
  else failure.value = result.message;
}
</script>

<template>
  <RouterLink
    v-slot="{ href, navigate }"
    :to="{ name: 'pages' }"
    custom
  >
    <BackLink
      :href="href"
      @click="navigate"
    >
      Toutes les pages
    </BackLink>
  </RouterLink>

  <div
    v-if="loading"
    class="flex items-center gap-2 text-sm text-fg-2"
    role="status"
  >
    <Spinner />
    Chargement de la page…
  </div>

  <Alert
    v-else-if="loadError"
    variant="error"
  >
    <div class="flex flex-wrap items-center justify-between gap-3">
      <span>{{ loadError }}</span>
      <Button
        size="sm"
        @click="reload"
      >
        Réessayer
      </Button>
    </div>
  </Alert>

  <template v-else-if="page">
    <PageHeader
      :title="page.title"
      :description="`Créée le ${formatDateTime(page.dateCreated)} · modifiée le ${formatDateTime(page.dateUpdated)}`"
    />

    <form
      ref="form"
      class="flex max-w-2xl flex-col gap-4"
      novalidate
      @submit.prevent="submit"
    >
      <Alert
        v-if="failure"
        variant="error"
      >
        {{ failure }}
      </Alert>

      <FormField
        v-slot="field"
        label="Titre"
        required
        :error="fieldErrors.title"
      >
        <Input
          v-bind="field"
          v-model="title"
          autocomplete="off"
        />
      </FormField>

      <FormField
        v-slot="field"
        label="Adresse"
        required
        :help="`Adresse de la page : /${slug}. La changer casse les liens déjà partagés.`"
        :error="fieldErrors.slug"
      >
        <Input
          v-bind="field"
          v-model="slug"
          autocomplete="off"
        />
      </FormField>

      <FormField
        v-slot="field"
        label="Statut"
        help="Un brouillon reste invisible des visiteurs."
      >
        <Select
          v-bind="field"
          :model-value="status"
          :options="STATUS_OPTIONS"
          @update:model-value="onStatus"
        />
      </FormField>

      <fieldset class="flex flex-col gap-4 border-t border-line pt-4">
        <legend class="mb-1 text-[15px] font-semibold text-fg">
          Référencement
        </legend>
        <FormField
          v-slot="field"
          label="Titre pour les moteurs de recherche"
          help="Facultatif. À défaut, le titre de la page est utilisé."
        >
          <Input
            v-bind="field"
            v-model="seoTitle"
            autocomplete="off"
          />
        </FormField>
        <FormField
          v-slot="field"
          label="Description pour les moteurs de recherche"
          help="Facultatif. Une phrase ou deux, affichées sous le titre dans les résultats."
        >
          <Textarea
            v-bind="field"
            v-model="seoDescription"
          />
        </FormField>
      </fieldset>

      <div>
        <Button
          type="submit"
          variant="primary"
          :loading="saving"
        >
          Enregistrer
        </Button>
      </div>
    </form>

    <div
      ref="sectionsForm"
      class="flex flex-col gap-4"
    >
      <Alert
        v-if="sectionsFailure"
        variant="error"
      >
        {{ sectionsFailure }}
      </Alert>
      <Alert
        v-if="registryState.loadError.value"
        variant="error"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <span>Les définitions de blocs n’ont pas pu être chargées : {{ registryState.loadError.value }}</span>
          <Button
            size="sm"
            @click="reload"
          >
            Réessayer
          </Button>
        </div>
      </Alert>
      <SectionsEditor
        v-else-if="registryState.registry.value"
        v-model="drafts"
        :registry="registryState.registry.value"
        :issues="sectionIssues"
        :saving="savingSections"
        :dirty="sectionsDirty"
        @save="submitSections"
      />
    </div>
  </template>
</template>
