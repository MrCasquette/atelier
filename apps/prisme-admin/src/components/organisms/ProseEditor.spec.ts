import { mount } from '@vue/test-utils';
import { expectAccessible } from '@repo/ui/test/a11y';
import { afterEach, describe, expect, it } from 'vitest';
import ProseEditor from './ProseEditor.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

function mountEditor(modelValue: string) {
  const wrapper = mount(ProseEditor, {
    props: {
      modelValue,
      'onUpdate:modelValue': (value: string) => wrapper.setProps({ modelValue: value }),
    },
    // L'étiquette vient d'ordinaire de `FormField` ; seul, l'éditeur n'en a pas, et l'attribut passe
    // sur le `<textarea>`.
    attrs: { 'aria-label': 'Corps' },
    attachTo: document.body,
  });
  return wrapper;
}

const buttonNamed = (wrapper: ReturnType<typeof mountEditor>, name: string) => {
  const found = wrapper.findAll('button').find((button) => button.text() === name);
  if (!found) throw new Error(`bouton « ${name} » introuvable`);
  return found;
};

describe('ProseEditor — source et aperçu', () => {
  it('montre la source d’abord, et signale la vue active', () => {
    const wrapper = mountEditor('Bonjour');
    expect(wrapper.get('textarea').isVisible()).toBe(true);
    expect(buttonNamed(wrapper, 'Source').attributes('aria-pressed')).toBe('true');
    expect(buttonNamed(wrapper, 'Aperçu').attributes('aria-pressed')).toBe('false');
  });

  it('rend l’aperçu depuis la source, sans rien en modifier', async () => {
    const wrapper = mountEditor('Un **mot** en avant.');
    await buttonNamed(wrapper, 'Aperçu').trigger('click');
    expect(wrapper.get('.prose-preview').html()).toContain('<strong>mot</strong>');
    expect(wrapper.props('modelValue')).toBe('Un **mot** en avant.');
  });

  it('refuse le HTML brut : un script ressort en texte, jamais en balise', async () => {
    const wrapper = mountEditor('<script>alert(1)</script>');
    await buttonNamed(wrapper, 'Aperçu').trigger('click');
    expect(wrapper.find('.prose-preview script').exists()).toBe(false);
  });

  it('cache la barre de directives dans l’aperçu', async () => {
    const wrapper = mountEditor('');
    expect(wrapper.find('[aria-label="Insérer une directive"]').exists()).toBe(true);
    await buttonNamed(wrapper, 'Aperçu').trigger('click');
    expect(wrapper.find('[aria-label="Insérer une directive"]').exists()).toBe(false);
  });
});

describe('ProseEditor — directives', () => {
  it('propose le noyau, lu depuis le registre', () => {
    const wrapper = mountEditor('');
    const names = wrapper
      .get('[aria-label="Insérer une directive"]')
      .findAll('button')
      .map((button) => button.text());
    expect(names).toEqual(['warning', 'note', 'tip', 'figure', 'quote', 'cta', 'highlight']);
  });

  it('insère une enveloppe isolée du paragraphe qui la précède', async () => {
    const wrapper = mountEditor('Bonjour');
    await buttonNamed(wrapper, 'warning').trigger('click');
    expect(wrapper.props('modelValue')).toBe('Bonjour\n\n:::warning\nVotre texte.\n:::');
  });

  it('enveloppe la sélection plutôt que de la remplacer', async () => {
    const wrapper = mountEditor('Un mot ici');
    const area = wrapper.get<HTMLTextAreaElement>('textarea');
    area.element.setSelectionRange(3, 6);
    await buttonNamed(wrapper, 'highlight').trigger('click');
    expect(wrapper.props('modelValue')).toBe('Un :highlight[mot] ici');
  });
});

describe('ProseEditor — constats', () => {
  it('ne dit rien d’un texte sans défaut', () => {
    const wrapper = mountEditor(':::warning\nAttention.\n:::');
    expect(wrapper.find('ul').exists()).toBe(false);
  });

  it('signale une directive de la mauvaise forme, sans rien refuser', () => {
    const wrapper = mountEditor('Un :warning[mot] ici.');
    expect(wrapper.get('ul').text()).toContain('« warning » s\'écrit en container, pas en inline.');
    expect(wrapper.get('textarea').element.value).toBe('Un :warning[mot] ici.');
  });
});

describe('ProseEditor — accessibilité', () => {
  it('est accessible, source puis aperçu', async () => {
    const wrapper = mountEditor('Un :warning[mot] ici.');
    await expectAccessible(wrapper.element);
    await buttonNamed(wrapper, 'Aperçu').trigger('click');
    await expectAccessible(wrapper.element);
  });
});
