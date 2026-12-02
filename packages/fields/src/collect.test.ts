import { describe, expect, it } from 'bun:test';
import { collectLinks } from './collect';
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
  { name: 'suite', kind: 'ref', to: 'page' },
];

describe('collectLinks', () => {
  it('relève chaque champ image ou lien rempli, avec son pointeur, à toute profondeur', () => {
    const found = collectLinks(
      fields,
      components,
      {
        titre: 'Bonjour',
        photo: 'p',
        bandeau: { fond: 'f', carte: { visuel: 'bc', texte: 'x' } },
        cartes: [{ visuel: 'c0' }, { texte: 'sans image' }, { visuel: 'c2' }],
        etapes: [{ icone: 'e0' }],
        suite: 'pg',
      },
      '/3',
    );
    expect(found).toEqual([
      { kind: 'image', path: '/3/photo', id: 'p' },
      { kind: 'image', path: '/3/bandeau/fond', id: 'f' },
      { kind: 'image', path: '/3/bandeau/carte/visuel', id: 'bc' },
      { kind: 'image', path: '/3/cartes/0/visuel', id: 'c0' },
      { kind: 'image', path: '/3/cartes/2/visuel', id: 'c2' },
      { kind: 'image', path: '/3/etapes/0/icone', id: 'e0' },
      { kind: 'ref', path: '/3/suite', id: 'pg', to: 'page' },
    ]);
  });

  it('ignore un champ image ou lien vide ou absent', () => {
    expect(collectLinks(fields, components, { photo: '', suite: '' })).toEqual([]);
    expect(collectLinks(fields, components, {})).toEqual([]);
  });

  it('ignore ce qui n’a pas la forme attendue, et un composant inconnu', () => {
    expect(collectLinks(fields, components, { cartes: 'pas une liste', bandeau: null })).toEqual([]);
    expect(collectLinks([{ name: 'x', kind: 'component', of: 'disparu' }], components, { x: { visuel: 'v' } })).toEqual([]);
    expect(collectLinks(fields, components, 'pas un objet')).toEqual([]);
  });
});
