import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { expectAccessible } from '../../test/a11y';
import Checkbox from './Checkbox.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Checkbox', () => {
  it('se nomme par son texte : le libellé enveloppe la case', () => {
    const wrapper = mount(Checkbox, { slots: { default: 'Réservé aux membres' } });
    expect(wrapper.element.tagName).toBe('LABEL');
    expect(wrapper.find('input').attributes('type')).toBe('checkbox');
    expect(wrapper.text()).toBe('Réservé aux membres');
  });

  it('met à jour son modèle quand on coche', async () => {
    const wrapper = mount(Checkbox, {
      props: { modelValue: false, 'onUpdate:modelValue': (v: boolean | undefined) => wrapper.setProps({ modelValue: v }) },
      slots: { default: 'Visible' },
    });
    await wrapper.find('input').setValue(true);
    expect(wrapper.props('modelValue')).toBe(true);
  });

  it('porte les attributs natifs sur la case', () => {
    const wrapper = mount(Checkbox, { attrs: { name: 'options', value: 'a', disabled: true }, slots: { default: 'A' } });
    expect(wrapper.find('input').attributes('name')).toBe('options');
    expect(wrapper.find('input').attributes('disabled')).toBeDefined();
  });

  it('n’a aucune violation d’accessibilité', async () => {
    const wrapper = mount(Checkbox, { slots: { default: 'Visible' }, attachTo: document.body });
    await expectAccessible(wrapper.element);
  });
});
