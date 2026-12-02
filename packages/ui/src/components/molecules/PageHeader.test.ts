import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import PageHeader from './PageHeader.vue';

describe('PageHeader', () => {
  it('porte l’unique titre de niveau 1 et sa description', () => {
    const wrapper = mount(PageHeader, { props: { title: 'Clés d’API', description: 'Pour les intégrations.' } });
    expect(wrapper.findAll('h1')).toHaveLength(1);
    expect(wrapper.get('h1').text()).toBe('Clés d’API');
    expect(wrapper.text()).toContain('Pour les intégrations.');
  });

  it('n’affiche la zone d’actions que s’il y en a', () => {
    const without = mount(PageHeader, { props: { title: 'Clés' } });
    expect(without.find('button').exists()).toBe(false);
    const withActions = mount(PageHeader, {
      props: { title: 'Clés' },
      slots: { actions: '<button type="button">Nouvelle clé</button>' },
    });
    expect(withActions.get('button').text()).toBe('Nouvelle clé');
  });
});
