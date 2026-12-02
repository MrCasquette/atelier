<script setup lang="ts">
import { ref } from 'vue';
import Badge from '../src/components/atoms/Badge.vue';
import Button from '../src/components/atoms/Button.vue';
import Checkbox from '../src/components/atoms/Checkbox.vue';
import IconButton from '../src/components/atoms/IconButton.vue';
import Input from '../src/components/atoms/Input.vue';
import Select from '../src/components/atoms/Select.vue';
import Textarea from '../src/components/atoms/Textarea.vue';
import Toggle from '../src/components/atoms/Toggle.vue';
import BackLink from '../src/components/molecules/BackLink.vue';
import Disclosure from '../src/components/molecules/Disclosure.vue';
import EmptyState from '../src/components/molecules/EmptyState.vue';
import FormField from '../src/components/molecules/FormField.vue';
import Modal from '../src/components/molecules/Modal.vue';
import PageHeader from '../src/components/molecules/PageHeader.vue';
import Table from '../src/components/atoms/Table.vue';
import ConfirmDialog from '../src/components/organisms/ConfirmDialog.vue';
import ToastRegion from '../src/components/organisms/ToastRegion.vue';
import { useToasts } from '../src/composables/useToasts';
import { ACCENTS, APPEARANCES, useAppearance, type Accent, type Appearance } from '../src/composables/useAppearance';

const { appearance, accent, setAppearance, setAccent } = useAppearance();

const appearanceLabels: Record<Appearance, string> = { system: 'Système', light: 'Clair', dark: 'Sombre' };
const accentLabels: Record<Accent, string> = { lavande: 'Lavande', abricot: 'Abricot', sauge: 'Sauge' };
const appearanceOptions = APPEARANCES.map((value) => ({ value, label: appearanceLabels[value] }));
const accentOptions = ACCENTS.map((value) => ({ value, label: accentLabels[value] }));

function onAppearance(value: string | undefined): void {
  const found = APPEARANCES.find((a) => a === value);
  if (found) setAppearance(found);
}
function onAccent(value: string | undefined): void {
  const found = ACCENTS.find((a) => a === value);
  if (found) setAccent(found);
}

const title = ref('Accueil');
const slug = ref('/accueil page');
const description = ref('');
const status = ref('draft');
const visible = ref(true);
const members = ref(false);
const saving = ref(false);
const toasts = useToasts();
const modalOpen = ref(false);
const confirmOpen = ref(false);

const statusOptions = [
  { value: 'draft', label: 'Brouillon' },
  { value: 'published', label: 'Publiée' },
];

function save(): void {
  saving.value = true;
  window.setTimeout(() => {
    saving.value = false;
  }, 1500);
}
</script>

