import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { expectAccessible } from '../../test/a11y';
import Table from './Table.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

const slot =
  '<thead><tr><th scope="col">Nom</th><th scope="col">Portées</th></tr></thead><tbody><tr><td>ci</td><td>read:content</td></tr></tbody>';

describe('Table', () => {
  it('nomme le tableau par une légende que seuls les lecteurs d’écran voient', () => {
    const wrapper = mount(Table, { props: { caption: 'Clés d’API' }, slots: { default: slot } });
    const caption = wrapper.get('caption');
    expect(caption.text()).toBe('Clés d’API');
    expect(caption.classes()).toContain('sr-only');
  });

  it('rend le contenu de l’emplacement', () => {
    const wrapper = mount(Table, { props: { caption: 'Clés' }, slots: { default: slot } });
    expect(wrapper.findAll('th')).toHaveLength(2);
    expect(wrapper.get('td').text()).toBe('ci');
  });

  it('n’a aucune violation d’accessibilité', async () => {
    const wrapper = mount(Table, { props: { caption: 'Clés' }, slots: { default: slot }, attachTo: document.body });
    await expectAccessible(wrapper.element);
  });
});
