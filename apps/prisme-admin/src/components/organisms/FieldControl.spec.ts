import { mount } from '@vue/test-utils';
import { expectAccessible } from '@repo/ui/test/a11y';
import { afterEach, describe, expect, it } from 'vitest';
import type { Field, Registry } from '@/lib/blocks';
import FieldControl from './FieldControl.vue';
import { issuesKey, registryKey } from './sections-context';

afterEach(() => {
  document.body.innerHTML = '';
});

const registry: Registry = {
  version: 1,
  sections: {},
  components: {
    carte: { name: 'carte', fields: [{ name: 'texte', kind: 'text', label: 'Texte de la carte' }] },
    lien: { name: 'lien', fields: [{ name: 'libelle', kind: 'text', label: 'Libellé' }] },
  },
};

function mountField(field: Field, modelValue: unknown, issues: Record<string, string> = {}) {
  const wrapper = mount(FieldControl, {
    props: {
      field,
      pointer: `/0/${field.name}`,
      modelValue,
      'onUpdate:modelValue': (value: unknown) => wrapper.setProps({ modelValue: value }),
    },
    global: { provide: { [registryKey]: registry, [issuesKey]: issues } },
    attachTo: document.body,
  });
  return wrapper;
}

const current = (wrapper: ReturnType<typeof mountField>) => wrapper.props('modelValue');

describe('FieldControl — saisie simple', () => {
  it('édite un texte, nommé par son libellé, avec son aide', async () => {
    const wrapper = mountField({ name: 'titre', kind: 'text', label: 'Titre', hint: 'Court.', required: true }, 'a');
    expect(wrapper.get('label').text()).toContain('Titre');
    expect(wrapper.text()).toContain('Court.');
    await wrapper.get('input').setValue('Bonjour');
    expect(current(wrapper)).toBe('Bonjour');
  });

  it('édite un nombre : vide donne null, un chiffre donne un nombre', async () => {
    const wrapper = mountField({ name: 'n', kind: 'number', integer: true }, null);
    expect(wrapper.get('input').attributes('type')).toBe('number');
    await wrapper.get('input').setValue('12');
    expect(current(wrapper)).toBe(12);
    await wrapper.get('input').setValue('');
    expect(current(wrapper)).toBeNull();
  });

  it('édite une date, avec ou sans heure', () => {
    expect(mountField({ name: 'd', kind: 'date' }, '').get('input').attributes('type')).toBe('date');
    expect(mountField({ name: 'd', kind: 'date', time: true }, '').get('input').attributes('type')).toBe(
      'datetime-local',
    );
  });

  it('bascule un oui / non', async () => {
    const wrapper = mountField({ name: 'v', kind: 'boolean', label: 'Visible' }, false);
    await wrapper.get('input').setValue(true);
    expect(current(wrapper)).toBe(true);
  });

  it('choisit une option parmi plusieurs', async () => {
    const wrapper = mountField(
      { name: 'ton', kind: 'enum', label: 'Ton', options: [{ value: 'a', label: 'Sobre' }, { value: 'b', label: 'Vif' }] },
      '',
    );
    await wrapper.get('select').setValue('b');
    expect(current(wrapper)).toBe('b');
  });

  it('coche plusieurs options', async () => {
    const wrapper = mountField(
      {
        name: 'tags',
        kind: 'enum',
        multiple: true,
        label: 'Tags',
        options: [{ value: 'a', label: 'Sobre' }, { value: 'b', label: 'Vif' }],
      },
      [],
    );
    const boxes = wrapper.findAll('input[type="checkbox"]');
    await boxes[0]?.setValue(true);
    await boxes[1]?.setValue(true);
    expect(current(wrapper)).toEqual(['a', 'b']);
    await boxes[0]?.setValue(false);
    expect(current(wrapper)).toEqual(['b']);
  });
});

