<script setup lang="ts">
import Alert from '@repo/ui/components/atoms/Alert.vue';
import Button from '@repo/ui/components/atoms/Button.vue';
import Input from '@repo/ui/components/atoms/Input.vue';
import FormField from '@repo/ui/components/molecules/FormField.vue';
import AuthLayout from '@repo/ui/components/templates/AuthLayout.vue';
import { nextTick, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuth } from '@/composables/useAuth';
import { safeRedirect } from '@/lib/redirect';

const router = useRouter();
const route = useRoute();
const auth = useAuth();

const form = ref<HTMLFormElement | null>(null);
const email = ref('');
const password = ref('');
// Ce que la personne doit corriger dans un champ, et ce que le serveur a refusé : deux choses distinctes.
const fieldErrors = reactive<{ email?: string; password?: string }>({});
const failure = ref<string | undefined>(undefined);
const submitting = ref(false);

async function submit(): Promise<void> {
  failure.value = undefined;
  fieldErrors.email = email.value.trim() ? undefined : 'Saisissez votre adresse e-mail.';
  fieldErrors.password = password.value ? undefined : 'Saisissez votre mot de passe.';

  if (fieldErrors.email || fieldErrors.password) {
    // Le focus va au premier champ à corriger : l'erreur est lue par qui n'a pas vu l'écran changer.
    await nextTick();
    form.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    return;
  }

  submitting.value = true;
  const result = await auth.login(email.value.trim(), password.value);
  submitting.value = false;

  if (result.ok) {
    await router.replace(safeRedirect(route.query.redirect));
    return;
  }
  failure.value = result.message;
}
</script>

<template>
  <AuthLayout
    name="Prisme"
    title="Connexion"
    description="Accédez à l’administration de votre site."
  >
    <form
      ref="form"
      class="flex flex-col gap-5"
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
        label="Adresse e-mail"
        required
        :error="fieldErrors.email"
      >
        <Input
          v-bind="field"
          v-model="email"
          type="email"
          autocomplete="username"
        />
      </FormField>

      <FormField
        v-slot="field"
        label="Mot de passe"
        required
        :error="fieldErrors.password"
      >
        <Input
          v-bind="field"
          v-model="password"
          type="password"
          autocomplete="current-password"
        />
      </FormField>

      <Button
        type="submit"
        variant="primary"
        class="w-full"
        :loading="submitting"
      >
        Se connecter
      </Button>
    </form>
  </AuthLayout>
</template>
