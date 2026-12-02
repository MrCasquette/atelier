import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { expectAccessible } from '../../test/a11y';
import Alert from './Alert.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Alert', () => {
  it('une erreur s’annonce à son apparition : rôle alert', () => {
    const wrapper = mount(Alert, { props: { variant: 'error' }, slots: { default: 'Identifiants incorrects.' } });
    expect(wrapper.attributes('role')).toBe('alert');
  });

  it('une information attend la lecture : rôle status', () => {
    const wrapper = mount(Alert, { slots: { default: 'La clé n’est affichée qu’une fois.' } });
    expect(wrapper.attributes('role')).toBe('status');
  });

  it('dit sa nature avec un mot, jamais par la couleur seule', () => {
    const wrapper = mount(Alert, { props: { variant: 'warning' }, slots: { default: 'Session bientôt expirée.' } });
    expect(wrapper.text()).toContain('Attention');
  });

  it('n’a aucune violation d’accessibilité', async () => {
    const wrapper = mount(Alert, { props: { variant: 'error' }, slots: { default: 'Erreur.' }, attachTo: document.body });
    await expectAccessible(wrapper.element);
  });
});
