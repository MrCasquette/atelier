import { describe, expect, test } from 'bun:test';
import type { Registry } from './blocks';
import {
  emptyFields,
  issuesByPath,
  issueText,
  moveItem,
  pruneFields,
  type SectionDraft,
  sectionIndexOf,
  toSectionInputs,
} from './sections';

const registry: Registry = {
  version: 1,
  sections: {
    hero: {
      name: 'hero',
      fields: [
        { name: 'titre', kind: 'text', required: true },
        { name: 'visible', kind: 'boolean' },
        { name: 'cta', kind: 'component', of: 'lien' },
        { name: 'cartes', kind: 'list', of: 'carte' },
        { name: 'etapes', kind: 'repeater', fields: [{ name: 'texte', kind: 'text' }] },
        { name: 'image', kind: 'image' },
      ],
    },
  },
  components: {
    lien: { name: 'lien', fields: [{ name: 'libelle', kind: 'text' }, { name: 'ton', kind: 'enum', options: [{ value: 'a', label: 'A' }], default: 'a' }] },
    carte: { name: 'carte', fields: [{ name: 'texte', kind: 'text' }] },
  },
};

const fields = registry.sections.hero?.fields ?? [];

describe('emptyFields', () => {
  test('donne à chaque champ le vide de son type, ou sa valeur par défaut', () => {
    expect(emptyFields(fields, registry)).toEqual({
      titre: '',
      visible: false,
      cta: { libelle: '', ton: 'a' },
      cartes: [],
      etapes: [],
      image: null,
    });
  });
});

describe('pruneFields', () => {
  test('omet les vides, pour que le serveur signale un champ obligatoire absent', () => {
    expect(pruneFields(fields, emptyFields(fields, registry), registry)).toEqual({
      visible: false,
      cta: { ton: 'a' },
    });
  });

  test('garde ce qui est saisi, à tous les niveaux', () => {
    const data = {
      titre: 'Bonjour',
      visible: true,
      cta: { libelle: 'Voir', ton: 'a' },
      cartes: [{ texte: 'Une' }, { texte: '' }],
      etapes: [{ texte: 'Première' }],
    };
    expect(pruneFields(fields, data, registry)).toEqual({
      titre: 'Bonjour',
      visible: true,
      cta: { libelle: 'Voir', ton: 'a' },
      cartes: [{ texte: 'Une' }, {}],
      etapes: [{ texte: 'Première' }],
    });
  });

  test('laisse traverser tel quel ce qu’on ne sait pas encore éditer', () => {
    const data = { titre: 'x', image: '8f14e45f-ceea-467f-a0e6-1d9a1a1c8a11' };
    expect(pruneFields(fields, data, registry).image).toBe('8f14e45f-ceea-467f-a0e6-1d9a1a1c8a11');
  });

  test('ne touche pas à la donnée d’un composant que le registre ne connaît plus', () => {
    const orphan = [{ name: 'x', kind: 'component' as const, of: 'disparu' }];
    expect(pruneFields(orphan, { x: { a: 1 } }, registry)).toEqual({ x: { a: 1 } });
  });

  test('ne garde pas un nombre invalide', () => {
    const numeric = [{ name: 'n', kind: 'number' as const }];
    expect(pruneFields(numeric, { n: Number.NaN }, registry)).toEqual({});
    expect(pruneFields(numeric, { n: 0 }, registry)).toEqual({ n: 0 });
  });
});

describe('toSectionInputs', () => {
  const draft = (over: Partial<SectionDraft>): SectionDraft => ({
    key: 'k',
    type: 'hero',
    name: null,
    data: { titre: 'Salut' },
    ...over,
  });

  test('range les sections dans l’ordre reçu, sans nom quand il n’y en a pas', () => {
    const inputs = toSectionInputs([draft({}), draft({ name: 'Haut', data: { titre: 'B' } })], registry);
    expect(inputs).toEqual([
      { type: 'hero', data: { titre: 'Salut', visible: false, cta: {} } },
      { type: 'hero', name: 'Haut', data: { titre: 'B', visible: false, cta: {} } },
    ]);
  });

  test('garde intacte la donnée d’un type de bloc que le registre ne connaît plus', () => {
    const inputs = toSectionInputs([draft({ type: 'ancien', data: { a: 1 } })], registry);
    expect(inputs).toEqual([{ type: 'ancien', data: { a: 1 } }]);
  });
});

describe('moveItem', () => {
  test('déplace un élément sans toucher l’original', () => {
    const items = ['a', 'b', 'c'];
    expect(moveItem(items, 0, 1)).toEqual(['b', 'a', 'c']);
    expect(moveItem(items, 2, 0)).toEqual(['c', 'a', 'b']);
    expect(items).toEqual(['a', 'b', 'c']);
  });

  test('rend la liste telle quelle hors des bornes', () => {
    expect(moveItem(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
    expect(moveItem(['a', 'b'], 1, 2)).toEqual(['a', 'b']);
  });
});

describe('les refus du serveur', () => {
  test('disent la raison en français, et gardent un repli', () => {
    expect(issueText('required')).toBe('Ce champ est obligatoire.');
    expect(issueText('inconnu')).toBe('Cette valeur est refusée.');
  });

  test('se rangent par pointeur, le premier refus d’un champ l’emportant', () => {
    const byPath = issuesByPath([
      { path: '/0/titre', reason: 'required' },
      { path: '/0/titre', reason: 'too_small' },
      { path: '/1/cartes/0/texte', reason: 'format' },
    ]);
    expect(byPath['/0/titre']).toBe('Ce champ est obligatoire.');
    expect(byPath['/1/cartes/0/texte']).toBe('Le format n’est pas valide.');
  });

  test('désignent la section d’un pointeur', () => {
    expect(sectionIndexOf('/3/titre')).toBe(3);
    expect(sectionIndexOf('/0')).toBe(0);
    expect(sectionIndexOf('/titre')).toBeNull();
    expect(sectionIndexOf('')).toBeNull();
  });
});
