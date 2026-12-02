import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { expectAccessible } from '../../test/a11y';
import ConfirmDialog from './ConfirmDialog.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

const props = {
  open: true,
  title: 'Révoquer la clé',
  message: 'Toute intégration cessera de fonctionner.',
  confirmLabel: 'Révoquer',
};

function buttons(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('button');
}

describe('ConfirmDialog', () => {
  it('dit ce qu’on s’apprête à faire et propose d’annuler ou de confirmer', () => {
    const wrapper = mount(ConfirmDialog, { props, attachTo: document.body });
    expect(wrapper.text()).toContain('Révoquer la clé');
    expect(wrapper.text()).toContain('Toute intégration cessera de fonctionner.');
    expect(buttons(wrapper).map((b) => b.text())).toEqual(['Annuler', 'Révoquer']);
  });

  it('place le focus de départ sur « Annuler »', () => {
    const wrapper = mount(ConfirmDialog, { props, attachTo: document.body });
    expect(buttons(wrapper)[0]?.attributes('autofocus')).toBeDefined();
    expect(buttons(wrapper)[1]?.attributes('autofocus')).toBeUndefined();
  });

  it('émet confirm et cancel', async () => {
    const wrapper = mount(ConfirmDialog, { props, attachTo: document.body });
    await buttons(wrapper)[1]?.trigger('click');
    await buttons(wrapper)[0]?.trigger('click');
    expect(wrapper.emitted('confirm')).toHaveLength(1);
    expect(wrapper.emitted('cancel')).toHaveLength(1);
  });

  it('traite Échap comme une annulation', async () => {
    const wrapper = mount(ConfirmDialog, { props, attachTo: document.body });
    await wrapper.get('dialog').trigger('cancel');
    expect(wrapper.emitted('cancel')).toHaveLength(1);
  });

  it('ne confirme pas une seconde fois pendant l’acte', async () => {
    const wrapper = mount(ConfirmDialog, { props: { ...props, loading: true }, attachTo: document.body });
    await buttons(wrapper)[1]?.trigger('click');
    expect(wrapper.emitted('confirm')).toBeUndefined();
  });

  it('n’a aucune violation d’accessibilité', async () => {
    const wrapper = mount(ConfirmDialog, { props, attachTo: document.body });
    await expectAccessible(wrapper.element);
  });
});
