import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { expectAccessible } from '../../test/a11y';
import UserMenu from './UserMenu.vue';

const props = { name: 'Ada Lovelace', email: 'ada@example.org' };

function mountMenu(extra: Record<string, unknown> = {}) {
  return mount(UserMenu, { props: { ...props, ...extra }, attachTo: document.body });
}

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('UserMenu', () => {
  it('est replié au départ, et son bouton le dit', () => {
    const wrapper = mountMenu();
    const trigger = wrapper.get('button');
    expect(trigger.attributes('aria-expanded')).toBe('false');
    expect(wrapper.find('[role="group"]').exists()).toBe(false);
    expect(trigger.text()).toBe('Ada Lovelace');
  });

  it('se déplie au clic : identité, réglages et déconnexion', async () => {
    const wrapper = mountMenu();
    const trigger = wrapper.get('button');
    await trigger.trigger('click');
    expect(trigger.attributes('aria-expanded')).toBe('true');
    const panel = wrapper.get('[role="group"]');
    expect(trigger.attributes('aria-controls')).toBe(panel.attributes('id'));
    expect(panel.text()).toContain('ada@example.org');
    expect(panel.findAll('select')).toHaveLength(2);
    expect(panel.text()).toContain('Se déconnecter');
  });

  it('se referme avec Échap et rend le focus au bouton', async () => {
    const wrapper = mountMenu();
    const trigger = wrapper.get('button');
    await trigger.trigger('click');
    await wrapper.get('select').trigger('keydown', { key: 'Escape' });
    expect(wrapper.find('[role="group"]').exists()).toBe(false);
    expect(document.activeElement).toBe(trigger.element);
  });

  it('se referme au clic ailleurs sur la page, mais pas dans son panneau', async () => {
    const wrapper = mountMenu();
    await wrapper.get('button').trigger('click');
    await wrapper.get('[role="group"] p').trigger('pointerdown');
    expect(wrapper.find('[role="group"]').exists()).toBe(true);
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await wrapper.vm.$nextTick();
    expect(wrapper.find('[role="group"]').exists()).toBe(false);
  });

  it('émet logout, et refuse le second clic pendant la fermeture', async () => {
    const wrapper = mountMenu();
    await wrapper.get('button').trigger('click');
    const logout = wrapper.findAll('button').find((b) => b.text() === 'Se déconnecter');
    await logout?.trigger('click');
    expect(wrapper.emitted('logout')).toHaveLength(1);

    await wrapper.setProps({ loggingOut: true });
    await wrapper.findAll('button').find((b) => b.text() === 'Se déconnecter')?.trigger('click');
    expect(wrapper.emitted('logout')).toHaveLength(1);
  });

  it('n’a aucune violation d’accessibilité, replié ou déplié', async () => {
    const wrapper = mountMenu();
    await expectAccessible(wrapper.element);
    await wrapper.get('button').trigger('click');
    await expectAccessible(wrapper.element);
  });
});
