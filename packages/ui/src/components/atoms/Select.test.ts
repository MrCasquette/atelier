import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { expectAccessible } from '../../test/a11y';
import Select from './Select.vue';

const options = [
  { value: 'draft', label: 'Brouillon' },
  { value: 'published', label: 'Publiée' },
  { value: 'archived', label: 'Archivée', disabled: true },
];

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Select', () => {
  it('rend une liste native avec ses options', () => {
    const wrapper = mount(Select, { props: { options } });
    const labels = wrapper.findAll('option').map((o) => o.text());
    expect(labels).toEqual(['Brouillon', 'Publiée', 'Archivée']);
    expect(wrapper.findAll('option')[2]?.attributes('disabled')).toBeDefined();
  });

  it('propose un choix invite désactivé quand on lui donne un placeholder', () => {
    const wrapper = mount(Select, { props: { options, placeholder: 'Choisir un statut' } });
    const first = wrapper.findAll('option')[0];
    expect(first?.text()).toBe('Choisir un statut');
    expect(first?.attributes('disabled')).toBeDefined();
  });

  it('met à jour son modèle au choix', async () => {
    const wrapper = mount(Select, {
      props: { options, modelValue: 'draft', 'onUpdate:modelValue': (v: string | undefined) => wrapper.setProps({ modelValue: v }) },
    });
    await wrapper.find('select').setValue('published');
    expect(wrapper.props('modelValue')).toBe('published');
  });

  it('porte les attributs natifs sur le select, pas sur l’enveloppe', () => {
    const wrapper = mount(Select, { props: { options }, attrs: { id: 'statut', 'aria-describedby': 'aide' } });
    expect(wrapper.find('select').attributes('id')).toBe('statut');
    expect(wrapper.find('select').attributes('aria-describedby')).toBe('aide');
    expect(wrapper.attributes('id')).toBeUndefined();
  });

  it('marque le champ invalide', () => {
    const wrapper = mount(Select, { props: { options, invalid: true } });
    expect(wrapper.find('select').attributes('aria-invalid')).toBe('true');
  });

  it('n’a aucune violation d’accessibilité quand il est nommé', async () => {
    const wrapper = mount(Select, { props: { options }, attrs: { 'aria-label': 'Statut' }, attachTo: document.body });
    await expectAccessible(wrapper.element);
  });
});
