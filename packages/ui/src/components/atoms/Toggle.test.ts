import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { expectAccessible } from '../../test/a11y';
import Toggle from './Toggle.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Toggle', () => {
  it('est un interrupteur : le rôle switch, nommé par son texte', () => {
    const wrapper = mount(Toggle, { slots: { default: 'Visible dans le menu' } });
    const input = wrapper.find('input');
    expect(input.attributes('role')).toBe('switch');
    expect(input.attributes('type')).toBe('checkbox');
    expect(wrapper.text()).toBe('Visible dans le menu');
  });

  it('met à jour son modèle quand on le bascule', async () => {
    const wrapper = mount(Toggle, {
      props: { modelValue: false, 'onUpdate:modelValue': (v: boolean | undefined) => wrapper.setProps({ modelValue: v }) },
      slots: { default: 'Actif' },
    });
    await wrapper.find('input').setValue(true);
    expect(wrapper.props('modelValue')).toBe(true);
  });

  it('reste atteignable au clavier : l’entrée n’est pas retirée de l’ordre de tabulation', () => {
    const wrapper = mount(Toggle, { slots: { default: 'Actif' } });
    expect(wrapper.find('input').attributes('tabindex')).toBeUndefined();
  });

  it('n’a aucune violation d’accessibilité', async () => {
    const wrapper = mount(Toggle, { slots: { default: 'Actif' }, attachTo: document.body });
    await expectAccessible(wrapper.element);
  });
});
