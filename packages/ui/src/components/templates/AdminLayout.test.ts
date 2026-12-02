import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { expectAccessible } from '../../test/a11y';
import AdminLayout from './AdminLayout.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

function mountLayout() {
  return mount(AdminLayout, {
    props: { name: 'Prisme' },
    slots: {
      nav: '<a href="/">Accueil</a>',
      user: '<span>Ada</span>',
      default: '<h1>Bienvenue</h1>',
    },
    attachTo: document.body,
  });
}

describe('AdminLayout', () => {
  it('pose les repères : navigation nommée, en-tête, contenu principal', () => {
    const wrapper = mountLayout();
    expect(wrapper.get('nav').attributes('aria-label')).toBe('Navigation principale');
    expect(wrapper.find('header').exists()).toBe(true);
    expect(wrapper.get('main').attributes('id')).toBe('contenu');
    expect(wrapper.get('main').text()).toContain('Bienvenue');
  });

  it('montre le nom du produit, la navigation et la personne connectée', () => {
    const wrapper = mountLayout();
    expect(wrapper.get('aside').text()).toContain('Prisme');
    expect(wrapper.get('nav').text()).toContain('Accueil');
    expect(wrapper.get('header').text()).toContain('Ada');
  });

  it('offre un lien d’évitement vers le contenu', () => {
    const wrapper = mountLayout();
    expect(wrapper.get('a[href="#contenu"]').text()).toBe('Aller au contenu');
  });

  it('ouvre la navigation au bouton, et la referme à Échap', async () => {
    const wrapper = mountLayout();
    const toggle = wrapper.get('header button');
    expect(toggle.attributes('aria-expanded')).toBe('false');
    expect(wrapper.get('aside').classes()).toContain('max-md:invisible');

    await toggle.trigger('click');
    expect(toggle.attributes('aria-expanded')).toBe('true');
    expect(wrapper.get('aside').classes()).not.toContain('max-md:invisible');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await wrapper.vm.$nextTick();
    expect(toggle.attributes('aria-expanded')).toBe('false');
  });

  it('referme la navigation quand on choisit un lien', async () => {
    const wrapper = mountLayout();
    const toggle = wrapper.get('header button');
    await toggle.trigger('click');
    await wrapper.get('nav a').trigger('click');
    expect(toggle.attributes('aria-expanded')).toBe('false');
  });

  it('n’a aucune violation d’accessibilité', async () => {
    const wrapper = mountLayout();
    await expectAccessible(wrapper.element);
  });
});
