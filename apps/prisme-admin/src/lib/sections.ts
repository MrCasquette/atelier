import type { Field, Registry } from '@/lib/blocks';

// Ce que l'éditeur de sections sait faire d'une section et de ses données. Pur : aucun appel, aucun
// composant. La déclaration (les champs) est ordonnée ; la DONNÉE est indexée par nom (ADR-0049).

export type SectionData = Record<string, unknown>;

/** Une section en cours d'édition. `key` n'existe que côté écran : il identifie la ligne dans la liste. */
export interface SectionDraft {
  key: string;
  type: string;
  name: string | null;
  data: SectionData;
}

/** Ce que le serveur attend pour une section (`PUT /content/pages/:id/sections`). */
export interface SectionInput {
  type: string;
  name?: string;
  data: SectionData;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asRecord(value: unknown): SectionData {
  return isRecord(value) ? value : {};
}

/** Les sections d'une page chargée, en brouillons : ordre du serveur, donnée réduite à un objet. */
export function draftsFromPage(
  sections: readonly { id: string; name: string | null; type: string; data: unknown; sort: number }[],
): SectionDraft[] {
  return [...sections]
    .sort((a, b) => a.sort - b.sort)
    .map((section) => ({
      key: section.id,
      type: section.type,
      name: section.name,
      data: asRecord(section.data),
    }));
}

/** Une empreinte de ce que l'écran édite, pour savoir si quelque chose a changé depuis l'enregistrement. */
export function snapshotOf(drafts: readonly SectionDraft[]): string {
  return JSON.stringify(drafts.map((draft) => [draft.type, draft.name, draft.data]));
}

// ── Valeurs de départ ─────────────────────────────────────────────────────────────────────────

/** Valeur d'un champ qu'on vient d'ajouter : sa valeur par défaut, à défaut le vide de son type. */
export function emptyValue(field: Field, registry: Registry): unknown {
  switch (field.kind) {
    case 'text':
    case 'richText':
    case 'date':
      return field.default ?? '';
    case 'number':
      return field.default ?? null;
    case 'boolean':
      return field.default ?? false;
    case 'enum':
      return field.default ?? (field.multiple ? [] : '');
    case 'image':
    case 'ref':
      return null;
    case 'component': {
      const definition = registry.components[field.of];
      return definition ? emptyFields(definition.fields, registry) : {};
    }
    case 'list':
    case 'repeater':
      return [];
  }
}

export function emptyFields(fields: readonly Field[], registry: Registry): SectionData {
  const data: SectionData = {};
  for (const field of fields) data[field.name] = emptyValue(field, registry);
  return data;
}

// ── Envoi : retirer les vides ─────────────────────────────────────────────────────────────────
//
// Le serveur valide `date`, `image` et `ref` par leur format : envoyer `''` pour un champ vide
// échouerait. On omet donc les valeurs vides avant l'envoi — un champ obligatoire vide devient une
// clé absente, ce que le validateur signale en `required`, au bon endroit.
//
// Ce dont la valeur n'est pas examinée ici (texte enrichi, image, lien) traverse TEL QUEL : une
// valeur qu'on ne comprend pas ne doit jamais être perdue à l'enregistrement.

const OMIT = Symbol('omit');
type Pruned = unknown | typeof OMIT;

function isEmptyScalar(value: unknown): boolean {
  return value === undefined || value === null || value === '';
}

function pruneValue(field: Field, value: unknown, registry: Registry): Pruned {
  switch (field.kind) {
    case 'text':
    case 'date':
      return typeof value === 'string' && value !== '' ? value : OMIT;
    case 'number':
      return typeof value === 'number' && Number.isFinite(value) ? value : OMIT;
    case 'boolean':
      return typeof value === 'boolean' ? value : false;
    case 'enum':
      if (field.multiple) return Array.isArray(value) && value.length > 0 ? value : OMIT;
      return typeof value === 'string' && value !== '' ? value : OMIT;
    case 'richText':
    case 'image':
    case 'ref':
      return isEmptyScalar(value) ? OMIT : value;
    case 'component': {
      const definition = registry.components[field.of];
      // Un composant que le registre ne connaît plus : on n'y touche pas.
      if (!definition) return isEmptyScalar(value) ? OMIT : value;
      return pruneFields(definition.fields, asRecord(value), registry);
    }
    case 'list': {
      const definition = registry.components[field.of];
      if (!definition) return isEmptyScalar(value) ? OMIT : value;
      if (!Array.isArray(value)) return OMIT;
      const items = value.map((item) => pruneFields(definition.fields, asRecord(item), registry));
      return items.length > 0 ? items : OMIT;
    }
    case 'repeater': {
      if (!Array.isArray(value)) return OMIT;
      const items = value.map((item) => pruneFields(field.fields, asRecord(item), registry));
      return items.length > 0 ? items : OMIT;
    }
  }
}

export function pruneFields(
  fields: readonly Field[],
  data: SectionData,
  registry: Registry,
): SectionData {
  const pruned: SectionData = {};
  for (const field of fields) {
    const value = pruneValue(field, data[field.name], registry);
    if (value !== OMIT) pruned[field.name] = value;
  }
  return pruned;
}

/** Les sections telles que le serveur les attend. Un type de bloc inconnu garde sa donnée intacte. */
export function toSectionInputs(drafts: readonly SectionDraft[], registry: Registry): SectionInput[] {
  return drafts.map((draft) => {
    const definition = registry.sections[draft.type];
    const data = definition ? pruneFields(definition.fields, draft.data, registry) : draft.data;
    return draft.name ? { type: draft.type, name: draft.name, data } : { type: draft.type, data };
  });
}

// ── Liste ordonnée ────────────────────────────────────────────────────────────────────────────

/** Déplace l'élément de `from` vers `to`, sans toucher l'original. Hors bornes : la liste est rendue telle quelle. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return [...items];
  const next = [...items];
  const [moved] = next.splice(from, 1);
  if (moved !== undefined) next.splice(to, 0, moved);
  return next;
}

// ── Erreurs de validation, par champ ──────────────────────────────────────────────────────────

export interface ServerIssue {
  /** Pointeur JSON depuis la liste des sections : `/2/titre`, `/0/cartes/1/texte`. */
  path: string;
  reason: string;
}

const REASON_TEXT: Record<string, string> = {
  required: 'Ce champ est obligatoire.',
  type: 'La valeur n’a pas le bon type.',
  not_allowed: 'Cette valeur n’est pas autorisée.',
  too_small: 'Trop court, ou trop petit.',
  too_large: 'Trop long, ou trop grand.',
  format: 'Le format n’est pas valide.',
};

export function issueText(reason: string): string {
  return REASON_TEXT[reason] ?? 'Cette valeur est refusée.';
}

/** Les refus du serveur, rangés par pointeur : chaque champ lit le sien. Le premier refus d'un champ l'emporte. */
export function issuesByPath(issues: readonly ServerIssue[]): Record<string, string> {
  const byPath: Record<string, string> = {};
  for (const issue of issues) byPath[issue.path] ??= issueText(issue.reason);
  return byPath;
}

/** Le numéro (à partir de 0) de la section qu'un pointeur désigne. */
export function sectionIndexOf(path: string): number | null {
  const first = path.split('/')[1];
  if (first === undefined || !/^\d+$/.test(first)) return null;
  return Number(first);
}
