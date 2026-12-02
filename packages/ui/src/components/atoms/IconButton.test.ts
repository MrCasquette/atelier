import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { expectAccessible } from '../../test/a11y';
import IconButton from './IconButton.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('IconButton', () => {
  it('porte son nom accessible dans aria-label, faute de texte visible', () => {
    const wrapper = mount(IconButton, { props: { label: 'Supprimer la section' }, slots: { default: '<svg />' } });
    expect(wrapper.attributes('aria-label')).toBe('Supprimer la section');
    expect(wrapper.attributes('type')).toBe('button');
  });

  it('n’a aucune violation d’accessibilité', async () => {
    const wrapper = mount(IconButton, {
      props: { label: 'Monter' },
      slots: { default: '<svg aria-hidden="true" />' },
      attachTo: document.body,
    });
    await expectAccessible(wrapper.element);
  });
});
