import { flushPromises, mount } from '@vue/test-utils';
import { expectAccessible } from '@repo/ui/test/a11y';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReferenceEntity } from '@/composables/useReferences';
import RefField from './RefField.vue';

// Le champ ne parle au serveur que par le composable : on simule ses réponses, pas le client HTTP.
const findOne = vi.fn();
const search = vi.fn();

vi.mock('@/composables/useReferences', () => ({
  useReferences: () => ({
    listTargets: vi.fn().mockResolvedValue({ ok: true, value: [{ name: 'page', label: 'Page', route: '/:slug' }] }),
    search,
    findOne,
  }),
}));

const contact: ReferenceEntity = { id: '00000000-0000-4000-8000-000000000001', slug: 'contact', name: 'Contact' };
const tarifs: ReferenceEntity = { id: '00000000-0000-4000-8000-000000000002', slug: 'tarifs', name: 'Tarifs' };

beforeEach(() => {
  findOne.mockReset();
  search.mockReset().mockResolvedValue({ ok: true, value: [contact, tarifs] });
  HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
  };
});
afterEach(() => {
  document.body.innerHTML = '';
});

function mountRef(modelValue: unknown, props: { required?: boolean; error?: string } = {}) {
  const wrapper = mount(RefField, {
    props: {
      label: 'Bouton vers',
      target: 'page',
      ...props,
      modelValue,
      'onUpdate:modelValue': (value: unknown) => wrapper.setProps({ modelValue: value }),
    },
    attachTo: document.body,
  });
  return wrapper;
}

const button = (wrapper: ReturnType<typeof mountRef>, text: string) =>
  wrapper.findAll('button').find((b) => b.text() === text);

describe('RefField', () => {
  it('sans valeur, propose de choisir, sans rien demander', () => {
    const wrapper = mountRef(null);
    expect(wrapper.text()).toContain('Aucun lien.');
    expect(findOne).not.toHaveBeenCalled();
  });

  it('montre la page que l’identifiant désigne, avec le libellé de la cible', async () => {
    findOne.mockResolvedValue({ ok: true, value: contact });
    const wrapper = mountRef(contact.id);
    await flushPromises();
    expect(findOne).toHaveBeenCalledWith('page', contact.id);
    expect(wrapper.text()).toContain('Contact');
    expect(wrapper.text()).toContain('Page · contact');
  });

  it('dit qu’un lien ne mène plus nulle part, et le retire sur demande', async () => {
    findOne.mockResolvedValue({ ok: true, value: null });
    const wrapper = mountRef(contact.id);
    await flushPromises();
    expect(wrapper.text()).toContain('ne mène plus nulle part');
    await button(wrapper, 'Retirer')?.trigger('click');
    expect(wrapper.props('modelValue')).toBeNull();
  });

  it('cherche dans la cible du champ, et rend l’entité choisie', async () => {
    const wrapper = mountRef(null);
    await button(wrapper, 'Choisir')?.trigger('click');
    await flushPromises();
    expect(search).toHaveBeenCalledWith('page', '');
    await wrapper.findAll('input[type="radio"]')[1]?.setValue(true);
    await wrapper.findAll('button').filter((b) => b.text() === 'Choisir').at(-1)?.trigger('click');
    expect(wrapper.props('modelValue')).toBe(tarifs.id);
    expect(wrapper.text()).toContain('Tarifs');
  });

  it('est un groupe nommé, décrit par son refus, sans violation', async () => {
    findOne.mockResolvedValue({ ok: true, value: contact });
    const wrapper = mountRef(contact.id, { required: true, error: 'Ce champ est obligatoire.' });
    await flushPromises();
    expect(wrapper.get('[role="group"]').attributes('aria-describedby')).toBeDefined();
    await expectAccessible(wrapper.element);
  });

  it('la fenêtre de choix n’a aucune violation', async () => {
    const wrapper = mountRef(null);
    await button(wrapper, 'Choisir')?.trigger('click');
    await flushPromises();
    const dialog = document.querySelector('dialog');
    expect(dialog?.textContent).toContain('Tarifs');
    if (dialog) await expectAccessible(dialog);
  });
});
