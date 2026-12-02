import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SUCCESS_DURATION_MS, useToasts } from './useToasts';

describe('useToasts', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    const { toasts, dismiss } = useToasts();
    for (const toast of [...toasts.value]) dismiss(toast.id);
    vi.useRealTimers();
  });

  it('ajoute une notification avec son message et sa nature', () => {
    const { toasts, success, error } = useToasts();
    success('Clé créée');
    error('Échec');
    expect(toasts.value.map((t) => [t.variant, t.message])).toEqual([
      ['success', 'Clé créée'],
      ['error', 'Échec'],
    ]);
  });

  it('retire une réussite d’elle-même, au bout de son délai', () => {
    const { toasts, success } = useToasts();
    success('Clé créée');
    vi.advanceTimersByTime(SUCCESS_DURATION_MS - 1);
    expect(toasts.value).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(toasts.value).toHaveLength(0);
  });

  it('garde une erreur jusqu’à ce qu’on la ferme', () => {
    const { toasts, error, dismiss } = useToasts();
    const id = error('Échec');
    vi.advanceTimersByTime(SUCCESS_DURATION_MS * 10);
    expect(toasts.value).toHaveLength(1);
    dismiss(id);
    expect(toasts.value).toHaveLength(0);
  });

  it('partage son état entre tous ses appelants', () => {
    useToasts().success('Vu partout');
    expect(useToasts().toasts.value).toHaveLength(1);
  });
});
