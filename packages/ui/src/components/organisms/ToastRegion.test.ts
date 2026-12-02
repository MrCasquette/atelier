import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { useToasts } from '../../composables/useToasts';
import { expectAccessible } from '../../test/a11y';
import ToastRegion from './ToastRegion.vue';

afterEach(() => {
  const { toasts, dismiss } = useToasts();
  for (const toast of [...toasts.value]) dismiss(toast.id);
  document.body.innerHTML = '';
});

describe('ToastRegion', () => {
  it('existe en permanence, comme zone d’annonce, même vide', () => {
    const wrapper = mount(ToastRegion);
    expect(wrapper.get('[aria-live="polite"]').text()).toBe('');
  });

  it('affiche les notifications, la réussite dite « Succès » et l’erreur dite « Erreur »', async () => {
    const wrapper = mount(ToastRegion);
    const { success, error } = useToasts();
    success('Clé créée');
    error('Échec de la révocation');
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).toContain('Succès : Clé créée');
    expect(wrapper.text()).toContain('Erreur : Échec de la révocation');
  });

  it('ferme une notification au bouton', async () => {
    const wrapper = mount(ToastRegion);
    useToasts().error('Échec');
    await wrapper.vm.$nextTick();
    await wrapper.get('button[aria-label="Fermer la notification"]').trigger('click');
    expect(wrapper.text()).toBe('');
  });

  it('n’a aucune violation d’accessibilité', async () => {
    const wrapper = mount(ToastRegion, { attachTo: document.body });
    useToasts().success('Clé créée');
    await wrapper.vm.$nextTick();
    await expectAccessible(wrapper.element);
  });
});
