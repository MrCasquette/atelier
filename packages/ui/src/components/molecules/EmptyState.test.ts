import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import EmptyState from './EmptyState.vue';

describe('EmptyState', () => {
  it('dit pourquoi la liste est vide et offre le geste qui la remplit', () => {
    const wrapper = mount(EmptyState, {
      props: { title: 'Aucune clé', description: 'Créez-en une.' },
      slots: { default: '<button type="button">Nouvelle clé</button>' },
    });
    expect(wrapper.text()).toContain('Aucune clé');
    expect(wrapper.text()).toContain('Créez-en une.');
    expect(wrapper.get('button').text()).toBe('Nouvelle clé');
  });
});
