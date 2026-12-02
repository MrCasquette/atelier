import { flushPromises, mount } from '@vue/test-utils';
import { expectAccessible } from '@repo/ui/test/a11y';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MediaItem } from '@/composables/useMedia';
import MediaPickerDialog from './MediaPickerDialog.vue';

const image = (n: number, over: Partial<MediaItem> = {}): MediaItem => ({
  id: `00000000-0000-4000-8000-00000000000${n}`,
  filenameDisk: `${n}.png`,
  filenameOriginal: `image-${n}.png`,
  title: `Image ${n}`,
  description: null,
  alt: null,
  mimeType: 'image/png',
  size: 2048,
  width: 10,
  height: 10,
  folder: null,
  dateCreated: new Date('2026-12-02T10:00:00.000Z'),
  ...over,
});

const loadItems = vi.fn();
const upload = vi.fn();

vi.mock('@/composables/useMedia', async () => {
  const { ref } = await import('vue');
  return {
    useMedia: () => ({
      items: ref([image(1), image(2)]),
      meta: ref(null),
      loading: ref(false),
      loadError: ref(undefined),
      uploading: ref(false),
      loadItems,
      upload,
      findOne: vi.fn(),
    }),
  };
});

beforeEach(() => {
  loadItems.mockReset();
  upload.mockReset();
  // happy-dom ne fournit pas les méthodes de `<dialog>` modal.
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

const mountPicker = (current: string | null = null) =>
  mount(MediaPickerDialog, { props: { open: true, current }, attachTo: document.body });

const button = (wrapper: ReturnType<typeof mountPicker>, text: string) =>
  wrapper.findAll('button').find((b) => b.text() === text);

describe('MediaPickerDialog', () => {
  it('cherche dans toutes les images, sans tenir compte des dossiers', () => {
    mountPicker();
    expect(loadItems).toHaveBeenCalledWith(expect.objectContaining({ type: 'images', everywhere: true }));
  });

  it('ne rend rien avant « Choisir », puis rend l’image cochée', async () => {
    const wrapper = mountPicker();
    expect(button(wrapper, 'Choisir')?.attributes('disabled')).toBeDefined();
    await wrapper.findAll('input[type="radio"]')[1]?.setValue(true);
    expect(wrapper.emitted('choose')).toBeUndefined();
    await button(wrapper, 'Choisir')?.trigger('click');
    expect(wrapper.emitted('choose')?.[0]?.[0]).toMatchObject({ title: 'Image 2' });
  });

  it('coche d’emblée l’image déjà choisie', () => {
    const wrapper = mountPicker(image(1).id);
    const radios = wrapper.findAll<HTMLInputElement>('input[type="radio"]');
    expect(radios[0]?.element.checked).toBe(true);
  });

  it('refuse sans l’envoyer un fichier annoncé comme autre chose qu’une image', async () => {
    const wrapper = mountPicker();
    const input = wrapper.get<HTMLInputElement>('input[type="file"]');
    Object.defineProperty(input.element, 'files', {
      value: [new File(['%PDF-'], 'cgv.pdf', { type: 'application/pdf' })],
      configurable: true,
    });
    await input.trigger('change');
    await flushPromises();
    expect(upload).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain('« cgv.pdf » n’est pas une image.');
  });

  it('choisit d’emblée l’image qu’on vient d’envoyer', async () => {
    upload.mockResolvedValue({ ok: true, items: [image(3)] });
    const wrapper = mountPicker();
    const input = wrapper.get<HTMLInputElement>('input[type="file"]');
    Object.defineProperty(input.element, 'files', {
      value: [new File(['x'], 'nouvelle.png', { type: 'image/png' })],
      configurable: true,
    });
    await input.trigger('change');
    await flushPromises();
    expect(wrapper.emitted('choose')?.[0]?.[0]).toMatchObject({ title: 'Image 3' });
  });

  it('n’a aucune violation d’accessibilité', async () => {
    const wrapper = mountPicker();
    await expectAccessible(document.body);
    wrapper.unmount();
  });
});
