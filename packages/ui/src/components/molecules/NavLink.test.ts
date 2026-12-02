import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { expectAccessible } from '../../test/a11y';
import NavLink from './NavLink.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('NavLink', () => {
  it('est un lien vers l’adresse donnée', () => {
    const wrapper = mount(NavLink, { props: { href: '/pages' }, slots: { default: 'Pages' } });
    expect(wrapper.element.tagName).toBe('A');
    expect(wrapper.attributes('href')).toBe('/pages');
    expect(wrapper.text()).toBe('Pages');
  });

  it('s’annonce comme la page courante seulement quand il est actif', () => {
    const active = mount(NavLink, { props: { href: '/', active: true }, slots: { default: 'Accueil' } });
    const other = mount(NavLink, { props: { href: '/pages' }, slots: { default: 'Pages' } });
    expect(active.attributes('aria-current')).toBe('page');
    expect(other.attributes('aria-current')).toBeUndefined();
  });

  it('laisse le parent écouter le clic', async () => {
    let clicks = 0;
    const wrapper = mount(NavLink, { props: { href: '/', onClick: () => (clicks += 1) }, slots: { default: 'Accueil' } });
    await wrapper.trigger('click');
    expect(clicks).toBe(1);
  });

  it('n’a aucune violation d’accessibilité', async () => {
    const wrapper = mount(NavLink, { props: { href: '/', active: true }, slots: { default: 'Accueil' }, attachTo: document.body });
    await expectAccessible(wrapper.element);
  });
});
