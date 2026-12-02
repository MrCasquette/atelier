import { readonly, ref } from 'vue';

// Les notifications : ce qu'un geste vient de produire, dit en une phrase. L'état est unique pour toute
// l'application ; `ToastRegion` les affiche, n'importe quel écran en pousse.
export type ToastVariant = 'success' | 'error';

export interface Toast {
  id: number;
  variant: ToastVariant;
  message: string;
}

/** Le temps qu'une réussite reste visible. Une erreur reste, jusqu'à ce qu'on la ferme : on a le temps de la lire. */
export const SUCCESS_DURATION_MS = 5000;

const toasts = ref<Toast[]>([]);
const timers = new Map<number, ReturnType<typeof setTimeout>>();
let nextId = 1;

function dismiss(id: number): void {
  const timer = timers.get(id);
  if (timer !== undefined) clearTimeout(timer);
  timers.delete(id);
  toasts.value = toasts.value.filter((toast) => toast.id !== id);
}

function push(variant: ToastVariant, message: string): number {
  const id = nextId++;
  toasts.value = [...toasts.value, { id, variant, message }];
  if (variant === 'success') timers.set(id, setTimeout(() => dismiss(id), SUCCESS_DURATION_MS));
  return id;
}

export function useToasts() {
  return {
    toasts: readonly(toasts),
    success: (message: string) => push('success', message),
    error: (message: string) => push('error', message),
    dismiss,
  };
}
