import { mount } from '@vue/test-utils';
import { expectAccessible } from '@repo/ui/test/a11y';
import { afterEach, describe, expect, it } from 'vitest';
import type { MediaItem } from '@/composables/useMedia';
import { buildFolderTree } from '@/lib/media';
import FolderTree from './FolderTree.vue';
import MediaGrid from './MediaGrid.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

const item = (over: Partial<MediaItem>): MediaItem => ({
  id: '00000000-0000-4000-8000-000000000001',
  filenameDisk: 'x.png',
  filenameOriginal: 'sonde.png',
  title: 'Sonde',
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

describe('MediaGrid', () => {
  const items = [item({}), item({ id: '00000000-0000-4000-8000-000000000002', title: null, filenameOriginal: 'cgv.pdf', mimeType: 'application/pdf', width: null, height: null })];

  it('ouvre un fichier et en demande la sélection', async () => {
    const wrapper = mount(MediaGrid, { props: { items, selected: new Set<string>() }, attachTo: document.body });
    await wrapper.findAll('button')[1]?.trigger('click');
    expect(wrapper.emitted('open')?.[0]?.[0]).toMatchObject({ filenameOriginal: 'cgv.pdf' });
    await wrapper.findAll('input[type="checkbox"]')[0]?.setValue(true);
    expect(wrapper.emitted('toggle')?.[0]).toEqual([items[0]?.id, true]);
  });

  it('nomme chaque case par le fichier, et n’a aucune violation d’accessibilité', async () => {
    const wrapper = mount(MediaGrid, { props: { items, selected: new Set([items[0]?.id ?? '']) }, attachTo: document.body });
    expect(wrapper.text()).toContain('Sélectionner « cgv.pdf »');
    await expectAccessible(wrapper.element);
  });
});

describe('FolderTree', () => {
  const tree = buildFolderTree([
    { id: 'a', parent: null, name: 'Articles' },
    { id: 'a1', parent: 'a', name: 'Automne' },
  ]);

  it('marque le dossier ouvert et rend les sous-dossiers', async () => {
    const wrapper = mount(FolderTree, { props: { nodes: tree, current: 'a1', rootLabel: 'Racine' }, attachTo: document.body });
    expect(wrapper.get('[aria-current="true"]').text()).toBe('Automne');
    await wrapper.findAll('button').find((b) => b.text() === 'Racine')?.trigger('click');
    expect(wrapper.emitted('select')?.[0]).toEqual([null]);
    await expectAccessible(wrapper.element);
  });
});
