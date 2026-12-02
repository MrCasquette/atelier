import axe from 'axe-core';
import { expect } from 'vitest';

// Vérification d'accessibilité automatique (rôles, noms accessibles, relations aria). Le contraste
// n'est pas mesuré ici : happy-dom ne calcule aucune mise en page, et `styles/tokens.test.ts` le garde.
export async function expectAccessible(element: Element): Promise<void> {
  const results = await axe.run(element, { rules: { 'color-contrast': { enabled: false } } });
  expect(results.violations.map((v) => `${v.id} : ${v.help}`)).toEqual([]);
}
