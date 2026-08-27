import { faults } from '@prisme/core';
import { getSessionFromToken } from '@repo/auth';
import { cookieValue, faultBody } from '@repo/http';
import { Elysia, t } from 'elysia';

// Ce qui reste du transport : le nom du cookie, son schéma, et la macro qui refuse en 401. La
// lecture de session vit dans `@repo/auth` (ADR-0044).

/**
 * Le nom appartient au PRODUIT, pas au socle.
 *
 * Deux piles peuvent tourner sur la même machine — `localhost` ne distingue pas les ports pour les
 * cookies. Un nom partagé ferait qu'une connexion à Prisme déconnecterait Échoppe, et
 * réciproquement.
 */
export const COOKIE_NAME = 'prisme_admin_session';

export const cookieSchema = t.Cookie({
  [COOKIE_NAME]: t.Optional(t.String()),
});

/**
 * Macro d'authentification. Sans elle, une route est publique.
 *
 *   .use(authPlugin)
 *   .post('/protege', ({ currentUser }) => currentUser, { auth: true })
 */
export const authPlugin = new Elysia({ name: 'auth' }).macro({
  auth: {
    async resolve({ cookie, request, status }) {
      const token = cookieValue(cookie, COOKIE_NAME);
      const sessionData = await getSessionFromToken(token);

      if (!sessionData.isAuthenticated) {
        return status(401, faultBody(faults.unauthenticated()));
      }

      // Empreinte du client : un jeton volé et rejoué depuis un autre agent ne vaut plus.
      const currentUserAgent = request.headers.get('user-agent') ?? 'unknown';
      if (sessionData.storedUserAgent && sessionData.storedUserAgent !== currentUserAgent) {
        console.warn('[Security] User-Agent mismatch for admin session', {
          userId: sessionData.currentUser?.id,
        });
        // Indistinct d'un jeton expiré pour l'appelant, et c'est délibéré.
        return status(401, faultBody(faults.invalidToken()));
      }

      // Un changement d'IP est signalé, jamais bloquant : les réseaux mobiles en changent seuls.
      const currentIp =
        request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
        request.headers.get('x-real-ip') ??
        'unknown';
      if (sessionData.storedIpAddress && sessionData.storedIpAddress !== currentIp) {
        console.info('[Security] IP change detected for admin session', {
          userId: sessionData.currentUser?.id,
        });
      }

      return {
        currentUser: sessionData.currentUser,
        currentRole: sessionData.currentRole,
      };
    },
  },
});
