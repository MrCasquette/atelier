import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { expectAccessible } from '../../test/a11y';
import Badge from './Badge.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Badge', () => {
  it('dit le statut avec un mot', () => {
    const wrapper = mount(Badge, { props: { variant: 'success' }, slots: { default: 'Publiée' } });
    expect(wrapper.text()).toBe('Publiée');
  });

  it('cache la pastille aux technologies d’assistance', () => {
    const wrapper = mount(Badge, { slots: { default: 'Brouillon' } });
    expect(wrapper.find('span[aria-hidden="true"]').exists()).toBe(true);
  });

  it('n’a aucune violation d’accessibilité', async () => {
    const wrapper = mount(Badge, { props: { variant: 'error' }, slots: { default: 'Bloc invalide' }, attachTo: document.body });
    await expectAccessible(wrapper.element);
  });
});
