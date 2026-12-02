import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectAccessible } from '../../test/a11y';
import Button from './Button.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Button', () => {
  it('est un bouton de type button par défaut, donc ne soumet pas un formulaire', () => {
    const wrapper = mount(Button, { slots: { default: 'Enregistrer' } });
    expect(wrapper.element.tagName).toBe('BUTTON');
    expect(wrapper.attributes('type')).toBe('button');
  });

  it('accepte le type submit', () => {
    const wrapper = mount(Button, { props: { type: 'submit' }, slots: { default: 'Créer' } });
    expect(wrapper.attributes('type')).toBe('submit');
  });

  it('transmet le clic', async () => {
    const onClick = vi.fn();
    const wrapper = mount(Button, { attrs: { onClick }, slots: { default: 'Ajouter' } });
    await wrapper.trigger('click');
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('en chargement : annonce l’occupation, garde le focus et ne déclenche plus rien', async () => {
    const onClick = vi.fn();
    const wrapper = mount(Button, {
      props: { loading: true },
      attrs: { onClick },
      slots: { default: 'Enregistrer' },
    });
    expect(wrapper.attributes('aria-busy')).toBe('true');
    expect(wrapper.attributes('disabled')).toBeUndefined();
    await wrapper.trigger('click');
    expect(onClick).not.toHaveBeenCalled();
  });

  it('désactivé : l’attribut natif empêche le clic', () => {
    const wrapper = mount(Button, { props: { disabled: true }, slots: { default: 'Supprimer' } });
    expect(wrapper.attributes('disabled')).toBeDefined();
  });

  it('n’a aucune violation d’accessibilité', async () => {
    const wrapper = mount(Button, { slots: { default: 'Enregistrer' }, attachTo: document.body });
    await expectAccessible(wrapper.element);
  });
});
