import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS, bindAppearance, useAppearance, type AppearanceBinding } from './useAppearance';

// `matchMedia` n'existe pas tel quel sous happy-dom : on en pose un qu'on peut faire changer.
function mockSystem(dark: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  const query = {
    matches: dark,
    addEventListener: (_: string, fn: (event: MediaQueryListEvent) => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: (event: MediaQueryListEvent) => void) => listeners.delete(fn),
  };
  vi.stubGlobal('matchMedia', () => query);
  return {
    change(next: boolean) {
      query.matches = next;
      for (const fn of listeners) fn(new MediaQueryListEvent('change', { matches: next }));
    },
    listenerCount: () => listeners.size,
  };
}

describe('useAppearance', () => {
  let binding: AppearanceBinding | undefined;

  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-appearance');
    document.documentElement.removeAttribute('data-accent');
  });

  afterEach(() => {
    binding?.stop();
    binding = undefined;
    vi.unstubAllGlobals();
  });

  it('démarre en Système et Lavande, et résout Système selon la machine', () => {
    mockSystem(true);
    binding = bindAppearance();
    expect(document.documentElement.getAttribute('data-appearance')).toBe('dark');
    expect(document.documentElement.getAttribute('data-accent')).toBe('lavande');
  });

  it('suit le réglage système tant que l’apparence vaut Système', () => {
    const system = mockSystem(false);
    binding = bindAppearance();
    expect(document.documentElement.getAttribute('data-appearance')).toBe('light');
    system.change(true);
    expect(document.documentElement.getAttribute('data-appearance')).toBe('dark');
  });

  it('un choix explicite l’emporte sur le système, et se mémorise', () => {
    const system = mockSystem(true);
    binding = bindAppearance();
    useAppearance().setAppearance('light');
    system.change(true);
    expect(document.documentElement.getAttribute('data-appearance')).toBe('light');
    expect(window.localStorage.getItem(STORAGE_KEYS.appearance)).toBe('light');
  });

  it('change d’accent et le mémorise', () => {
    mockSystem(false);
    binding = bindAppearance();
    useAppearance().setAccent('sauge');
    expect(document.documentElement.getAttribute('data-accent')).toBe('sauge');
    expect(window.localStorage.getItem(STORAGE_KEYS.accent)).toBe('sauge');
  });

  it('relit les réglages mémorisés, et ignore une valeur inconnue', () => {
    mockSystem(false);
    window.localStorage.setItem(STORAGE_KEYS.appearance, 'dark');
    window.localStorage.setItem(STORAGE_KEYS.accent, 'fuchsia');
    binding = bindAppearance();
    expect(document.documentElement.getAttribute('data-appearance')).toBe('dark');
    expect(document.documentElement.getAttribute('data-accent')).toBe('lavande');
  });

  it('retire son écoute à l’arrêt', () => {
    const system = mockSystem(false);
    binding = bindAppearance();
    expect(system.listenerCount()).toBe(1);
    binding.stop();
    expect(system.listenerCount()).toBe(0);
    binding = undefined;
  });
});
