import { describe, expect, test } from 'bun:test';
import { parseProse, proseIssues } from '@axiome-apps/atelier-prose';
import { directiveSnippet, insertDirective } from './prose-insert';

describe('directiveSnippet', () => {
  test('écrit chaque forme avec un texte d’exemple quand rien n’est sélectionné', () => {
    expect(directiveSnippet('warning', 'container', '')).toBe(':::warning\nVotre texte.\n:::');
    expect(directiveSnippet('highlight', 'inline', '')).toBe(':highlight[texte]');
    expect(directiveSnippet('video', 'leaf', '')).toBe('::video[légende]');
  });

  test('enveloppe la sélection au lieu de la remplacer', () => {
    expect(directiveSnippet('cta', 'container', '[Contact](/contact)')).toBe(
      ':::cta\n[Contact](/contact)\n:::',
    );
    expect(directiveSnippet('highlight', 'inline', 'ce mot')).toBe(':highlight[ce mot]');
  });
});

describe('insertDirective', () => {
  test('dans un texte vide, n’ajoute aucun saut de ligne', () => {
    const result = insertDirective('', 0, 0, 'note', 'container');
    expect(result.value).toBe(':::note\nVotre texte.\n:::');
    expect(result.caret).toBe(result.value.length);
  });

  test('isole une enveloppe collée à la fin d’un paragraphe', () => {
    const result = insertDirective('Bonjour', 7, 7, 'warning', 'container');
    expect(result.value).toBe('Bonjour\n\n:::warning\nVotre texte.\n:::');
  });

  test('n’ajoute que le saut de ligne qui manque', () => {
    expect(insertDirective('Bonjour\n', 8, 8, 'warning', 'container').value).toBe(
      'Bonjour\n\n:::warning\nVotre texte.\n:::',
    );
    expect(insertDirective('Bonjour\n\n', 9, 9, 'warning', 'container').value).toBe(
      'Bonjour\n\n:::warning\nVotre texte.\n:::',
    );
  });

  test('détache l’enveloppe du texte qui la suit', () => {
    const result = insertDirective('AB', 1, 1, 'tip', 'container');
    expect(result.value).toBe('A\n\n:::tip\nVotre texte.\n:::\nB');
  });

  test('une forme inline s’insère au fil de la phrase, sans saut de ligne', () => {
    const result = insertDirective('Un mot ici', 3, 6, 'highlight', 'inline');
    expect(result.value).toBe('Un :highlight[mot] ici');
  });

  test('pose le curseur après ce qui vient d’être inséré', () => {
    const result = insertDirective('Un mot ici', 3, 6, 'highlight', 'inline');
    expect(result.value.slice(0, result.caret)).toBe('Un :highlight[mot]');
  });

  test('produit une directive que le parseur reconnaît, sans constat', () => {
    const { value } = insertDirective('Bonjour', 7, 7, 'warning', 'container');
    expect(proseIssues(parseProse(value))).toEqual([]);
    expect(value).toContain(':::warning');
  });
});
