import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { expectAccessible } from '../../test/a11y';
import { STORAGE_KEYS, bindAppearance, type AppearanceBinding } from '../../composables/useAppearance';
import AppearanceSettings from './AppearanceSettings.vue';

describe('AppearanceSettings', () => {
  let binding: AppearanceBinding | undefined;

  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
    binding = bindAppearance(document.documentElement);
  });

  afterEach(() => {
    binding?.stop();
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  it('offre l’apparence et l’accent, chacun nommé', () => {
    const wrapper = mount(AppearanceSettings);
    const labels = wrapper.findAll('label').map((l) => l.text());
    expect(labels).toEqual(['Apparence', 'Accent']);
    expect(wrapper.findAll('select')).toHaveLength(2);
  });

  it('applique et mémorise le choix d’apparence', async () => {
    const wrapper = mount(AppearanceSettings);
    await wrapper.findAll('select')[0]?.setValue('dark');
    expect(document.documentElement.getAttribute('data-appearance')).toBe('dark');
    expect(window.localStorage.getItem(STORAGE_KEYS.appearance)).toBe('dark');
  });

  it('applique et mémorise le choix d’accent', async () => {
    const wrapper = mount(AppearanceSettings);
    await wrapper.findAll('select')[1]?.setValue('sauge');
    expect(document.documentElement.getAttribute('data-accent')).toBe('sauge');
    expect(window.localStorage.getItem(STORAGE_KEYS.accent)).toBe('sauge');
  });

  it('n’a aucune violation d’accessibilité', async () => {
    const wrapper = mount(AppearanceSettings, { attachTo: document.body });
    await expectAccessible(wrapper.element);
  });
});
