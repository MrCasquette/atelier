import { treaty } from '@elysiajs/eden';
import type { App } from '@prisme/api';
import { API_BASE } from './api-base';

// Le client est typé par l'application elle-même : une route renommée casse ce dashboard à la
// compilation, au lieu de répondre 404 en production. Aucune interface d'API ne s'écrit à la main.
export const api = treaty<App>(API_BASE, {
  fetch: { credentials: 'include' },
});

/** Le corps d'une réponse réussie, tel que le contrat le décrit. */
export type ApiData<T extends Promise<{ data: unknown }>> = NonNullable<Awaited<T>['data']>;
