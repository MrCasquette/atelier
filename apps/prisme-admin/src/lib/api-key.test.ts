import { describe, expect, test } from 'bun:test';
import { expiryToIso, groupScopes, isExpired, parseScope, resourceLabel, scopeLabel } from './api-key';

describe('parseScope', () => {
  test('sépare l’action de la ressource', () => {
    expect(parseScope('read:content')).toEqual({ action: 'read', resource: 'content' });
  });

  test('ne coupe qu’au premier « : » : la ressource d’une entité en contient un', () => {
    expect(parseScope('write:entity:article')).toEqual({ action: 'write', resource: 'entity:article' });
  });

  test('refuse ce qui n’est pas une portée', () => {
    expect(parseScope('delete:content')).toBeNull();
    expect(parseScope('content')).toBeNull();
    expect(parseScope('read:')).toBeNull();
  });
});

describe('les libellés', () => {
  test('nomment les ressources connues et les entités', () => {
    expect(resourceLabel('media')).toBe('Médias');
    expect(resourceLabel('entity:article')).toBe('Entité « article »');
  });

  test('laissent une ressource inconnue sous son nom, sans la masquer', () => {
    expect(resourceLabel('nouveaute')).toBe('nouveaute');
  });

  test('disent la portée en mots', () => {
    expect(scopeLabel('read:media')).toBe('Lecture · Médias');
    expect(scopeLabel('write:entity:article')).toBe('Écriture · Entité « article »');
    expect(scopeLabel('illisible')).toBe('illisible');
  });
});

describe('groupScopes', () => {
  test('range lecture et écriture d’une ressource sur une même ligne', () => {
    const rows = groupScopes(['read:content', 'write:content', 'read:media']);
    expect(rows).toEqual([
      { resource: 'content', label: 'Contenu (pages, menus)', read: 'read:content', write: 'write:content' },
      { resource: 'media', label: 'Médias', read: 'read:media' },
    ]);
  });

  test('ignore ce qui n’est pas une portée', () => {
    expect(groupScopes(['n’importe quoi'])).toEqual([]);
  });
});

describe('expiryToIso', () => {
  test('vide : la clé n’expire pas', () => {
    expect(expiryToIso('')).toBeNull();
  });

  test('prend la fin du jour choisi, à l’heure locale', () => {
    const iso = expiryToIso('2026-12-31');
    expect(iso).not.toBeNull();
    const end = new Date(iso ?? '');
    expect([end.getFullYear(), end.getMonth(), end.getDate()]).toEqual([2026, 11, 31]);
    expect([end.getHours(), end.getMinutes()]).toEqual([23, 59]);
  });

  test('refuse une date illisible', () => {
    expect(expiryToIso('pas une date')).toBeNull();
  });
});

describe('isExpired', () => {
  const now = new Date('2026-12-02T12:00:00Z');

  test('une clé sans échéance n’expire pas', () => {
    expect(isExpired(null, now)).toBe(false);
  });

  test('compare l’échéance à maintenant', () => {
    expect(isExpired('2026-12-01T12:00:00Z', now)).toBe(true);
    expect(isExpired('2026-12-03T12:00:00Z', now)).toBe(false);
  });
});
