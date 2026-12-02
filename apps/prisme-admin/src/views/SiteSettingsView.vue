<script setup lang="ts">
import Alert from '@repo/ui/components/atoms/Alert.vue';
import Button from '@repo/ui/components/atoms/Button.vue';
import Checkbox from '@repo/ui/components/atoms/Checkbox.vue';
import Input from '@repo/ui/components/atoms/Input.vue';
import Select from '@repo/ui/components/atoms/Select.vue';
import Spinner from '@repo/ui/components/atoms/Spinner.vue';
import Textarea from '@repo/ui/components/atoms/Textarea.vue';
import FormField from '@repo/ui/components/molecules/FormField.vue';
import ImageField from '@/components/organisms/ImageField.vue';
import PageHeader from '@repo/ui/components/molecules/PageHeader.vue';
import { useToasts } from '@repo/ui/composables/useToasts';
import { computed, nextTick, onMounted, ref } from 'vue';
import { useSiteIdentity } from '@/composables/useSiteIdentity';
import {
  draftFromIdentity,
  emptyIdentityDraft,
  type IdentityErrors,
  snapshotOfIdentity,
  toIdentityBody,
  validateIdentity,
} from '@/lib/identity';

const toast = useToasts();
const { identity, countries, loading, loadError, saving, load, save } = useSiteIdentity();

const form = ref<HTMLElement | null>(null);
const draft = ref(emptyIdentityDraft());
const savedSnapshot = ref(snapshotOfIdentity(draft.value));
const errors = ref<IdentityErrors>({});
const failure = ref<string | undefined>(undefined);

// Ce que le formulaire montre est toujours ce que le serveur a retenu : il se remplit à chaque
// chargement, et après chaque enregistrement.
function fill(): void {
  if (!identity.value) return;
  draft.value = draftFromIdentity(identity.value);
  savedSnapshot.value = snapshotOfIdentity(draft.value);
}

async function reload(): Promise<void> {
  await load();
  fill();
}

const dirty = computed(() => snapshotOfIdentity(draft.value) !== savedSnapshot.value);

const countryOptions = computed(() =>
  countries.value.map((country) => ({ value: country.id, label: country.name })),
);

// Décocher puis enregistrer supprime l'entité légale : on le dit à l'endroit même du geste.
const willDeleteLegal = computed(
  () => !draft.value.hasLegal && Boolean(identity.value?.legal),
);

async function submit(): Promise<void> {
  failure.value = undefined;
  errors.value = validateIdentity(draft.value);
  if (Object.keys(errors.value).length > 0) {
    await nextTick();
    form.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    return;
  }

  const result = await save(toIdentityBody(draft.value));
  if (result.ok) {
    fill();
    toast.success('Réglages enregistrés.');
  } else {
    failure.value = result.message;
  }
}

onMounted(reload);
</script>

