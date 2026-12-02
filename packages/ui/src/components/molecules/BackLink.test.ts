import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { expectAccessible } from '../../test/a11y';
import BackLink from './BackLink.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('BackLink', () => {
  it('est un lien vers l’adresse donnée, nommé par son texte', () => {
    const wrapper = mount(BackLink, { props: { href: '/pages' }, slots: { default: 'Retour aux pages' } });
    expect(wrapper.element.tagName).toBe('A');
    expect(wrapper.attributes('href')).toBe('/pages');
    expect(wrapper.text()).toBe('Retour aux pages');
  });

  it('laisse le parent écouter le clic', async () => {
    let clicks = 0;
    const wrapper = mount(BackLink, { props: { href: '/', onClick: () => (clicks += 1) }, slots: { default: 'Retour' } });
    await wrapper.trigger('click');
    expect(clicks).toBe(1);
  });

  it('n’a aucune violation d’accessibilité', async () => {
    const wrapper = mount(BackLink, { props: { href: '/' }, slots: { default: 'Retour' }, attachTo: document.body });
    await expectAccessible(wrapper.element);
  });
});
