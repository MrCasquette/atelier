import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { expectAccessible } from '../../test/a11y';
import AuthLayout from './AuthLayout.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('AuthLayout', () => {
  it('pose un repère principal et un seul titre de niveau 1', () => {
    const wrapper = mount(AuthLayout, { props: { name: 'Prisme', title: 'Connexion' }, slots: { default: '<p>contenu</p>' } });
    expect(wrapper.find('main').exists()).toBe(true);
    expect(wrapper.findAll('h1')).toHaveLength(1);
    expect(wrapper.find('h1').text()).toBe('Connexion');
  });

  it('affiche le nom du produit, la description et le contenu', () => {
    const wrapper = mount(AuthLayout, {
      props: { name: 'Prisme', title: 'Connexion', description: 'Accédez à votre site.' },
      slots: { default: '<p>formulaire</p>' },
    });
    expect(wrapper.text()).toContain('Prisme');
    expect(wrapper.text()).toContain('Accédez à votre site.');
    expect(wrapper.text()).toContain('formulaire');
  });

  it('n’a aucune violation d’accessibilité', async () => {
    const wrapper = mount(AuthLayout, {
      props: { name: 'Prisme', title: 'Connexion' },
      slots: { default: '<p>formulaire</p>' },
      attachTo: document.body,
    });
    await expectAccessible(wrapper.element);
  });
});