<template>
  <PageHeader
    title="Réglages du site"
    description="Le nom du site, ses contacts publics et les mentions que la loi impose d’afficher."
  />

  <div
    v-if="loading"
    class="flex items-center gap-2 text-sm text-fg-2"
    role="status"
  >
    <Spinner />
    Chargement des réglages…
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

  <form
    v-else
    ref="form"
    class="flex max-w-2xl flex-col gap-8"
    novalidate
    @submit.prevent="submit"
  >
    <Alert
      v-if="failure"
      variant="error"
    >
      {{ failure }}
    </Alert>

    <fieldset class="flex flex-col gap-4">
      <legend class="mb-1 text-[15px] font-semibold text-fg">
        Le site
      </legend>
      <FormField
        v-slot="field"
        label="Nom du site"
        required
        :error="errors.name"
      >
        <Input
          v-bind="field"
          v-model="draft.site.name"
          autocomplete="off"
        />
      </FormField>
      <FormField
        v-slot="field"
        label="Adresse du site"
        help="Facultatif. Par exemple « https://mon-site.fr »."
      >
        <Input
          v-bind="field"
          v-model="draft.site.url"
          type="url"
          autocomplete="off"
        />
      </FormField>
      <FormField
        v-slot="field"
        label="Description"
        help="Facultatif. Une ou deux phrases pour présenter le site."
      >
        <Textarea
          v-bind="field"
          v-model="draft.site.description"
        />
      </FormField>
      <ImageField
        label="Logo"
        hint="Une image de la médiathèque. Le site l’affiche où son thème le prévoit."
        :model-value="draft.logo"
        @update:model-value="(value) => { draft.logo = typeof value === 'string' ? value : null; }"
      />
    </fieldset>

    <fieldset class="flex flex-col gap-4 border-t border-line pt-6">
      <legend class="mb-1 text-[15px] font-semibold text-fg">
        Contact public
      </legend>
      <FormField
        v-slot="field"
        label="Adresse e-mail"
        :error="errors.publicEmail"
      >
        <Input
          v-bind="field"
          v-model="draft.site.publicEmail"
          type="email"
          autocomplete="off"
        />
      </FormField>
      <FormField
        v-slot="field"
        label="Téléphone"
      >
        <Input
          v-bind="field"
          v-model="draft.site.publicPhone"
          autocomplete="off"
        />
      </FormField>
    </fieldset>

    <fieldset class="flex flex-col gap-4 border-t border-line pt-6">
      <legend class="mb-1 text-[15px] font-semibold text-fg">
        Mentions légales du site
      </legend>
      <p class="text-sm text-fg-2">
        Tout site public doit nommer son directeur de publication et son hébergeur.
      </p>
      <FormField
        v-slot="field"
        label="Directeur de la publication"
      >
        <Input
          v-bind="field"
          v-model="draft.site.publisherName"
          autocomplete="off"
        />
      </FormField>
      <FormField
        v-slot="field"
        label="Nom de l’hébergeur"
      >
        <Input
          v-bind="field"
          v-model="draft.site.hostName"
          autocomplete="off"
        />
      </FormField>
      <FormField
        v-slot="field"
        label="Adresse de l’hébergeur"
      >
        <Textarea
          v-bind="field"
          v-model="draft.site.hostAddress"
        />
      </FormField>
      <FormField
        v-slot="field"
        label="Téléphone de l’hébergeur"
      >
        <Input
          v-bind="field"
          v-model="draft.site.hostPhone"
          autocomplete="off"
        />
      </FormField>
    </fieldset>

    <fieldset class="flex flex-col gap-4 border-t border-line pt-6">
      <legend class="mb-1 text-[15px] font-semibold text-fg">
        Entité légale
      </legend>
      <p class="text-sm text-fg-2">
        La personne ou la société qui édite le site. Tout est facultatif : un particulier n’a ni
        numéro SIREN ni forme juridique.
      </p>
      <Checkbox v-model="draft.hasLegal">
        Ce site est édité par une personne ou une société
      </Checkbox>
      <Alert
        v-if="willDeleteLegal"
        variant="warning"
      >
        Les informations de l’entité légale seront supprimées à l’enregistrement.
      </Alert>

      <template v-if="draft.hasLegal">
        <FormField
          v-slot="field"
          label="Raison sociale, ou prénom et nom"
        >
          <Input
            v-bind="field"
            v-model="draft.legal.name"
            autocomplete="off"
          />
        </FormField>
        <FormField
          v-slot="field"
          label="Forme juridique"
          help="Par exemple « SASU » ou « Auto-entrepreneur »."
        >
          <Input
            v-bind="field"
            v-model="draft.legal.legalForm"
            autocomplete="off"
          />
        </FormField>
        <div class="grid gap-4 sm:grid-cols-2">
          <FormField
            v-slot="field"
            label="SIREN"
            help="9 chiffres."
          >
            <Input
              v-bind="field"
              v-model="draft.legal.siren"
              inputmode="numeric"
              autocomplete="off"
            />
          </FormField>
          <FormField
            v-slot="field"
            label="SIRET"
            help="14 chiffres."
          >
            <Input
              v-bind="field"
              v-model="draft.legal.siret"
              inputmode="numeric"
              autocomplete="off"
            />
          </FormField>
          <FormField
            v-slot="field"
            label="TVA intracommunautaire"
          >
            <Input
              v-bind="field"
              v-model="draft.legal.tvaIntra"
              autocomplete="off"
            />
          </FormField>
          <FormField
            v-slot="field"
            label="Ville d’immatriculation (RCS)"
          >
            <Input
              v-bind="field"
              v-model="draft.legal.rcsCity"
              autocomplete="off"
            />
          </FormField>
          <FormField
            v-slot="field"
            label="Capital social"
            help="En euros, par exemple « 1000.00 »."
          >
            <Input
              v-bind="field"
              v-model="draft.legal.shareCapital"
              inputmode="decimal"
              autocomplete="off"
            />
          </FormField>
        </div>

        <FormField
          v-slot="field"
          label="Adresse du siège"
        >
          <Input
            v-bind="field"
            v-model="draft.legal.street"
            autocomplete="off"
          />
        </FormField>
        <FormField
          v-slot="field"
          label="Complément d’adresse"
        >
          <Input
            v-bind="field"
            v-model="draft.legal.street2"
            autocomplete="off"
          />
        </FormField>
        <div class="grid gap-4 sm:grid-cols-2">
          <FormField
            v-slot="field"
            label="Code postal"
          >
            <Input
              v-bind="field"
              v-model="draft.legal.postalCode"
              autocomplete="off"
            />
          </FormField>
          <FormField
            v-slot="field"
            label="Ville"
          >
            <Input
              v-bind="field"
              v-model="draft.legal.city"
              autocomplete="off"
            />
          </FormField>
        </div>
        <FormField
          v-slot="field"
          label="Pays"
          :help="countryOptions.length === 0 ? 'La liste des pays est vide pour l’instant.' : undefined"
        >
          <Select
            v-bind="field"
            v-model="draft.legal.country"
            :options="countryOptions"
            placeholder="Choisir un pays"
          />
        </FormField>
      </template>
    </fieldset>

    <div class="flex items-center gap-3">
      <Button
        type="submit"
        variant="primary"
        :loading="saving"
        :disabled="!dirty"
      >
        Enregistrer
      </Button>
      <span
        v-if="dirty"
        class="text-sm text-fg-2"
      >
        Modifications non enregistrées
      </span>
    </div>
  </form>
</template>
