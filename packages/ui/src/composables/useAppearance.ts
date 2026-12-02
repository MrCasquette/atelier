import { computed, readonly, ref } from 'vue';

// Les deux réglages de l'utilisateur (ADR-0078) : l'apparence et l'accent. Chacun est une liste
// fermée ; `tokens.test.ts` vérifie que `ACCENTS` est exactement l'ensemble des accents de tokens.css.
export const APPEARANCES = ['system', 'light', 'dark'] as const;
export const ACCENTS = ['lavande', 'abricot', 'sauge'] as const;

export type Appearance = (typeof APPEARANCES)[number];
export type Accent = (typeof ACCENTS)[number];

export const DEFAULT_APPEARANCE: Appearance = 'system';
export const DEFAULT_ACCENT: Accent = 'lavande';

export const STORAGE_KEYS = { appearance: 'atelier:appearance', accent: 'atelier:accent' } as const;

function isAppearance(value: unknown): value is Appearance {
  return APPEARANCES.some((a) => a === value);
}

function isAccent(value: unknown): value is Accent {
  return ACCENTS.some((a) => a === value);
}

// Le stockage peut manquer ou lever (navigation privée, données bloquées) : le réglage reste alors
// celui de la session.
function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Rien à faire : le choix vaut pour cette session.
  }
}

const appearance = ref<Appearance>(DEFAULT_APPEARANCE);
const accent = ref<Accent>(DEFAULT_ACCENT);
const systemIsDark = ref(false);

const resolved = computed<'light' | 'dark'>(() => {
  if (appearance.value === 'system') return systemIsDark.value ? 'dark' : 'light';
  return appearance.value;
});

// La racine pilotée par `bindAppearance` : un nouvel appel remplace la précédente.
let rootInUse: HTMLElement | null = null;

function apply(root: HTMLElement): void {
  root.setAttribute('data-appearance', resolved.value);
  root.setAttribute('data-accent', accent.value);
}

export interface AppearanceBinding {
  /** Rend la main : retire l'écoute du réglage système. */
  stop: () => void;
}

/**
 * Lit les réglages mémorisés, pose `data-appearance` et `data-accent` sur la racine, et suit le
 * réglage du système tant que l'apparence vaut « Système ». À appeler une fois au démarrage de
 * l'application ; l'appelant conserve le retour pour appeler `stop`.
 */
export function bindAppearance(root: HTMLElement = document.documentElement): AppearanceBinding {
  const storedAppearance = readStored(STORAGE_KEYS.appearance);
  const storedAccent = readStored(STORAGE_KEYS.accent);
  appearance.value = isAppearance(storedAppearance) ? storedAppearance : DEFAULT_APPEARANCE;
  accent.value = isAccent(storedAccent) ? storedAccent : DEFAULT_ACCENT;

  const query = window.matchMedia('(prefers-color-scheme: dark)');
  systemIsDark.value = query.matches;
  const onChange = (event: MediaQueryListEvent) => {
    systemIsDark.value = event.matches;
    apply(root);
  };
  query.addEventListener('change', onChange);
  apply(root);

  rootInUse = root;
  return { stop: () => query.removeEventListener('change', onChange) };
}

export function useAppearance() {
  function setAppearance(value: Appearance): void {
    appearance.value = value;
    writeStored(STORAGE_KEYS.appearance, value);
    if (rootInUse) apply(rootInUse);
  }

  function setAccent(value: Accent): void {
    accent.value = value;
    writeStored(STORAGE_KEYS.accent, value);
    if (rootInUse) apply(rootInUse);
  }

  return {
    appearance: readonly(appearance),
    accent: readonly(accent),
    /** L'apparence réellement appliquée : « Système » est résolu en clair ou sombre. */
    resolved,
    setAppearance,
    setAccent,
  };
}
