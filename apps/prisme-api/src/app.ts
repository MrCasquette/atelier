import { openapi } from '@elysiajs/openapi';
import { Elysia } from 'elysia';
import { models } from './model';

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
// - **pas d'en-têtes de sécurité.** Le plugin d'Échoppe est product-agnostique et le dupliquer ici
//   créerait la deuxième occurrence — donc l'extraction vers un paquet partagé. C'est le bon
//   geste, mais c'est le sien, pas celui de ce lot.
// - **pas de CORS.** Il n'y a pas encore de front à autoriser, et une liste d'origines écrite
//   d'avance est une liste que personne ne vérifie.
export const app = new Elysia()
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
        tags: [{ name: 'General', description: 'Informations générales' }],
      },
    }),
  )
  .get('/', () => ({ name: 'Prisme API', version: '0.0.0' }), {
    detail: { tags: ['General'], summary: 'Informations API' },
  })
  .get('/-/health', () => ({ status: 'ok', timestamp: new Date().toISOString() }), {
    detail: { tags: ['General'], summary: 'Health check' },
  });

export type App = typeof app;
