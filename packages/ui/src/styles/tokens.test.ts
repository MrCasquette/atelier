import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ACCENTS } from '../composables/useAppearance';

// Lu par `fs` : Vitest vide les imports CSS, même en `?raw`. Pas de `new URL` : sous happy-dom, l'URL
// globale n'accepte pas le schéma `file:`.
const css = readFileSync(fileURLToPath(import.meta.url).replace(/tokens\.test\.ts$/, 'tokens.css'), 'utf8');

// La garde des jetons (ADR-0078 §4). Elle lit `tokens.css`, découvre les accents et les apparences
// qui s'y trouvent, et refuse une palette dont une paire de jetons passe sous son seuil de contraste.
// Elle n'énumère aucune combinaison : un quatrième accent ajouté au CSS est vérifié sans toucher ce fichier.

type Rgb = readonly [number, number, number];
type Theme = { appearance: string; accent: string; tokens: Map<string, string> };

const BLOCK = /:root\[data-appearance="([a-z]+)"\]\[data-accent="([a-z]+)"\]\s*\{([^}]*)\}/g;

function parseThemes(source: string): Theme[] {
  const themes: Theme[] = [];
  for (const [, appearance, accent, body] of source.matchAll(BLOCK)) {
    if (appearance === undefined || accent === undefined || body === undefined) continue;
    const tokens = new Map<string, string>();
    for (const [, name, value] of body.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) {
      if (name !== undefined && value !== undefined) tokens.set(name, value.trim());
    }
    themes.push({ appearance, accent, tokens });
  }
  return themes;
}

function toLinear(l: number, c: number, h: number): Rgb {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const l1 = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m1 = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s1 = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  return [
    clamp(4.0767416621 * l1 - 3.3077115913 * m1 + 0.2309699292 * s1),
    clamp(-1.2684380046 * l1 + 2.6097574011 * m1 - 0.3413193965 * s1),
    clamp(-0.0041960863 * l1 - 0.7034186147 * m1 + 1.707614701 * s1),
  ];
}

function resolve(theme: Theme, name: string, depth = 0): Rgb {
  const raw = theme.tokens.get(name);
  if (raw === undefined || depth > 8) throw new Error(`jeton introuvable : ${name}`);
  const alias = /^var\(--([a-z0-9-]+)\)$/.exec(raw);
  if (alias?.[1] !== undefined) return resolve(theme, alias[1], depth + 1);
  const oklch = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/.exec(raw);
  if (!oklch) throw new Error(`valeur non lue pour ${name} : ${raw}`);
  return toLinear(Number(oklch[1]), Number(oklch[2]), Number(oklch[3]));
}

const luminance = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

function contrast(theme: Theme, foreground: string, background: string): number {
  const a = luminance(resolve(theme, foreground));
  const b = luminance(resolve(theme, background));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const TEXT = 4.5;
const CONTROL = 3;

// [premier plan, fond, seuil]. Le texte atteint 4,5:1, un contour ou une marque porteuse de sens 3:1.
const PAIRS: ReadonlyArray<readonly [string, string, number]> = [
  ['fg', 'bg', TEXT], ['fg', 'surface', TEXT], ['fg', 'surface-2', TEXT],
  ['fg-2', 'bg', TEXT], ['fg-2', 'surface', TEXT], ['fg-2', 'surface-2', TEXT],
  ['fg-3', 'bg', TEXT], ['fg-3', 'surface', TEXT], ['fg-3', 'surface-2', TEXT],
  ['on-primary', 'primary', TEXT],
  ['primary-ink', 'surface', TEXT], ['primary-ink', 'bg', TEXT], ['primary-ink', 'primary-soft', TEXT],
  ['ok-ink', 'ok-soft', TEXT], ['warn-ink', 'warn-soft', TEXT], ['err-ink', 'err-soft', TEXT],
  ['err-ink', 'surface', TEXT], ['err-ink', 'bg', TEXT],
  ['field-border', 'surface', CONTROL], ['field-border', 'bg', CONTROL],
  ['primary', 'surface', CONTROL],
];

// Les exceptions sont nommées, avec leur raison, pour que personne ne les découvre par accident.
// Abricot clair : `primary` face à `surface` ne fait que 2,4:1. Un aplat `primary` n'y porte jamais
// seul une information : il contient toujours un texte ou une icône (ADR-0078 §4).
const EXCEPTIONS = new Set(['light/abricot/primary|surface']);

const themes = parseThemes(css);

describe('tokens.css', () => {
  it('déclare exactement les accents de useAppearance, dans les deux apparences', () => {
    const found = [...new Set(themes.map((t) => t.accent))].sort();
    expect(found).toEqual([...ACCENTS].sort());
    for (const accent of found) {
      const appearances = themes.filter((t) => t.accent === accent).map((t) => t.appearance).sort();
      expect(appearances).toEqual(['dark', 'light']);
    }
  });

  it('déclare les mêmes jetons dans chaque thème', () => {
    const reference = [...(themes[0]?.tokens.keys() ?? [])].sort();
    expect(reference.length).toBeGreaterThan(0);
    for (const theme of themes) {
      expect([...theme.tokens.keys()].sort(), `${theme.appearance}/${theme.accent}`).toEqual(reference);
    }
  });

  describe.each(themes.map((t) => [`${t.appearance}/${t.accent}`, t] as const))('%s', (_label, theme) => {
    it.each(PAIRS)('%s sur %s atteint %s:1', (foreground, background, threshold) => {
      const ratio = contrast(theme, foreground, background);
      if (EXCEPTIONS.has(`${theme.appearance}/${theme.accent}/${foreground}|${background}`)) {
        expect(ratio).toBeLessThan(threshold);
        return;
      }
      expect(ratio).toBeGreaterThanOrEqual(threshold);
    });
  });
});