describe('FieldControl — groupes', () => {
  it('édite les champs d’un composant, sans toucher aux autres clés', async () => {
    const wrapper = mountField({ name: 'cta', kind: 'component', of: 'lien', label: 'Bouton' }, { libelle: '', autre: 1 });
    expect(wrapper.get('legend').text()).toBe('Bouton');
    await wrapper.get('input').setValue('Voir');
    expect(current(wrapper)).toEqual({ libelle: 'Voir', autre: 1 });
  });

  it('ajoute, édite, ordonne et retire les éléments d’une liste', async () => {
    const wrapper = mountField({ name: 'cartes', kind: 'list', of: 'carte', label: 'Cartes' }, []);
    const add = wrapper.findAll('button').find((b) => b.text() === 'Ajouter un élément');
    await add?.trigger('click');
    await add?.trigger('click');
    expect(current(wrapper)).toEqual([{ texte: '' }, { texte: '' }]);

    const inputs = wrapper.findAll('input');
    await inputs[0]?.setValue('Une');
    await inputs[1]?.setValue('Deux');
    expect(current(wrapper)).toEqual([{ texte: 'Une' }, { texte: 'Deux' }]);

    await wrapper.findAll('button').find((b) => b.text().startsWith('Descendre'))?.trigger('click');
    expect(current(wrapper)).toEqual([{ texte: 'Deux' }, { texte: 'Une' }]);

    await wrapper.findAll('button').find((b) => b.text().startsWith('Retirer'))?.trigger('click');
    expect(current(wrapper)).toEqual([{ texte: 'Une' }]);
  });

  it('n’offre pas de monter sur le premier, ni de descendre sur le dernier', async () => {
    const wrapper = mountField({ name: 'cartes', kind: 'list', of: 'carte' }, [{ texte: 'a' }, { texte: 'b' }]);
    const up = wrapper.findAll('button').filter((b) => b.text().startsWith('Monter'));
    const down = wrapper.findAll('button').filter((b) => b.text().startsWith('Descendre'));
    expect(up[0]?.attributes('disabled')).toBeDefined();
    expect(up[1]?.attributes('disabled')).toBeUndefined();
    expect(down[1]?.attributes('disabled')).toBeDefined();
  });

  it('respecte le maximum d’une liste', () => {
    const wrapper = mountField({ name: 'cartes', kind: 'list', of: 'carte', max: 1 }, [{ texte: 'a' }]);
    const add = wrapper.findAll('button').find((b) => b.text() === 'Ajouter un élément');
    expect(add?.attributes('disabled')).toBeDefined();
  });

  it('édite un groupe répétable avec ses propres champs', async () => {
    const wrapper = mountField(
      { name: 'etapes', kind: 'repeater', label: 'Étapes', fields: [{ name: 'nom', kind: 'text', label: 'Nom' }] },
      [],
    );
    await wrapper.findAll('button').find((b) => b.text() === 'Ajouter un élément')?.trigger('click');
    await wrapper.get('input').setValue('Première');
    expect(current(wrapper)).toEqual([{ nom: 'Première' }]);
  });

  it('prévient, sans rien perdre, quand le composant n’existe plus', () => {
    const wrapper = mountField({ name: 'cta', kind: 'component', of: 'disparu' }, { a: 1 });
    expect(wrapper.text()).toContain('« disparu » n’existe plus');
    expect(wrapper.findAll('input')).toHaveLength(0);
    expect(current(wrapper)).toEqual({ a: 1 });
  });
});

describe('FieldControl — texte enrichi', () => {
  it('édite la source, nommée par son libellé, avec son aide', async () => {
    const wrapper = mountField({ name: 'corps', kind: 'richText', label: 'Corps', hint: 'En Markdown.' }, 'Bonjour');
    expect(wrapper.get('label').text()).toContain('Corps');
    expect(wrapper.text()).toContain('En Markdown.');
    await wrapper.get('textarea').setValue('Bonjour **vous**');
    expect(current(wrapper)).toBe('Bonjour **vous**');
  });

  it('est accessible avec son libellé, son aide et son refus', async () => {
    const wrapper = mountField(
      { name: 'corps', kind: 'richText', label: 'Corps', hint: 'En Markdown.' },
      'Un :warning[mot] ici.',
      { '/0/corps': 'Trop long.' },
    );
    await expectAccessible(wrapper.element);
  });

  it('montre le refus du serveur sous le champ', () => {
    const wrapper = mountField({ name: 'corps', kind: 'richText', label: 'Corps' }, '', { '/0/corps': 'Trop long.' });
    expect(wrapper.text()).toContain('Trop long.');
    expect(wrapper.get('textarea').attributes('aria-invalid')).toBe('true');
  });
});

describe('FieldControl — ce qu’on ne sait pas encore éditer', () => {
  it.each([
    { name: 'photo', kind: 'image' as const, label: 'Photo' },
    { name: 'cible', kind: 'ref' as const, label: 'Cible', to: 'page' },
  ])('dit que « $kind » se conserve, et ne propose aucune saisie', (field) => {
    const wrapper = mountField(field, 'valeur');
    expect(wrapper.text()).toContain('ne se modifie pas encore ici');
    expect(wrapper.findAll('input, select, textarea')).toHaveLength(0);
    expect(current(wrapper)).toBe('valeur');
  });
});

describe('FieldControl — refus du serveur', () => {
  it('montre le refus rangé sous le pointeur du champ', () => {
    const wrapper = mountField({ name: 'titre', kind: 'text', label: 'Titre' }, '', { '/0/titre': 'Ce champ est obligatoire.' });
    expect(wrapper.text()).toContain('Ce champ est obligatoire.');
    expect(wrapper.get('input').attributes('aria-invalid')).toBe('true');
  });

  it('montre le refus d’un élément de liste à son adresse exacte', () => {
    const wrapper = mountField({ name: 'cartes', kind: 'list', of: 'carte' }, [{ texte: '' }, { texte: '' }], {
      '/0/cartes/1/texte': 'Ce champ est obligatoire.',
    });
    const invalid = wrapper.findAll('input[aria-invalid="true"]');
    expect(invalid).toHaveLength(1);
    expect(wrapper.findAll('input')[1]?.attributes('aria-invalid')).toBe('true');
  });
});

describe('FieldControl — accessibilité', () => {
  it.each([
    { name: 't', kind: 'text' as const, label: 'Titre' },
    { name: 'v', kind: 'boolean' as const, label: 'Visible' },
    { name: 'e', kind: 'enum' as const, label: 'Ton', options: [{ value: 'a', label: 'A' }] },
    { name: 'm', kind: 'enum' as const, multiple: true, label: 'Tags', options: [{ value: 'a', label: 'A' }] },
    { name: 'c', kind: 'component' as const, of: 'lien', label: 'Bouton' },
    { name: 'l', kind: 'list' as const, of: 'carte', label: 'Cartes' },
  ])('n’a aucune violation d’accessibilité pour « $kind »', async (field) => {
    const wrapper = mountField(field, field.kind === 'list' ? [{ texte: 'a' }] : field.kind === 'component' ? {} : '');
    await expectAccessible(wrapper.element);
  });
});
