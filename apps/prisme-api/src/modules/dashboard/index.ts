import { countMedia } from '@repo/assets/service';
import { readSiteIdentity } from '@repo/identity/service';
import { countPages, loadRegistry } from '@repo/pages';
import { Elysia, t } from 'elysia';
import { withAuthErrors } from '../../lib/response';
import { models } from '../../model';
import { checkPermission, permissionGuard } from '../auth/rbac';

// L'accueil de l'administration : de quoi situer le site d'un coup d'œil. Une route plutôt que
// quatre lectures de listes entières, et rien qu'elle ne sache compter sans charger les lignes.
//
// Gardée par `content:read` réservé à l'administration (le rôle Public lit le contenu pour le front).
// Le compte des médias suit son propre droit : qui ne lit pas la médiathèque reçoit `null`, pas un
// refus de tout l'accueil.

const dashboardSchema = t.Object({
  /** L'adresse publique du site, `null` tant qu'elle n'est pas renseignée. */
  siteUrl: t.Nullable(t.String()),
  counts: t.Object({
    pages: t.Number(),
    /** `null` : le droit de lire la médiathèque manque. */
    media: t.Nullable(t.Number()),
    /** Les types de blocs déclarés au registre — pas les sections posées dans les pages. */
    blocks: t.Number(),
    components: t.Number(),
  }),
});

export const dashboardRoutes = new Elysia({ prefix: '/dashboard', detail: { tags: ['Dashboard'] } })
  .use(models)
  .use(permissionGuard('content', 'read', { adminOnly: true }))
  .get(
    '/',
    async ({ principal }) => {
      const canReadMedia = checkPermission(principal, 'media', 'read').allowed;
      const [identity, pages, media, registry] = await Promise.all([
        readSiteIdentity(),
        countPages(),
        canReadMedia ? countMedia() : null,
        loadRegistry(),
      ]);

      return {
        siteUrl: identity.site?.url || null,
        counts: {
          pages,
          media,
          blocks: Object.keys(registry.sections).length,
          components: Object.keys(registry.components).length,
        },
      };
    },
    { permission: true, response: withAuthErrors({ 200: dashboardSchema }) },
  );
