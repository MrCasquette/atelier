import { mount } from '@vue/test-utils';
import { expectAccessible } from '@repo/ui/test/a11y';
import { afterEach, describe, expect, it } from 'vitest';
import type { Registry } from '@/lib/blocks';
import type { SectionDraft } from '@/lib/sections';
import SectionsEditor from './SectionsEditor.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

const registry: Registry = {
  version: 1,
  sections: {
    hero: {
      name: 'hero',
      label: 'Bandeau',
      fields: [
        { name: 'titre', kind: 'text', label: 'Titre', required: true },
        { name: 'visible', kind: 'boolean', label: 'Visible', default: true },
      ],
    },
    faq: { name: 'faq', fields: [{ name: 'question', kind: 'text', label: 'Question' }] },
  },
  components: {},
};

const draft = (key: string, type: string, data: Record<string, unknown> = {}): SectionDraft => ({
  key,
  type,
  name: null,
  data,
});

function mountEditor(drafts: SectionDraft[], extra: { issues?: Record<string, string>; dirty?: boolean } = {}) {
  const wrapper = mount(SectionsEditor, {
    props: {
      registry,
      issues: extra.issues ?? {},
      saving: false,
      dirty: extra.dirty ?? false,
      modelValue: drafts,
      'onUpdate:modelValue': (value: SectionDraft[]) => wrapper.setProps({ modelValue: value }),
    },
    attachTo: document.body,
  });
  return wrapper;
}

const drafts = (wrapper: ReturnType<typeof mountEditor>) => wrapper.props('modelValue');
const button = (wrapper: ReturnType<typeof mountEditor>, text: string) =>
  wrapper.findAll('button').find((b) => b.text().startsWith(text));

describe('SectionsEditor', () => {
  it('dit qu’il n’y a pas de section, et propose d’en ajouter', () => {
    const wrapper = mountEditor([]);
    expect(wrapper.text()).toContain('Cette page n’a pas encore de section');
    expect(wrapper.find('select').exists()).toBe(true);
  });

  it('montre chaque section sous le titre de son bloc, avec le formulaire de ses champs', () => {
    const wrapper = mountEditor([draft('a', 'hero', { titre: 'Bonjour' }), draft('b', 'faq')]);
    const titles = wrapper.findAll('h3').map((h) => h.text());
    expect(titles).toEqual(['1. Bandeau', '2. faq']);
    expect(wrapper.get<HTMLInputElement>('input').element.value).toBe('Bonjour');
  });

  it('ajoute une section avec les valeurs par défaut de son bloc', async () => {
    const wrapper = mountEditor([]);
    expect(button(wrapper, 'Ajouter')?.attributes('disabled')).toBeDefined();
    await wrapper.get('select').setValue('hero');
    await button(wrapper, 'Ajouter')?.trigger('click');
    expect(drafts(wrapper)).toHaveLength(1);
    expect(drafts(wrapper)[0]).toMatchObject({ type: 'hero', name: null, data: { titre: '', visible: true } });
    expect(drafts(wrapper)[0]?.key).toBeTruthy();
  });

  it('édite la donnée d’une section sans toucher aux autres', async () => {
    const wrapper = mountEditor([draft('a', 'hero', { titre: '' }), draft('b', 'hero', { titre: 'B' })]);
    await wrapper.findAll('input[type="text"]')[0]?.setValue('Premier');
    expect(drafts(wrapper).map((d) => d.data.titre)).toEqual(['Premier', 'B']);
  });

  it('ordonne et retire les sections', async () => {
    const wrapper = mountEditor([draft('a', 'hero'), draft('b', 'faq'), draft('c', 'hero')]);
    await wrapper.findAll('button').filter((b) => b.text().startsWith('Descendre'))[0]?.trigger('click');
    expect(drafts(wrapper).map((d) => d.key)).toEqual(['b', 'a', 'c']);
    await wrapper.findAll('button').filter((b) => b.text().startsWith('Retirer'))[1]?.trigger('click');
    expect(drafts(wrapper).map((d) => d.key)).toEqual(['b', 'c']);
  });

  it('prévient, sans rien perdre, quand le bloc d’une section n’existe plus', () => {
    const wrapper = mountEditor([draft('a', 'ancien', { x: 1 })]);
    expect(wrapper.text()).toContain('« ancien » n’existe plus');
    expect(wrapper.findAll('input')).toHaveLength(0);
    expect(drafts(wrapper)[0]?.data).toEqual({ x: 1 });
  });

  it('montre les refus du serveur sous les champs concernés, par numéro de section', () => {
    const wrapper = mountEditor([draft('a', 'hero'), draft('b', 'hero')], {
      issues: { '/1/titre': 'Ce champ est obligatoire.' },
    });
    const inputs = wrapper.findAll('input[type="text"]');
    expect(inputs[0]?.attributes('aria-invalid')).toBeUndefined();
    expect(inputs[1]?.attributes('aria-invalid')).toBe('true');
    expect(wrapper.text()).toContain('Ce champ est obligatoire.');
  });

  it('signale les modifications non enregistrées, et seulement elles', () => {
    expect(mountEditor([], { dirty: false }).text()).not.toContain('Modifications non enregistrées');
    expect(mountEditor([], { dirty: true }).text()).toContain('Modifications non enregistrées');
  });

  it('demande l’enregistrement', async () => {
    const wrapper = mountEditor([draft('a', 'hero')]);
    await button(wrapper, 'Enregistrer les sections')?.trigger('click');
    expect(wrapper.emitted('save')).toHaveLength(1);
  });

  it('n’a aucune violation d’accessibilité', async () => {
    const wrapper = mountEditor([draft('a', 'hero', { titre: 'x' }), draft('b', 'faq')], { dirty: true });
    await expectAccessible(wrapper.element);
  });
});
