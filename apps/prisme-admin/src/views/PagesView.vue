<script setup lang="ts">
import Alert from '@repo/ui/components/atoms/Alert.vue';
import Badge from '@repo/ui/components/atoms/Badge.vue';
import Button from '@repo/ui/components/atoms/Button.vue';
import Input from '@repo/ui/components/atoms/Input.vue';
import Select from '@repo/ui/components/atoms/Select.vue';
import Spinner from '@repo/ui/components/atoms/Spinner.vue';
import Table from '@repo/ui/components/atoms/Table.vue';
import EmptyState from '@repo/ui/components/molecules/EmptyState.vue';
import FormField from '@repo/ui/components/molecules/FormField.vue';
import Modal from '@repo/ui/components/molecules/Modal.vue';
import PageHeader from '@repo/ui/components/molecules/PageHeader.vue';
import ConfirmDialog from '@repo/ui/components/organisms/ConfirmDialog.vue';
import { useToasts } from '@repo/ui/composables/useToasts';
import { nextTick, onMounted, reactive, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { type PageListItem, type PageStatus, usePages } from '@/composables/usePages';
import { formatDateTime } from '@/lib/format';
import { isValidSlug, slugify } from '@/lib/slug';

const toast = useToasts();
const { pages, loading, loadError, saving, load, create, remove } = usePages();

onMounted(load);

const STATUS_OPTIONS: { value: PageStatus; label: string }[] = [
  { value: 'draft', label: 'Brouillon' },
  { value: 'published', label: 'Publiée' },
];

function isStatus(value: string | undefined): value is PageStatus {
  return STATUS_OPTIONS.some((option) => option.value === value);
}

// ── Création ──────────────────────────────────────────────────────────────────────────────────
const createOpen = ref(false);
const form = ref<HTMLElement | null>(null);
const title = ref('');
const slug = ref('');
const status = ref<PageStatus>('draft');
// Tant que la personne n'a pas écrit l'adresse elle-même, elle suit le titre.
const slugEdited = ref(false);
const fieldErrors = reactive<{ title?: string; slug?: string }>({});
const createFailure = ref<string | undefined>(undefined);

watch(title, (value) => {
  if (!slugEdited.value) slug.value = slugify(value);
});

function openCreate(): void {
  title.value = '';
  slug.value = '';
  status.value = 'draft';
  slugEdited.value = false;
  fieldErrors.title = fieldErrors.slug = undefined;
  createFailure.value = undefined;
  createOpen.value = true;
}

function onSlugInput(value: string): void {
  slugEdited.value = true;
  slug.value = value;
}

function onStatus(value: string | undefined): void {
  if (isStatus(value)) status.value = value;
}

async function submit(): Promise<void> {
  createFailure.value = undefined;
  fieldErrors.title = title.value.trim() ? undefined : 'Donnez un titre à la page.';
  if (!slug.value) fieldErrors.slug = 'Choisissez l’adresse de la page.';
  else if (!isValidSlug(slug.value)) {
    fieldErrors.slug = 'Utilisez des lettres minuscules, des chiffres et des tirets, par exemple « mentions-legales ».';
  } else fieldErrors.slug = undefined;

  if (fieldErrors.title || fieldErrors.slug) {
    // Le focus va au premier champ à corriger : l'erreur est lue par qui n'a pas vu l'écran changer.
    await nextTick();
    form.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    return;
  }

  const result = await create({ title: title.value.trim(), slug: slug.value, status: status.value });
  if (!result.ok) {
    createFailure.value = result.message;
    return;
  }
  createOpen.value = false;
  toast.success(`Page « ${result.value.title} » créée.`);
  await load();
}

// ── Suppression ───────────────────────────────────────────────────────────────────────────────
const toDelete = ref<PageListItem | null>(null);
const deleting = ref(false);

async function confirmDelete(): Promise<void> {
  const target = toDelete.value;
  if (!target) return;
  deleting.value = true;
  const result = await remove(target.id);
  deleting.value = false;
  toDelete.value = null;
  if (result.ok) {
    toast.success(`Page « ${target.title} » supprimée.`);
    await load();
  } else {
    toast.error(result.message);
  }
}
</script>

<template>
  <PageHeader
    title="Pages"
    description="Les pages de votre site. Une page brouillon reste invisible des visiteurs jusqu’à sa publication."
  >
    <template #actions>
      <Button
        variant="primary"
        @click="openCreate"
      >
        Nouvelle page
      </Button>
    </template>
  </PageHeader>

  <div
    v-if="loading"
    class="flex items-center gap-2 text-sm text-fg-2"
    role="status"
  >
    <Spinner />
    Chargement des pages…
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
    v-else-if="pages.length === 0"
    title="Aucune page"
    description="Créez votre première page : elle restera en brouillon tant que vous ne la publiez pas."
  >
    <Button
      variant="primary"
      @click="openCreate"
    >
      Nouvelle page
    </Button>
  </EmptyState>

  <Table
    v-else
    caption="Pages"
  >
    <thead>
      <tr>
        <th scope="col">
          Titre
        </th>
        <th scope="col">
          Statut
        </th>
        <th scope="col">
          Modifiée
        </th>
        <th scope="col">
          <span class="sr-only">Actions</span>
        </th>
      </tr>
    </thead>
    <tbody>
      <tr
        v-for="item in pages"
        :key="item.id"
      >
        <td>
          <RouterLink
            :to="{ name: 'page-edit', params: { id: item.id } }"
            class="font-medium text-fg hover:underline"
          >
            {{ item.title }}
          </RouterLink>
          <p class="font-mono text-xs text-fg-3">
            /{{ item.slug }}
          </p>
        </td>
        <td>
          <Badge :variant="item.status === 'published' ? 'success' : 'neutral'">
            {{ item.status === 'published' ? 'Publiée' : 'Brouillon' }}
          </Badge>
        </td>
        <td class="text-fg-2">
          {{ formatDateTime(item.dateUpdated) }}
        </td>
        <td class="text-right">
          <Button
            variant="danger"
            size="sm"
            @click="toDelete = item"
          >
            Supprimer<span class="sr-only"> la page {{ item.title }}</span>
          </Button>
        </td>
      </tr>
    </tbody>
  </Table>

  <Modal
    :open="createOpen"
    title="Nouvelle page"
    @close="createOpen = false"
  >
    <form
      ref="form"
      class="flex flex-col gap-4"
      novalidate
      @submit.prevent="submit"
    >
      <Alert
        v-if="createFailure"
        variant="error"
      >
        {{ createFailure }}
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
          placeholder="Par exemple : Mentions légales"
          autocomplete="off"
        />
      </FormField>
      <FormField
        v-slot="field"
        label="Adresse"
        required
        :help="slug ? `Adresse de la page : /${slug}` : 'Elle se remplit d’après le titre, vous pouvez la modifier.'"
        :error="fieldErrors.slug"
      >
        <Input
          v-bind="field"
          :model-value="slug"
          autocomplete="off"
          @update:model-value="onSlugInput"
        />
      </FormField>
      <FormField
        v-slot="field"
        label="Statut"
      >
        <Select
          v-bind="field"
          :model-value="status"
          :options="STATUS_OPTIONS"
          @update:model-value="onStatus"
        />
      </FormField>
      <div class="flex flex-wrap justify-end gap-2">
        <Button @click="createOpen = false">
          Annuler
        </Button>
        <Button
          type="submit"
          variant="primary"
          :loading="saving"
        >
          Créer la page
        </Button>
      </div>
    </form>
  </Modal>

  <ConfirmDialog
    :open="toDelete !== null"
    title="Supprimer cette page ?"
    :message="`« ${toDelete?.title ?? ''} » et toutes ses sections seront supprimées. Cette action est définitive.`"
    confirm-label="Supprimer"
    :loading="deleting"
    @confirm="confirmDelete"
    @cancel="toDelete = null"
  />
</template>
