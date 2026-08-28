import { faults } from '@prisme/core';
import {
  authenticateAdmin,
  destroyAdminSession,
  readAdminSession,
  SESSION_DURATION_DAYS,
} from '@repo/auth';
import { faultBody, successSchema } from '@repo/http';
import { Elysia, t } from 'elysia';
import { models } from '../../model';
import { getClientIp, logAudit } from '../audit/service';
import { COOKIE_NAME, cookieSchema } from './session';

// Les trois routes d'une session d'administration : ouvrir, lire, fermer.
//
// Ce qu'elles n'ont PAS, et qui n'est pas un oubli :
//
// - **pas de limitation de débit.** Celle d'Échoppe s'adosse à Redis et retombe en *fail-open* sans
//   lui ; Prisme n'a pas de Redis, et la décision le concernant est suspendue. La brancher ici
//   donnerait l'apparence d'une garde sans la garde. C'est au backlog, nommément.
// - **pas d'acceptation d'invitation** (ADR-0048) : il n'y a pas encore de parcours d'invitation.
//
// Le mode d'identité, lui, est délibérément celui d'aujourd'hui — la garde locale (ADR-0051, report
// acté). Ces routes sont ce qui changerait si le mode changeait ; tout le reste passe par le
// registre de résolveurs et ne bougerait pas.

const meResponseSchema = t.Object({
  user: t.Object({
    id: t.String(),
    email: t.String(),
    firstName: t.String(),
    lastName: t.String(),
    isOwner: t.Boolean(),
    isActive: t.Boolean(),
  }),
  role: t.Object({ id: t.String(), name: t.String(), scope: t.String() }),
});

const loginResponseSchema = t.Object({
  user: t.Object({
    id: t.String(),
    email: t.String(),
    firstName: t.String(),
    lastName: t.String(),
  }),
});

export const authAdminRoutes = new Elysia({ prefix: '/auth', detail: { tags: ['Auth'] } })
  .use(models)

  .get(
    '/me',
    async ({ cookie, status }) => {
      const token = cookie[COOKIE_NAME].value;
      if (!token) return status(401, faultBody(faults.unauthenticated()));

      const result = await readAdminSession(token);

      // Une session refusée ne doit pas laisser traîner son cookie : le client repart propre.
      if (result.outcome === 'invalid') {
        cookie[COOKIE_NAME].remove();
        return status(401, faultBody(faults.invalidToken()));
      }
      if (result.outcome === 'account-disabled') {
        cookie[COOKIE_NAME].remove();
        return status(403, faultBody(faults.invalidState('user', 'disabled', 'active')));
      }

      return { user: result.user, role: result.role };
    },
    {
      cookie: cookieSchema,
      response: { 200: meResponseSchema, 401: 'ErrorResponse', 403: 'ErrorResponse' },
    },
  )

  .post(
    '/logout',
    async ({ cookie, request }) => {
      const userId = await destroyAdminSession(cookie[COOKIE_NAME].value);

      if (userId) {
        logAudit({
          userId,
          action: 'user.logout',
          entityType: 'user',
          entityId: userId,
          ipAddress: getClientIp(request.headers),
        });
      }

      cookie[COOKIE_NAME].remove();
      return { success: true };
    },
    { cookie: cookieSchema, response: { 200: successSchema } },
  )

  .post(
    '/login',
    async ({ body, cookie, request, status }) => {
      const ipAddress =
        request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
      const userAgent = request.headers.get('user-agent') || 'unknown';

      const result = await authenticateAdmin(body, { ipAddress, userAgent });

      // Volontairement indistinct entre « adresse inconnue » et « mot de passe faux » : les
      // distinguer ferait de l'endpoint un oracle d'énumération (ADR-0050).
      if (result.outcome === 'invalid-credentials') {
        return status(401, faultBody(faults.invalidCredentials()));
      }
      if (result.outcome === 'account-disabled') {
        // L'état du compte, pas les identifiants : `invalid_state` dit lequel et lequel il faudrait.
        return status(403, faultBody(faults.invalidState('user', 'disabled', 'active')));
      }

      logAudit({
        userId: result.user.id,
        action: 'user.login',
        entityType: 'user',
        entityId: result.user.id,
        ipAddress: ipAddress !== 'unknown' ? ipAddress : undefined,
      });

      cookie[COOKIE_NAME].set({
        value: result.token,
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/',
        maxAge: SESSION_DURATION_DAYS * 24 * 60 * 60,
      });

      return { user: result.user };
    },
    {
      body: t.Object({
        email: t.String({ format: 'email' }),
        password: t.String({ minLength: 1 }),
      }),
      cookie: cookieSchema,
      response: {
        200: loginResponseSchema,
        401: 'ErrorResponse',
        403: 'ErrorResponse',
      },
    },
  );
