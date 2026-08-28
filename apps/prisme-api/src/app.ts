import { openapi } from '@elysiajs/openapi';
import { securityHeaders } from '@repo/http';
import { Elysia } from 'elysia';
import { models } from './model';
import { apiKeyRoutes } from './modules/api-key';
import { authAdminRoutes } from './modules/auth/admin';

// Application Elysia PURE : construction des routes et plugins, sans aucun effet de bord de
// bootstrap — ni `listen`, ni migrations, ni timers (cf. `index.ts`). Importable telle quelle dans
// les tests via `app.handle(request)`.
//
// Ce qu'elle ne fait PAS encore, et qui n'est pas un oubli :
//
// - **pas de gestionnaire d'erreurs.** Prisme a désormais SON contrat de faute — `@prisme/core` le
//   compose, `lib/fault-schema.ts` le décrit, et il est publié comme modèle nommé ci-dessous. Ce
//   qui manque est le gestionnaire qui convertit une exception vers lui (ADR-0050), et il viendra
//   avec la première surface qui refuse quelque chose.
// - **les en-têtes de sécurité sont là**, montés depuis `@repo/http` : le plugin ne connaît que
//   l'espace réservé `/-/` (ADR-0052), donc aucun produit. La deuxième occurrence a déclenché son
//   extraction plutôt que sa copie.
// - **pas de CORS.** Il n'y a pas encore de front à autoriser, et une liste d'origines écrite
//   d'avance est une liste que personne ne vérifie.
export const app = new Elysia()
  .use(securityHeaders)
  // Le contrat de faute d'abord : ADR-0069 §3 interdit de monter une route partagée sans lui.
  .use(models)
  .use(
    openapi({
      // `/-/` : espace réservé aux surfaces d'exploitation (ADR-0052). Un premier segment `-` n'est
      // jamais une ressource, donc aucune route de contenu ne peut entrer en collision.
      path: '/-/docs',
      scalar: { theme: 'bluePlanet', darkMode: true },
      documentation: {
        info: {
          title: 'Prisme API',
          version: '0.0.0',
          description: 'CMS headless config-as-code',
        },
        tags: [
          { name: 'General', description: 'Informations générales' },
          { name: 'Auth', description: 'Session d’administration' },
          { name: 'API Keys', description: 'Clés machine — accès non interactif' },
        ],
      },
    }),
  )
  .get('/', () => ({ name: 'Prisme API', version: '0.0.0' }), {
    detail: { tags: ['General'], summary: 'Informations API' },
  })
  .get('/-/health', () => ({ status: 'ok', timestamp: new Date().toISOString() }), {
    detail: { tags: ['General'], summary: 'Health check' },
  })
  .use(authAdminRoutes)
  .use(apiKeyRoutes);

export type App = typeof app;
