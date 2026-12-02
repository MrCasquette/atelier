import { describe, expect, test } from 'bun:test';
import { type Definition, entriesOf, type Field, fieldCountLabel, fieldTypeLabel } from './blocks';

describe('fieldTypeLabel', () => {
  test('nomme les types simples en français', () => {
    expect(fieldTypeLabel({ name: 'a', kind: 'text' })).toBe('Texte');
    expect(fieldTypeLabel({ name: 'a', kind: 'richText' })).toBe('Texte enrichi');
    expect(fieldTypeLabel({ name: 'a', kind: 'boolean' })).toBe('Oui / non');
    expect(fieldTypeLabel({ name: 'a', kind: 'image' })).toBe('Image');
  });

  test('distingue le nombre entier, et la date avec heure', () => {
    expect(fieldTypeLabel({ name: 'a', kind: 'number' })).toBe('Nombre');
    expect(fieldTypeLabel({ name: 'a', kind: 'number', integer: true })).toBe('Nombre entier');
    expect(fieldTypeLabel({ name: 'a', kind: 'date' })).toBe('Date');
    expect(fieldTypeLabel({ name: 'a', kind: 'date', time: true })).toBe('Date et heure');
  });

  test('liste les choix d’une énumération', () => {
    const field: Field = {
      name: 'ton',
      kind: 'enum',
      options: [
        { value: 'a', label: 'Sobre' },
        { value: 'b', label: 'Vif' },
      ],
    };
    expect(fieldTypeLabel(field)).toBe('Choix (Sobre, Vif)');
    expect(fieldTypeLabel({ ...field, multiple: true })).toBe('Choix multiples (Sobre, Vif)');
  });

  test('dit la cible d’un lien, d’un composant et d’une liste', () => {
    expect(fieldTypeLabel({ name: 'a', kind: 'ref', to: 'page' })).toBe('Lien vers : page');
    expect(fieldTypeLabel({ name: 'a', kind: 'component', of: 'cta' })).toBe('Composant : cta');
    expect(fieldTypeLabel({ name: 'a', kind: 'list', of: 'carte' })).toBe('Liste de : carte');
  });

  test('compte les champs d’un groupe répétable, au singulier comme au pluriel', () => {
    const one: Field = { name: 'g', kind: 'repeater', fields: [{ name: 'a', kind: 'text' }] };
    const two: Field = { ...one, fields: [{ name: 'a', kind: 'text' }, { name: 'b', kind: 'text' }] };
    expect(fieldTypeLabel(one)).toBe('Groupe répétable (1 champ)');
    expect(fieldTypeLabel(two)).toBe('Groupe répétable (2 champs)');
  });
});

describe('fieldCountLabel', () => {
  test('accorde le mot au nombre', () => {
    expect(fieldCountLabel(0)).toBe('aucun champ');
    expect(fieldCountLabel(1)).toBe('1 champ');
    expect(fieldCountLabel(4)).toBe('4 champs');
  });
});

describe('entriesOf', () => {
  const definition = (name: string, label?: string): Definition => ({ name, label, fields: [] });

  test('prend le libellé déclaré, à défaut le nom', () => {
    const entries = entriesOf({ hero: definition('hero', 'Bandeau'), faq: definition('faq') });
    expect(entries.map((e) => [e.name, e.title])).toEqual([
      ['hero', 'Bandeau'],
      ['faq', 'faq'],
    ]);
  });

  test('trie par titre, sans tenir compte de la casse ni des accents', () => {
    const entries = entriesOf({
      b: definition('b', 'Éditorial'),
      a: definition('a', 'Zèbre'),
      c: definition('c', 'accueil'),
    });
    expect(entries.map((e) => e.title)).toEqual(['accueil', 'Éditorial', 'Zèbre']);
  });
});
