<script setup lang="ts">
import Alert from '@repo/ui/components/atoms/Alert.vue';
import Badge from '@repo/ui/components/atoms/Badge.vue';
import Button from '@repo/ui/components/atoms/Button.vue';
import Checkbox from '@repo/ui/components/atoms/Checkbox.vue';
import Input from '@repo/ui/components/atoms/Input.vue';
import Spinner from '@repo/ui/components/atoms/Spinner.vue';
import Table from '@repo/ui/components/atoms/Table.vue';
import EmptyState from '@repo/ui/components/molecules/EmptyState.vue';
import FormField from '@repo/ui/components/molecules/FormField.vue';
import Modal from '@repo/ui/components/molecules/Modal.vue';
import PageHeader from '@repo/ui/components/molecules/PageHeader.vue';
import ConfirmDialog from '@repo/ui/components/organisms/ConfirmDialog.vue';
import { useToasts } from '@repo/ui/composables/useToasts';
import { computed, nextTick, onMounted, reactive, ref } from 'vue';
import { type ApiKey, type CreatedApiKey, useApiKeys } from '@/composables/useApiKeys';
import { expiryToIso, groupScopes, isExpired, parseScope, scopeLabel } from '@/lib/api-key';
import { formatDateTime } from '@/lib/format';

const toast = useToasts();
const { keys, scopes, loading, loadError, saving, load, create, revoke } = useApiKeys();

onMounted(load);

const scopeRows = computed(() => groupScopes(scopes.value));

// ── Création ──────────────────────────────────────────────────────────────────────────────────
const createOpen = ref(false);
const form = ref<HTMLElement | null>(null);
const name = ref('');
const selected = ref<string[]>([]);
const expiresOn = ref('');
const fieldErrors = reactive<{ name?: string; scopes?: string; expiresOn?: string }>({});
const createFailure = ref<string | undefined>(undefined);

function openCreate(): void {
  name.value = '';
  selected.value = [];
  expiresOn.value = '';
  fieldErrors.name = fieldErrors.scopes = fieldErrors.expiresOn = undefined;
  createFailure.value = undefined;
  createOpen.value = true;
}

function setScope(scope: string, checked: boolean): void {
  selected.value = checked ? [...new Set([...selected.value, scope])] : selected.value.filter((s) => s !== scope);
}

const today = new Date().toISOString().slice(0, 10);

// Le secret n'existe qu'ici, le temps de la fenêtre qui le montre : il n'est jamais relu du serveur.
const revealed = ref<CreatedApiKey | null>(null);
// Le retour de la copie se dit dans la fenêtre : une notification passerait derrière son fond.
const copyFeedback = ref<{ ok: boolean; message: string } | undefined>(undefined);

async function submit(): Promise<void> {
  createFailure.value = undefined;
  fieldErrors.name = name.value.trim() ? undefined : 'Donnez un nom à la clé, pour la reconnaître plus tard.';
  fieldErrors.scopes = selected.value.length > 0 ? undefined : 'Cochez au moins une portée.';
  fieldErrors.expiresOn = expiresOn.value && expiresOn.value < today ? 'Choisissez une date à venir.' : undefined;

  if (fieldErrors.name || fieldErrors.scopes || fieldErrors.expiresOn) {
    // Le focus va au premier champ à corriger : l'erreur est lue par qui n'a pas vu l'écran changer.
    await nextTick();
    form.value?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')?.focus();
    return;
  }

  const result = await create({
    name: name.value.trim(),
    scopes: selected.value,
    expiresAt: expiryToIso(expiresOn.value),
  });
  if (!result.ok) {
    createFailure.value = result.message;
    return;
  }
  createOpen.value = false;
  copyFeedback.value = undefined;
  revealed.value = result.value;
  await load();
}

async function copyKey(): Promise<void> {
  if (!revealed.value) return;
  try {
    await navigator.clipboard.writeText(revealed.value.key);
    copyFeedback.value = { ok: true, message: 'Clé copiée.' };
  } catch {
    copyFeedback.value = { ok: false, message: 'La copie a échoué. Sélectionnez la clé et copiez-la à la main.' };
  }
}

// ── Révocation ────────────────────────────────────────────────────────────────────────────────
const toRevoke = ref<ApiKey | null>(null);
const revoking = ref(false);

async function confirmRevoke(): Promise<void> {
  const target = toRevoke.value;
  if (!target) return;
  revoking.value = true;
  const result = await revoke(target.id);
  revoking.value = false;
  toRevoke.value = null;
  if (result.ok) {
    toast.success(`Clé « ${target.name} » révoquée.`);
    await load();
  } else {
    toast.error(result.message);
  }
}

function scopeVariant(scope: string): 'warning' | 'neutral' {
  return parseScope(scope)?.action === 'write' ? 'warning' : 'neutral';
}
</script>

