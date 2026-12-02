import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { expectAccessible } from '../../test/a11y';
import Modal from './Modal.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

function mountModal(props: Record<string, unknown> = {}) {
  return mount(Modal, {
    props: { open: true, title: 'Nouvelle clé', ...props },
    slots: { default: '<p>contenu</p>', footer: '<button type="button">Valider</button>' },
    attachTo: document.body,
  });
}

describe('Modal', () => {
  it('s’ouvre en modale, nommée par son titre', () => {
    const wrapper = mountModal();
    const dialog = wrapper.get('dialog');
    expect(dialog.element.open).toBe(true);
    const titleId = dialog.attributes('aria-labelledby');
    expect(titleId).toBeTruthy();
    expect(wrapper.get(`#${titleId}`).text()).toBe('Nouvelle clé');
    expect(wrapper.text()).toContain('contenu');
  });

  it('relie la description quand il y en a une', () => {
    const wrapper = mountModal({ description: 'Une phrase.' });
    const id = wrapper.get('dialog').attributes('aria-describedby');
    expect(wrapper.get(`#${id}`).text()).toBe('Une phrase.');
  });

  it('reste fermée, et vide, tant que `open` est faux', () => {
    const wrapper = mountModal({ open: false });
    expect(wrapper.get('dialog').element.open).toBe(false);
    expect(wrapper.text()).toBe('');
  });

  it('suit `open` dans les deux sens', async () => {
    const wrapper = mountModal({ open: false });
    await wrapper.setProps({ open: true });
    expect(wrapper.get('dialog').element.open).toBe(true);
    await wrapper.setProps({ open: false });
    expect(wrapper.get('dialog').element.open).toBe(false);
  });

  it('demande la fermeture à Échap sans se fermer elle-même', async () => {
    const wrapper = mountModal();
    await wrapper.get('dialog').trigger('cancel');
    expect(wrapper.emitted('close')).toHaveLength(1);
    expect(wrapper.get('dialog').element.open).toBe(true);
  });

  it('demande la fermeture au clic sur le fond, pas dans le contenu', async () => {
    const wrapper = mountModal();
    await wrapper.get('p').trigger('click');
    expect(wrapper.emitted('close')).toBeUndefined();
    await wrapper.get('dialog').trigger('click');
    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  it('ne se quitte ni par Échap ni par le fond quand elle n’est pas `dismissible`', async () => {
    const wrapper = mountModal({ dismissible: false });
    await wrapper.get('dialog').trigger('cancel');
    await wrapper.get('dialog').trigger('click');
    expect(wrapper.emitted('close')).toBeUndefined();
  });

  it('n’a aucune violation d’accessibilité', async () => {
    const wrapper = mountModal({ description: 'Une phrase.' });
    await expectAccessible(wrapper.element);
  });
});