<template>
  <div class="min-h-screen bg-canvas px-4 py-8 sm:px-8">
    <div class="mx-auto flex max-w-5xl flex-col gap-10">
      <header class="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <h1 class="text-[22px] font-semibold tracking-tight text-fg">
            @repo/ui
          </h1>
          <p class="text-sm text-fg-2">
            Catalogue des composants en <code class="font-mono text-xs">mvp</code>. Changez l'apparence et l'accent pour voir les six thèmes.
          </p>
        </div>
        <div class="flex gap-3">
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
      </header>

      <section class="flex flex-col gap-4">
        <h2 class="text-[15px] font-semibold text-fg">
          Boutons
        </h2>
        <div class="flex flex-wrap items-center gap-3">
          <Button variant="primary">
            Enregistrer
          </Button>
          <Button>Annuler</Button>
          <Button variant="ghost">
            Plus tard
          </Button>
          <Button variant="danger">
            Supprimer la page
          </Button>
          <Button
            variant="primary"
            size="sm"
          >
            Petit
          </Button>
          <Button
            variant="primary"
            :loading="saving"
            @click="save"
          >
            Cliquez : chargement
          </Button>
          <Button
            variant="primary"
            disabled
          >
            Désactivé
          </Button>
          <IconButton label="Monter la section">
            <svg
              class="size-4"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M4 10l4-4 4 4"
                stroke="currentColor"
                stroke-width="1.6"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </IconButton>
        </div>
      </section>

      <section class="flex flex-col gap-4">
        <h2 class="text-[15px] font-semibold text-fg">
          Champs
        </h2>
        <div class="grid gap-4 sm:grid-cols-2">
          <FormField
            v-slot="field"
            label="Titre"
            required
            help="Le titre affiché dans l'onglet du navigateur."
          >
            <Input
              v-bind="field"
              v-model="title"
            />
          </FormField>
          <FormField
            v-slot="field"
            label="Adresse"
            required
            error="L'adresse ne peut pas contenir d'espace. Essayez « /accueil-page »."
          >
            <Input
              v-bind="field"
              v-model="slug"
            />
          </FormField>
          <FormField
            v-slot="field"
            label="Statut"
          >
            <Select
              v-bind="field"
              v-model="status"
              :options="statusOptions"
            />
          </FormField>
          <FormField
            v-slot="field"
            label="Description"
          >
            <Textarea
              v-bind="field"
              v-model="description"
              placeholder="Une phrase pour les moteurs de recherche"
            />
          </FormField>
        </div>
      </section>

      <section class="flex flex-col gap-4">
        <h2 class="text-[15px] font-semibold text-fg">
          Cases, interrupteurs et badges
        </h2>
        <div class="flex flex-wrap items-center gap-6">
          <Toggle v-model="visible">
            Visible dans le menu
          </Toggle>
          <Checkbox v-model="members">
            Réservé aux membres
          </Checkbox>
          <Toggle disabled>
            Indisponible
          </Toggle>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <Badge>Brouillon</Badge>
          <Badge variant="brand">
            Sélection
          </Badge>
          <Badge variant="success">
            Publiée
          </Badge>
          <Badge variant="warning">
            Planifiée 12 déc.
          </Badge>
          <Badge variant="error">
            Bloc invalide
          </Badge>
        </div>
      </section>

      <section class="flex flex-col gap-4">
        <h2 class="text-[15px] font-semibold text-fg">
          En-tête, tableau et liste vide
        </h2>
        <BackLink href="#">
          Toutes les pages
        </BackLink>
        <PageHeader
          title="Clés d'API"
          description="Une clé laisse un outil lire ou modifier votre contenu sans compte."
        >
          <template #actions>
            <Button variant="primary">
              Nouvelle clé
            </Button>
          </template>
        </PageHeader>
        <Table caption="Clés d'API">
          <thead>
            <tr>
              <th scope="col">
                Nom
              </th>
              <th scope="col">
                Portées
              </th>
              <th scope="col">
                Expiration
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Site vitrine</td>
              <td><Badge>Lecture · Contenu</Badge></td>
              <td class="text-fg-2">
                Jamais
              </td>
            </tr>
            <tr>
              <td>Sauvegarde</td>
              <td>
                <Badge variant="warning">
                  Écriture · Médias
                </Badge>
              </td>
              <td>
                <Badge variant="error">
                  Expirée
                </Badge>
              </td>
            </tr>
          </tbody>
        </Table>
        <EmptyState
          title="Aucune clé d'API"
          description="Créez-en une pour connecter un site ou un outil."
        >
          <Button variant="primary">
            Nouvelle clé
          </Button>
        </EmptyState>
      </section>

      <section class="flex flex-col gap-4">
        <h2 class="text-[15px] font-semibold text-fg">
          Bloc dépliable
        </h2>
        <Disclosure
          title="Bandeau"
          description="hero · 2 champs"
        >
          <template #aside>
            <Badge>2 champs</Badge>
          </template>
          <p class="text-sm text-fg-2">
            Le détail apparaît au clic ou à Entrée.
          </p>
        </Disclosure>
      </section>

      <section class="flex flex-col gap-4">
        <h2 class="text-[15px] font-semibold text-fg">
          Fenêtres et notifications
        </h2>
        <div class="flex flex-wrap items-center gap-3">
          <Button @click="modalOpen = true">
            Ouvrir une fenêtre
          </Button>
          <Button
            variant="danger"
            @click="confirmOpen = true"
          >
            Demander une confirmation
          </Button>
          <Button @click="toasts.success('Clé révoquée.')">
            Notifier une réussite
          </Button>
          <Button @click="toasts.error('La clé n\'a pas pu être révoquée. Réessayez.')">
            Notifier une erreur
          </Button>
        </div>
        <Modal
          :open="modalOpen"
          title="Nouvelle clé d'API"
          description="Donnez un nom à la clé, puis choisissez ce qu'elle peut faire."
          @close="modalOpen = false"
        >
          <FormField
            v-slot="field"
            label="Nom"
          >
            <Input
              v-bind="field"
              v-model="title"
            />
          </FormField>
          <template #footer>
            <Button @click="modalOpen = false">
              Annuler
            </Button>
            <Button
              variant="primary"
              @click="modalOpen = false"
            >
              Créer la clé
            </Button>
          </template>
        </Modal>
        <ConfirmDialog
          :open="confirmOpen"
          title="Révoquer cette clé ?"
          message="Tout ce qui l'utilise cessera aussitôt de fonctionner. Cette action est définitive."
          confirm-label="Révoquer"
          @confirm="confirmOpen = false"
          @cancel="confirmOpen = false"
        />
        <ToastRegion />
      </section>
    </div>
  </div>
</template>
