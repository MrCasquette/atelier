import { flushPromises, mount } from '@vue/test-utils';
import { expectAccessible } from '@repo/ui/test/a11y';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MediaItem } from '@/composables/useMedia';
import ImageField from './ImageField.vue';

// Le champ ne parle au serveur que par `findOne` (et le sélecteur, par `loadItems`) : on simule ces
// réponses-là, pas le client HTTP.
const findOne = vi.fn();

vi.mock('@/composables/useMedia', async () => {
  const { ref } = await import('vue');
  return {
    useMedia: () => ({
      items: ref([]),
      meta: ref(null),
      loading: ref(false),
      loadError: ref(undefined),
      uploading: ref(false),
      loadItems: vi.fn(),
      upload: vi.fn(),
      findOne,
    }),
  };
});

const photo: MediaItem = {
  id: '00000000-0000-4000-8000-000000000001',
  filenameDisk: 'x.png',
  filenameOriginal: 'sonde.png',
  title: 'Sonde',
  description: null,
  alt: 'Une sonde',
  mimeType: 'image/png',
  size: 2048,
  width: 10,
  height: 10,
  folder: null,
  dateCreated: new Date('2026-12-02T10:00:00.000Z'),
};

beforeEach(() => findOne.mockReset());
afterEach(() => {
  document.body.innerHTML = '';
});

function mountImage(modelValue: unknown, props: { required?: boolean; error?: string } = {}) {
  const wrapper = mount(ImageField, {
    props: {
      label: 'Photo',
      hint: 'Paysage de préférence.',
      ...props,
      modelValue,
      'onUpdate:modelValue': (value: unknown) => wrapper.setProps({ modelValue: value }),
    },
    attachTo: document.body,
  });
  return wrapper;
}

const button = (wrapper: ReturnType<typeof mountImage>, text: string) =>
  wrapper.findAll('button').find((b) => b.text() === text);

describe('ImageField', () => {
  it('sans valeur, propose de choisir, sans rien demander au serveur', () => {
    const wrapper = mountImage(null);
    expect(wrapper.text()).toContain('Aucune image.');
    expect(button(wrapper, 'Choisir une image')).toBeDefined();
    expect(button(wrapper, 'Retirer')).toBeUndefined();
    expect(findOne).not.toHaveBeenCalled();
  });

  it('montre l’image que l’identifiant désigne, avec son texte alternatif', async () => {
    findOne.mockResolvedValue({ ok: true, value: photo });
    const wrapper = mountImage(photo.id);
    await flushPromises();
    expect(findOne).toHaveBeenCalledWith(photo.id);
    expect(wrapper.get('img').attributes('alt')).toBe('Une sonde');
    expect(wrapper.text()).toContain('Sonde');
    expect(button(wrapper, 'Changer')).toBeDefined();
  });

  it('dit qu’une image supprimée n’existe plus, et la retire sur demande', async () => {
    findOne.mockResolvedValue({ ok: true, value: null });
    const wrapper = mountImage(photo.id);
    await flushPromises();
    expect(wrapper.text()).toContain('n’existe plus');
    await button(wrapper, 'Retirer')?.trigger('click');
    expect(wrapper.props('modelValue')).toBeNull();
    expect(wrapper.text()).toContain('Aucune image.');
  });

  it('montre l’échec de chargement sans perdre la valeur', async () => {
    findOne.mockResolvedValue({ ok: false, message: 'Le fichier n’a pas pu être chargé.' });
    const wrapper = mountImage(photo.id);
    await flushPromises();
    expect(wrapper.text()).toContain('n’a pas pu être chargé');
    expect(wrapper.props('modelValue')).toBe(photo.id);
  });

  it('est un groupe nommé par son libellé, décrit par son aide et son refus, sans violation', async () => {
    findOne.mockResolvedValue({ ok: true, value: photo });
    const wrapper = mountImage(photo.id, { required: true, error: 'Ce champ est obligatoire.' });
    await flushPromises();
    const group = wrapper.get('[role="group"]');
    const labelledBy = group.attributes('aria-labelledby') ?? '';
    expect(document.getElementById(labelledBy)?.textContent).toContain('Photo');
    expect(group.attributes('aria-describedby')?.split(' ')).toHaveLength(2);
    expect(wrapper.text()).toContain('Ce champ est obligatoire.');
    await expectAccessible(wrapper.element);
  });
});
