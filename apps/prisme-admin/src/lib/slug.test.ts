import { describe, expect, test } from 'bun:test';
import { isValidSlug, slugify } from './slug';

describe('slugify', () => {
  test('retire les accents et passe en minuscules', () => {
    expect(slugify('Mentions légales')).toBe('mentions-legales');
    expect(slugify('À propos')).toBe('a-propos');
  });

  test('réduit ponctuation et espaces à un tiret, sans tiret en bord', () => {
    expect(slugify('Qui sommes-nous ?')).toBe('qui-sommes-nous');
    expect(slugify('  Contact   &   accès  ')).toBe('contact-acces');
  });

  test('rend une chaîne vide quand il ne reste rien', () => {
    expect(slugify('???')).toBe('');
    expect(slugify('')).toBe('');
  });

  test('ne produit que des adresses valides, ou vides', () => {
    for (const title of ['Œuvres & co', 'Été 2026', 'Ça va ?']) {
      const slug = slugify(title);
      expect(slug === '' || isValidSlug(slug)).toBe(true);
    }
  });
});

describe('isValidSlug', () => {
  test('accepte lettres minuscules, chiffres et tirets simples', () => {
    expect(isValidSlug('accueil')).toBe(true);
    expect(isValidSlug('ete-2026')).toBe(true);
  });

  test('refuse majuscules, espaces, barres, tirets doubles ou en bord', () => {
    for (const bad of ['Accueil', 'a b', 'a/b', 'a--b', '-a', 'a-', '', 'é']) {
      expect(isValidSlug(bad)).toBe(false);
    }
  });
});
