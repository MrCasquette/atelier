import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { expectAccessible } from '../../test/a11y';
import Textarea from './Textarea.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Textarea', () => {
  it('met à jour son modèle et prend le nombre de lignes demandé', async () => {
    const wrapper = mount(Textarea, {
      props: { rows: 5, modelValue: '', 'onUpdate:modelValue': (v: string | undefined) => wrapper.setProps({ modelValue: v }) },
    });
    await wrapper.find('textarea').setValue('Une description');
    expect(wrapper.props('modelValue')).toBe('Une description');
    expect(wrapper.find('textarea').attributes('rows')).toBe('5');
  });

  it('marque le champ invalide', () => {
    const wrapper = mount(Textarea, { props: { invalid: true } });
    expect(wrapper.find('textarea').attributes('aria-invalid')).toBe('true');
  });

  it('n’a aucune violation d’accessibilité quand il est nommé', async () => {
    const wrapper = mount(Textarea, { attrs: { 'aria-label': 'Description' }, attachTo: document.body });
    await expectAccessible(wrapper.element);
  });
});
