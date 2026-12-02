import { describe, expect, it } from 'bun:test';
import { collectImages } from './collect';
import type { Components } from './compile';
import type { SerializedField } from './model';

const components: Components = {
  carte: { fields: [{ name: 'visuel', kind: 'image' }, { name: 'texte', kind: 'text' }] },
  bandeau: { fields: [{ name: 'fond', kind: 'image' }, { name: 'carte', kind: 'component', of: 'carte' }] },
};

const fields: SerializedField[] = [
  { name: 'titre', kind: 'text' },
  { name: 'photo', kind: 'image' },
  { name: 'bandeau', kind: 'component', of: 'bandeau' },
  { name: 'cartes', kind: 'list', of: 'carte' },
  { name: 'etapes', kind: 'repeater', fields: [{ name: 'icone', kind: 'image' }] },
];

describe('collectImages', () => {
  it('relève chaque champ image rempli, avec son pointeur, à toute profondeur', () => {
    const found = collectImages(
      fields,
      components,
      {
        titre: 'Bonjour',
        photo: 'p',
        bandeau: { fond: 'f', carte: { visuel: 'bc', texte: 'x' } },
        cartes: [{ visuel: 'c0' }, { texte: 'sans image' }, { visuel: 'c2' }],
        etapes: [{ icone: 'e0' }],
      },
      '/3',
    );
    expect(found).toEqual([
      { path: '/3/photo', id: 'p' },
      { path: '/3/bandeau/fond', id: 'f' },
      { path: '/3/bandeau/carte/visuel', id: 'bc' },
      { path: '/3/cartes/0/visuel', id: 'c0' },
      { path: '/3/cartes/2/visuel', id: 'c2' },
      { path: '/3/etapes/0/icone', id: 'e0' },
    ]);
  });

  it('ignore un champ image vide ou absent', () => {
    expect(collectImages(fields, components, { photo: '' })).toEqual([]);
    expect(collectImages(fields, components, {})).toEqual([]);
  });

  it('ignore ce qui n’a pas la forme attendue, et un composant inconnu', () => {
    expect(collectImages(fields, components, { cartes: 'pas une liste', bandeau: null })).toEqual([]);
    expect(collectImages([{ name: 'x', kind: 'component', of: 'disparu' }], components, { x: { visuel: 'v' } })).toEqual([]);
    expect(collectImages(fields, components, 'pas un objet')).toEqual([]);
  });
});
