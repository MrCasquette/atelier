import type { RateLimitSurface } from '@repo/http';

// Les surfaces limitées de Prisme et leurs seuils. La mécanique vit dans `@repo/http` (ADR-0077).

export const rateLimits = {
  adminLogin: {
    name: 'prisme:admin-login',
    duration: 15 * 60_000,
    max: 10,
    message: 'Trop de tentatives de connexion. Veuillez réessayer dans 15 minutes.',
  },
} satisfies Record<string, RateLimitSurface>;
