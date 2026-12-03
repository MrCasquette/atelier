import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { expectAccessible } from '../../test/a11y';
import StatCard from './StatCard.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('StatCard', () => {
  it('est un lien vers l’écran qui détaille le chiffre', () => {
    const wrapper = mount(StatCard, { props: { label: 'Pages', value: 12, href: '/pages' } });
    expect(wrapper.element.tagName).toBe('A');
    expect(wrapper.attributes('href')).toBe('/pages');
  });

  it('se lit chiffre d’abord : « 12 Pages »', () => {
    const wrapper = mount(StatCard, { props: { label: 'Pages', value: 12, href: '/pages' } });
    expect(wrapper.text().replace(/\s+/g, ' ')).toBe('12 Pages');
  });

  it('affiche zéro, qui est une valeur', () => {
    const wrapper = mount(StatCard, { props: { label: 'Médias', value: 0, href: '/mediatheque' } });
    expect(wrapper.text()).toContain('0');
  });

  it('laisse le parent écouter le clic', async () => {
    let clicks = 0;
    const wrapper = mount(StatCard, {
      props: { label: 'Pages', value: 1, href: '/pages', onClick: () => (clicks += 1) },
    });
    await wrapper.trigger('click');
    expect(clicks).toBe(1);
  });

  it('n’a aucune violation d’accessibilité', async () => {
    const wrapper = mount(StatCard, {
      props: { label: 'Pages', value: 12, href: '/pages' },
      attachTo: document.body,
    });
    await expectAccessible(wrapper.element);
  });
});
