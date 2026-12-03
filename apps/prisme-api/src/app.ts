import { openapi } from '@elysiajs/openapi';
import { securityHeaders } from '@repo/http';
import { Elysia } from 'elysia';
import { errorHandler } from './error-handler';
import { models } from './model';
import { apiKeyRoutes } from './modules/api-key';
import { authAdminRoutes } from './modules/auth/admin';
import { dashboardRoutes } from './modules/dashboard';
import { definitionRoutes } from './modules/content/definition';
import { pageAdminRoutes } from './modules/content/page/admin';
import { pagePublicRoutesOfPrisme } from './modules/content/page/public';
import { identityRoutes } from './modules/identity';
import { mediaModuleRoutes } from './modules/media';
import { referenceRoutes } from './modules/reference';

// Application Elysia PURE : construction des routes et plugins, sans aucun effet de bord de
// bootstrap — ni `listen`, ni migrations, ni timers (cf. `index.ts`). Importable telle quelle dans
// les tests via `app.handle(request)`.
//
// Ce qu'elle ne fait PAS encore, et qui n'est pas un oubli :
//
// - **le gestionnaire d'erreurs est là**, celui de `@repo/http` : il convertit une exception vers le
//   contrat de faute de Prisme (ADR-0050). Monté en premier, pour couvrir tout ce qui suit.
// - **les en-têtes de sécurité sont là**, montés depuis `@repo/http` : le plugin ne connaît que
//   l'espace réservé `/-/` (ADR-0052), donc aucun produit. La deuxième occurrence a déclenché son
//   extraction plutôt que sa copie.
// - **pas de CORS.** Il n'y a pas encore de front à autoriser, et une liste d'origines écrite
//   d'avance est une liste que personne ne vérifie.
export const app = new Elysia()
  // En premier : le gestionnaire doit couvrir tout ce qui est monté ensuite.
  .use(errorHandler)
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
          { name: 'Content', description: 'Définitions de blocs et administration des pages' },
          { name: 'Pages', description: 'Lecture publique des pages publiées' },
          { name: 'Identity', description: 'Identité du site et entité légale' },
          { name: 'Media', description: 'Médiathèque : fichiers et dossiers' },
          { name: 'Assets', description: 'Livraison publique des fichiers' },
          { name: 'Dashboard', description: 'Accueil de l’administration : le site en un coup d’œil' },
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
  .use(apiKeyRoutes)
  .use(definitionRoutes)
  .use(pageAdminRoutes)
  .use(pagePublicRoutesOfPrisme)
  .use(identityRoutes)
  .use(mediaModuleRoutes)
  .use(referenceRoutes)
  .use(dashboardRoutes);

export type App = typeof app;
