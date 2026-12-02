import { describe, expect, test } from 'bun:test';
import { errorMessage, faultOf, faultText } from './fault';

describe('faultOf', () => {
  test('lit la faute du corps d’une réponse d’erreur', () => {
    expect(faultOf({ value: { fault: { code: 'invalid_credentials' } } })).toEqual({ code: 'invalid_credentials' });
  });

  test('ne lit rien quand le corps n’est pas une faute', () => {
    expect(faultOf({ value: { message: 'Trop de requêtes' } })).toBeNull();
    expect(faultOf({ value: null })).toBeNull();
    expect(faultOf({ value: 'texte' })).toBeNull();
    expect(faultOf({ value: { fault: { code: 42 } } })).toBeNull();
  });
});

describe('faultText', () => {
  test('dit un refus d’identifiants sans distinguer l’adresse du mot de passe', () => {
    const text = faultText({ code: 'invalid_credentials' });
    expect(text).toBe('Adresse e-mail ou mot de passe incorrect.');
  });

  test('dit un compte désactivé', () => {
    expect(faultText({ code: 'invalid_state', resource: 'user', current: 'disabled', expected: 'active' })).toContain(
      'désactivé',
    );
  });

  test('ne connaît pas un code que ce catalogue n’écrit pas encore', () => {
    expect(faultText({ code: 'empty_patch' })).toBeNull();
  });
});

describe('errorMessage', () => {
  test('la limitation de débit passe avant tout', () => {
    expect(errorMessage({ status: 429, value: { message: '60' } }, 'repli')).toContain('Trop de tentatives');
  });

  test('prend la faute connue', () => {
    expect(errorMessage({ status: 401, value: { fault: { code: 'invalid_credentials' } } }, 'repli')).toBe(
      'Adresse e-mail ou mot de passe incorrect.',
    );
  });

  test('retombe sur le texte de l’appelant quand le code est inconnu ou absent', () => {
    expect(errorMessage({ status: 400, value: { fault: { code: 'empty_patch' } } }, 'repli')).toBe('repli');
    expect(errorMessage({ status: 500, value: undefined }, 'repli')).toBe('repli');
  });
});
