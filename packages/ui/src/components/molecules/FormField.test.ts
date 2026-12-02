import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h } from 'vue';
import { expectAccessible } from '../../test/a11y';
import Input from '../atoms/Input.vue';
import FormField from './FormField.vue';

interface FieldSlot {
  id: string;
  'aria-describedby'?: string;
  'aria-required'?: 'true';
  invalid: boolean;
}

const Host = defineComponent({
  props: {
    help: { type: String, default: undefined },
    error: { type: String, default: undefined },
    required: { type: Boolean, default: false },
  },
  setup(props) {
    return () =>
      h(
        FormField,
        { label: 'Titre', help: props.help, error: props.error, required: props.required },
        { default: (field: FieldSlot) => h(Input, { ...field, modelValue: 'Accueil' }) },
      );
  },
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('FormField', () => {
  it('relie le libellé au champ : le `for` du libellé est l’`id` du champ', () => {
    const wrapper = mount(Host);
    const label = wrapper.find('label');
    const input = wrapper.find('input');
    expect(input.attributes('id')).toBeTruthy();
    expect(label.attributes('for')).toBe(input.attributes('id'));
  });

  it('relie l’aide et l’erreur au champ par aria-describedby', () => {
    const wrapper = mount(Host, { props: { help: 'Le titre affiché.', error: 'Le titre est obligatoire.' } });
    const describedby = wrapper.find('input').attributes('aria-describedby') ?? '';
    const ids = describedby.split(' ');
    expect(ids).toHaveLength(2);
    expect(wrapper.find(`#${CSS.escape(ids[0] ?? '')}`).text()).toBe('Le titre affiché.');
    expect(wrapper.find(`#${CSS.escape(ids[1] ?? '')}`).text()).toContain('Le titre est obligatoire.');
  });

  it('marque le champ invalide quand il y a une erreur, et pas autrement', async () => {
    const wrapper = mount(Host);
    expect(wrapper.find('input').attributes('aria-invalid')).toBeUndefined();
    await wrapper.setProps({ error: 'Trop long.' });
    expect(wrapper.find('input').attributes('aria-invalid')).toBe('true');
  });

  it('annonce l’erreur dans une zone vivante toujours présente, avec un mot qui ne dépend pas de la couleur', async () => {
    const wrapper = mount(Host);
    expect(wrapper.find('[aria-live="polite"]').exists()).toBe(true);
    await wrapper.setProps({ error: 'Trop long.' });
    expect(wrapper.find('[aria-live="polite"]').text()).toContain('Erreur');
  });

  it('déclare le champ obligatoire', () => {
    const wrapper = mount(Host, { props: { required: true } });
    expect(wrapper.find('input').attributes('aria-required')).toBe('true');
    expect(wrapper.find('label').text()).toContain('obligatoire');
  });

  it('n’a aucune violation d’accessibilité, avec aide et erreur', async () => {
    const wrapper = mount(Host, {
      props: { help: 'Le titre affiché.', error: 'Le titre est obligatoire.', required: true },
      attachTo: document.body,
    });
    await expectAccessible(wrapper.element);
  });
});