<template>
  <PageHeader
    title="Clés d’API"
    description="Une clé laisse un site, un script ou un outil lire ou modifier votre contenu sans compte. Chaque clé n’a que les portées que vous lui donnez."
  >
    <template #actions>
      <Button
        variant="primary"
        @click="openCreate"
      >
        Nouvelle clé
      </Button>
    </template>
  </PageHeader>

  <div
    v-if="loading"
    class="flex items-center gap-2 text-sm text-fg-2"
    role="status"
  >
    <Spinner />
    Chargement des clés…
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
    v-else-if="keys.length === 0"
    title="Aucune clé d’API"
    description="Créez-en une pour connecter un site ou un outil à votre contenu."
  >
    <Button
      variant="primary"
      @click="openCreate"
    >
      Nouvelle clé
    </Button>
  </EmptyState>

  <Table
    v-else
    caption="Clés d’API"
  >
    <thead>
      <tr>
        <th scope="col">
          Nom
        </th>
        <th scope="col">
          Portées
        </th>
        <th scope="col">
          Dernière utilisation
        </th>
        <th scope="col">
          Expiration
        </th>
        <th scope="col">
          <span class="sr-only">Actions</span>
        </th>
      </tr>
    </thead>
    <tbody>
      <tr
        v-for="key in keys"
        :key="key.id"
      >
        <td>
          <p class="font-medium">
            {{ key.name }}
          </p>
          <p class="text-xs text-fg-3">
            Créée le {{ formatDateTime(key.dateCreated) }}
          </p>
        </td>
        <td>
          <ul class="flex flex-wrap gap-1">
            <li
              v-for="scope in key.scopes"
              :key="scope"
            >
              <Badge :variant="scopeVariant(scope)">
                {{ scopeLabel(scope) }}
              </Badge>
            </li>
          </ul>
        </td>
        <td class="text-fg-2">
          {{ key.lastUsedAt ? formatDateTime(key.lastUsedAt) : 'Jamais' }}
        </td>
        <td>
          <Badge
            v-if="isExpired(key.expiresAt)"
            variant="error"
          >
            Expirée
          </Badge>
          <span
            v-else
            class="text-fg-2"
          >{{ key.expiresAt ? formatDateTime(key.expiresAt) : 'Jamais' }}</span>
        </td>
        <td class="text-right">
          <Button
            variant="danger"
            size="sm"
            @click="toRevoke = key"
          >
            Révoquer<span class="sr-only"> la clé {{ key.name }}</span>
          </Button>
        </td>
      </tr>
    </tbody>
  </Table>

  <Modal
    :open="createOpen"
    title="Nouvelle clé d’API"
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
        label="Nom"
        required
        :error="fieldErrors.name"
      >
        <Input
          v-bind="field"
          v-model="name"
          placeholder="Par exemple : site vitrine, sauvegarde nocturne"
          autocomplete="off"
        />
      </FormField>

      <fieldset
        class="flex flex-col gap-2"
        :aria-describedby="fieldErrors.scopes ? 'scopes-error' : undefined"
      >
        <legend class="mb-1 text-[13px] font-medium text-fg">
          Portées <span aria-hidden="true">*</span>
        </legend>
        <p class="text-xs text-fg-3">
          « Écriture » couvre la création, la modification et la suppression.
        </p>
        <ul class="max-h-64 divide-y divide-line overflow-y-auto rounded-md border border-line">
          <li
            v-for="row in scopeRows"
            :key="row.resource"
            class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 py-2"
          >
            <span class="text-sm text-fg">{{ row.label }}</span>
            <span class="flex gap-4">
              <Checkbox
                v-if="row.read"
                :model-value="selected.includes(row.read)"
                :data-invalid="fieldErrors.scopes ? 'true' : undefined"
                @update:model-value="setScope(row.read, $event === true)"
              >
                Lecture<span class="sr-only"> : {{ row.label }}</span>
              </Checkbox>
              <Checkbox
                v-if="row.write"
                :model-value="selected.includes(row.write)"
                @update:model-value="setScope(row.write, $event === true)"
              >
                Écriture<span class="sr-only"> : {{ row.label }}</span>
              </Checkbox>
            </span>
          </li>
        </ul>
        <p
          id="scopes-error"
          aria-live="polite"
          class="text-xs text-err-ink"
        >
          <template v-if="fieldErrors.scopes">
            <span class="sr-only">Erreur : </span>{{ fieldErrors.scopes }}
          </template>
        </p>
      </fieldset>

      <FormField
        v-slot="field"
        label="Expiration"
        help="Facultative. Sans date, la clé n’expire jamais."
        :error="fieldErrors.expiresOn"
      >
        <Input
          v-bind="field"
          v-model="expiresOn"
          type="date"
          :min="today"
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
          Créer la clé
        </Button>
      </div>
    </form>
  </Modal>

  <!-- Le secret ne se montre qu'ici, une fois : on ne le ferme ni par Échap ni par un clic sur le fond. -->
  <Modal
    :open="revealed !== null"
    title="Clé créée"
    description="Copiez cette clé maintenant : elle ne sera plus jamais affichée. En cas de perte, révoquez-la et créez-en une autre."
    :dismissible="false"
  >
    <code class="block rounded-md bg-surface-2 px-3 py-2 font-mono text-sm break-all text-fg select-all">{{ revealed?.key }}</code>
    <div aria-live="polite">
      <Alert
        v-if="copyFeedback"
        :variant="copyFeedback.ok ? 'success' : 'error'"
      >
        {{ copyFeedback.message }}
      </Alert>
    </div>
    <template #footer>
      <Button @click="copyKey">
        Copier
      </Button>
      <Button
        variant="primary"
        autofocus
        @click="revealed = null"
      >
        J’ai copié la clé
      </Button>
    </template>
  </Modal>

  <ConfirmDialog
    :open="toRevoke !== null"
    title="Révoquer cette clé ?"
    :message="`Tout ce qui utilise « ${toRevoke?.name ?? ''} » cessera aussitôt de fonctionner. Cette action est définitive.`"
    confirm-label="Révoquer"
    :loading="revoking"
    @confirm="confirmRevoke"
    @cancel="toRevoke = null"
  />
</template>
