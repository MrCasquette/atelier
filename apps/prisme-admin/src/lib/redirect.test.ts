import { describe, expect, test } from 'bun:test';
import { safeRedirect } from './redirect';

describe('safeRedirect', () => {
  test('garde un chemin de ce dashboard, requête comprise', () => {
    expect(safeRedirect('/cles-api')).toBe('/cles-api');
    expect(safeRedirect('/pages?statut=brouillon')).toBe('/pages?statut=brouillon');
  });

  test('revient à l’accueil quand il n’y a rien à suivre', () => {
    expect(safeRedirect(undefined)).toBe('/');
    expect(safeRedirect('')).toBe('/');
    expect(safeRedirect(null)).toBe('/');
  });

  test('refuse une adresse qui sort de l’origine', () => {
    expect(safeRedirect('https://evil.example')).toBe('/');
    expect(safeRedirect('//evil.example')).toBe('/');
    expect(safeRedirect('/\\evil.example')).toBe('/');
    expect(safeRedirect('javascript:alert(1)')).toBe('/');
  });

  test('refuse ce qui n’est pas une chaîne, comme les valeurs répétées d’une requête', () => {
    expect(safeRedirect(['/a', '/b'])).toBe('/');
    expect(safeRedirect(42)).toBe('/');
  });
});
