import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { expectAccessible } from '../../test/a11y';
import Input from './Input.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Input', () => {
  it('met à jour son modèle à la saisie', async () => {
    const wrapper = mount(Input, {
      props: { modelValue: '', 'onUpdate:modelValue': (v: string | undefined) => wrapper.setProps({ modelValue: v }) },
    });
    await wrapper.find('input').setValue('Accueil');
    expect(wrapper.props('modelValue')).toBe('Accueil');
  });

  it('laisse passer les attributs natifs sur le champ', () => {
    const wrapper = mount(Input, {
      attrs: { id: 'titre', placeholder: 'À propos', 'aria-describedby': 'aide', autocomplete: 'off' },
    });
    const input = wrapper.find('input');
    expect(input.attributes('id')).toBe('titre');
    expect(input.attributes('aria-describedby')).toBe('aide');
    expect(input.attributes('placeholder')).toBe('À propos');
  });

  it('marque le champ invalide pour les technologies d’assistance', () => {
    const wrapper = mount(Input, { props: { invalid: true } });
    expect(wrapper.find('input').attributes('aria-invalid')).toBe('true');
  });

  it('ne déclare pas aria-invalid quand tout va bien', () => {
    const wrapper = mount(Input);
    expect(wrapper.find('input').attributes('aria-invalid')).toBeUndefined();
  });

  it('prend le type demandé', () => {
    const wrapper = mount(Input, { props: { type: 'password' } });
    expect(wrapper.find('input').attributes('type')).toBe('password');
  });

  it('n’a aucune violation d’accessibilité quand il est nommé', async () => {
    const wrapper = mount(Input, { attrs: { 'aria-label': 'Titre' }, attachTo: document.body });
    await expectAccessible(wrapper.element);
  });
});
