import { describe, expect, test } from 'bun:test';
import {
  altOf,
  buildFolderTree,
  flattenFolderTree,
  folderChoices,
  folderPath,
  formatSize,
  typeLabel,
  uploadRefusals,
} from './media';

const rows = [
  { id: 'b', parent: null, name: 'Boutique' },
  { id: 'a', parent: null, name: 'Articles' },
  { id: 'a2', parent: 'a', name: 'Été' },
  { id: 'a1', parent: 'a', name: 'Automne' },
  { id: 'a1x', parent: 'a1', name: 'Forêt' },
];

describe('buildFolderTree', () => {
  test('trie par nom à chaque niveau, avec accents', () => {
    const tree = buildFolderTree(rows);
    expect(tree.map((node) => node.name)).toEqual(['Articles', 'Boutique']);
    expect(tree[0]?.children.map((node) => node.name)).toEqual(['Automne', 'Été']);
  });

  test('porte la profondeur de chaque dossier', () => {
    const flat = flattenFolderTree(buildFolderTree(rows));
    expect(flat.map((node) => [node.name, node.level])).toEqual([
      ['Articles', 0],
      ['Automne', 1],
      ['Forêt', 2],
      ['Été', 1],
      ['Boutique', 0],
    ]);
  });

  test('rend à la racine un dossier orphelin plutôt que de le perdre', () => {
    const tree = buildFolderTree([{ id: 'x', parent: 'disparu', name: 'Orphelin' }]);
    expect(tree.map((node) => node.name)).toEqual(['Orphelin']);
  });

  test('ne boucle pas sur une référence circulaire', () => {
    const tree = buildFolderTree([
      { id: 'r', parent: null, name: 'Racine' },
      { id: 'a', parent: 'b', name: 'A' },
      { id: 'b', parent: 'a', name: 'B' },
    ]);
    expect(flattenFolderTree(tree).map((node) => node.name)).toEqual(['Racine']);
  });
});

describe('folderChoices', () => {
  const tree = buildFolderTree(rows);

  test('met la racine en tête, puis l’arbre indenté', () => {
    const choices = folderChoices(tree, 'Racine');
    expect(choices[0]).toEqual({ value: '', label: 'Racine' });
    expect(choices.map((choice) => choice.value)).toEqual(['', 'a', 'a1', 'a1x', 'a2', 'b']);
    expect(choices[2]?.label.startsWith(' ')).toBe(true);
  });

  test('retire un dossier et ses descendants : on ne le déplace pas dans l’un des siens', () => {
    const choices = folderChoices(tree, 'Racine', 'a');
    expect(choices.map((choice) => choice.value)).toEqual(['', 'b']);
  });

  test('retire un sous-dossier sans toucher à son parent', () => {
    const choices = folderChoices(tree, 'Racine', 'a1');
    expect(choices.map((choice) => choice.value)).toEqual(['', 'a', 'a2', 'b']);
  });
});

describe('folderPath', () => {
  test('rend le chemin depuis la racine', () => {
    expect(folderPath(rows, 'a1x').map((row) => row.name)).toEqual(['Articles', 'Automne', 'Forêt']);
  });

  test('est vide à la racine ou pour un dossier inconnu', () => {
    expect(folderPath(rows, null)).toEqual([]);
    expect(folderPath(rows, 'inconnu')).toEqual([]);
  });
});

describe('formatSize', () => {
  test('choisit l’unité et la virgule française', () => {
    expect(formatSize(512)).toBe('512 o');
    expect(formatSize(1536)).toBe('1,5 Ko');
    expect(formatSize(5 * 1024 * 1024)).toBe('5,0 Mo');
  });
});

describe('typeLabel et altOf', () => {
  test('nomme le type', () => {
    expect(typeLabel('application/pdf')).toBe('PDF');
    expect(typeLabel('image/webp')).toBe('Image WEBP');
  });

  test('prend le texte alternatif écrit, à défaut le titre, à défaut le nom', () => {
    expect(altOf({ alt: 'Une sonde', title: 'sonde', filenameOriginal: 'sonde.png' })).toBe('Une sonde');
    expect(altOf({ alt: null, title: 'sonde', filenameOriginal: 'sonde.png' })).toBe('sonde');
    expect(altOf({ alt: '', title: null, filenameOriginal: 'sonde.png' })).toBe('sonde.png');
  });
});

describe('uploadRefusals', () => {
  test('nomme le fichier refusé, quand un seul est parti', () => {
    const messages = uploadRefusals(['logo.svg'], [{ path: '/file', reason: 'type' }]);
    expect(messages).toEqual(['« logo.svg » n’est pas d’un type accepté : une image (JPEG, PNG, GIF, WebP, AVIF) ou un PDF.']);
  });

  test('retrouve LEQUEL des fichiers d’un lot est refusé', () => {
    const messages = uploadRefusals(
      ['a.png', 'b.png', 'c.pdf'],
      [
        { path: '/file/1', reason: 'type' },
        { path: '/file/2', reason: 'too_large' },
      ],
    );
    expect(messages[0]).toContain('« b.png »');
    expect(messages[1]).toBe('« c.pdf » dépasse 10 Mo.');
  });

  test('ignore ce qui ne vise pas un fichier, et dit « un fichier » si l’index est inconnu', () => {
    expect(uploadRefusals(['a.png'], [{ path: '/folder', reason: 'format' }])).toEqual([]);
    expect(uploadRefusals([], [{ path: '/file/3', reason: 'too_large' }])).toEqual(['« Un fichier » dépasse 10 Mo.']);
  });
});
