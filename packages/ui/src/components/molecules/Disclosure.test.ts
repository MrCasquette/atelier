import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { expectAccessible } from '../../test/a11y';
import Disclosure from './Disclosure.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

function mountDisclosure() {
  return mount(Disclosure, {
    props: { title: 'Hero', description: 'hero · 3 champs' },
    slots: { default: '<p>détail</p>', aside: '<span>3</span>' },
    attachTo: document.body,
  });
}

describe('Disclosure', () => {
  it('est un `<details>` natif, replié au départ, dont le résumé porte le titre', () => {
    const wrapper = mountDisclosure();
    expect(wrapper.element.tagName).toBe('DETAILS');
    expect(wrapper.attributes('open')).toBeUndefined();
    const summary = wrapper.get('summary');
    expect(summary.text()).toContain('Hero');
    expect(summary.text()).toContain('hero · 3 champs');
    expect(summary.text()).toContain('3');
  });

  it('montre son détail dans le corps, hors du résumé', () => {
    const wrapper = mountDisclosure();
    expect(wrapper.get('summary').text()).not.toContain('détail');
    expect(wrapper.text()).toContain('détail');
  });

  it('n’a aucune violation d’accessibilité', async () => {
    const wrapper = mountDisclosure();
    await expectAccessible(wrapper.element);
  });
});
