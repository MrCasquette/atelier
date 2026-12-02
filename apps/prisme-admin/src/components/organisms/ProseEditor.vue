<script setup lang="ts">
import {
  CORE_DIRECTIVES,
  describeIssue,
  type DirectiveShape,
  parseProse,
  proseIssues,
  proseToHtml,
} from '@axiome-apps/atelier-prose';
import Button from '@repo/ui/components/atoms/Button.vue';
import Textarea from '@repo/ui/components/atoms/Textarea.vue';
import { computed, nextTick, ref, useId } from 'vue';
import { insertDirective } from '@/lib/prose-insert';

// La surface d'édition d'un texte enrichi : la source, son aperçu, et ce qui ne va pas
// (ADR-0061 §9, ADR-0064).
//
// Le texte source est l'UNIQUE vérité — l'aperçu n'est pas un second éditeur, il n'y a donc aucun
// aller-retour qui reformaterait ce qu'on a écrit. Un seul parse sert l'aperçu et les constats.
//
// Rien n'est refusé, ici ni à l'enregistrement : un constat s'affiche, l'auteur corrige ou non, et
// un brouillon reste enregistrable.
defineOptions({ inheritAttrs: false });

const model = defineModel<string>({ default: '' });

const view = ref<'source' | 'preview'>('source');
const field = ref<InstanceType<typeof Textarea> | null>(null);
const previewId = useId();

const tree = computed(() => parseProse(model.value));
const html = computed(() => proseToHtml(tree.value));
const issues = computed(() => proseIssues(tree.value).map(describeIssue));

// Le noyau se DÉCOUVRE : la barre ne recopie pas la liste, elle lit le registre. Une directive de
// plus au noyau apparaît ici sans qu'on y touche.
const directives = computed(() => Object.entries(CORE_DIRECTIVES));

// `$el` est typé `any` : le `instanceof` est ce qui le réduit, et il est vrai — si la racine n'était
// pas un `<textarea>`, l'insertion se replierait en fin de texte au lieu de casser.
function element(): HTMLTextAreaElement | null {
  const node: unknown = field.value?.$el;
  return node instanceof HTMLTextAreaElement ? node : null;
}

function insert(name: string, shape: DirectiveShape): void {
  const target = element();
  const value = model.value;
  const start = target?.selectionStart ?? value.length;
  const end = target?.selectionEnd ?? value.length;

  const inserted = insertDirective(value, start, end, name, shape);
  model.value = inserted.value;

  nextTick(() => {
    const again = element();
    if (!again) return;
    again.focus();
    again.setSelectionRange(inserted.caret, inserted.caret);
  });
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <!-- Deux vues exclusives : la source reste l'unique vérité. -->
      <div
        role="group"
        aria-label="Affichage du texte"
        class="flex gap-1"
      >
        <Button
          size="sm"
          :variant="view === 'source' ? 'primary' : 'secondary'"
          :aria-pressed="view === 'source' ? 'true' : 'false'"
          @click="view = 'source'"
        >
          Source
        </Button>
        <Button
          size="sm"
          :variant="view === 'preview' ? 'primary' : 'secondary'"
          :aria-pressed="view === 'preview' ? 'true' : 'false'"
          :aria-controls="previewId"
          @click="view = 'preview'"
        >
          Aperçu
        </Button>
      </div>

      <div
        v-if="view === 'source'"
        role="group"
        aria-label="Insérer une directive"
        class="flex flex-wrap gap-1"
      >
        <Button
          v-for="[name, spec] in directives"
          :key="name"
          size="sm"
          variant="ghost"
          @click="insert(name, spec.shape)"
        >
          {{ name }}
        </Button>
      </div>
    </div>

    <Textarea
      v-show="view === 'source'"
      v-bind="$attrs"
      ref="field"
      v-model="model"
      :rows="10"
    />

    <!-- Le HTML vient de `proseToHtml`, clos par construction : le HTML brut est refusé à l'entrée,
         les adresses sont filtrées, les noms d'attributs sont inertes (ADR-0061 §7). C'est l'emploi
         de `v-html` que l'ADR admet, et il est motivé : ici le contenu vient de l'éditeur lui-même. -->
    <!-- eslint-disable vue/no-v-html -->
    <div
      v-show="view === 'preview'"
      :id="previewId"
      class="prose-preview min-h-40 rounded-md border border-line bg-surface px-3 py-2 text-sm text-fg"
      v-html="html"
    />
    <!-- eslint-enable vue/no-v-html -->

    <!-- Les constats, sous le champ, à qui tient le texte sous les yeux. Ils n'empêchent rien
         d'enregistrer (ADR-0064 §2). -->
    <ul
      v-if="issues.length > 0"
      aria-label="Points à vérifier dans le texte"
      class="flex flex-col gap-1 text-xs text-warn-ink"
    >
      <li
        v-for="issue in issues"
        :key="issue"
      >
        <span class="sr-only">Attention : </span>{{ issue }}
      </li>
    </ul>
  </div>
</template>

<style scoped>
/* Les directives se stylent par leur `data-*`, jamais par une classe (ADR-0061 §5). Ce dessin n'est
   pas un thème : il rend seulement les frontières VISIBLES, pour que l'auteur voie ce qu'il vient
   d'écrire. Un thème réel le remplacera sans toucher au contenu. */
.prose-preview :deep(p) {
  margin-bottom: 0.5rem;
}

.prose-preview :deep(a) {
  color: var(--primary-ink);
  text-decoration: underline;
}

.prose-preview :deep([data-directive]) {
  display: block;
  margin-bottom: 0.5rem;
  border-left: 3px solid var(--fg-3);
  background: var(--surface-2);
  padding: 0.5rem 0.75rem;
}

.prose-preview :deep([data-directive='warning']) {
  border-left-color: var(--warn-ink);
  background: var(--warn-soft);
}

.prose-preview :deep([data-directive='highlight']) {
  display: inline;
  border-left: none;
  background: var(--warn-soft);
  padding: 0 0.15rem;
}

/* Le nom de la directive précède son contenu : l'auteur lit ce qu'il a écrit, la couleur ne porte
   pas seule l'information. */
.prose-preview :deep([data-directive]::before) {
  content: attr(data-directive);
  display: block;
  margin-bottom: 0.25rem;
  font-size: 0.65rem;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--fg-2);
}

.prose-preview :deep([data-directive='highlight']::before) {
  display: none;
}
</style>
