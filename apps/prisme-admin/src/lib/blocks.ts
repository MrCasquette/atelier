import type { ApiData, api } from '@/lib/api';

// Ce que l'écran des blocs sait dire d'une définition. Pur : aucun appel, aucun composant.

export type Registry = ApiData<ReturnType<typeof api.content.registry.get>>;
export type Definition = Registry['sections'][string];
export type Field = Definition['fields'][number];

/**
 * Le type d'un champ, en français, pour quelqu'un qui édite du contenu. Le `switch` est exhaustif sur
 * `kind` sans branche par défaut : une primitive ajoutée au socle fait échouer la compilation ici, là
 * où il manque un mot.
 */
export function fieldTypeLabel(field: Field): string {
  switch (field.kind) {
    case 'text':
      return 'Texte';
    case 'richText':
      return 'Texte enrichi';
    case 'number':
      return field.integer ? 'Nombre entier' : 'Nombre';
    case 'boolean':
      return 'Oui / non';
    case 'date':
      return field.time ? 'Date et heure' : 'Date';
    case 'enum': {
      const choices = field.options.map((option) => option.label).join(', ');
      return `${field.multiple ? 'Choix multiples' : 'Choix'} (${choices})`;
    }
    case 'image':
      return 'Image';
    case 'ref':
      return `Lien vers : ${field.to}`;
    case 'component':
      return `Composant : ${field.of}`;
    case 'list':
      return `Liste de : ${field.of}`;
    case 'repeater':
      return `Groupe répétable (${field.fields.length} ${field.fields.length > 1 ? 'champs' : 'champ'})`;
  }
}

/** « 3 champs », « 1 champ », « aucun champ ». */
export function fieldCountLabel(count: number): string {
  if (count === 0) return 'aucun champ';
  return `${count} ${count > 1 ? 'champs' : 'champ'}`;
}

export interface DefinitionEntry {
  name: string;
  /** Le libellé déclaré, à défaut le nom. */
  title: string;
  definition: Definition;
}

/** Les définitions d'un dictionnaire, triées par titre : l'ordre d'un objet JSON ne veut rien dire. */
export function entriesOf(definitions: Record<string, Definition>): DefinitionEntry[] {
  return Object.entries(definitions)
    .map(([name, definition]) => ({ name, title: definition.label ?? name, definition }))
    .sort((a, b) => a.title.localeCompare(b.title, 'fr'));
}
