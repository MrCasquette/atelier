import { clientAddress } from '@repo/http';
import { listCountries, readSiteIdentity, saveSiteIdentity } from '@repo/identity/service';
import { Elysia } from 'elysia';
import { withAuthErrors, withReadErrors } from '../../lib/response';
import { models } from '../../model';
import { logAudit } from '../audit/service';
import { permissionGuard } from '../auth/rbac';
import { identityBody } from './model';

// Identité du site et entité légale (ADR-0040).
//
// Deux tables derrière une seule surface, parce qu'elles partagent un écran. Le service est celui de
// `@repo/identity` : Échoppe l'emploie aussi, et n'y ajoute que ses réglages de facturation.
//
// La lecture est PUBLIQUE, comme chez Échoppe : le directeur de publication et l'hébergeur sont des
// mentions que la loi impose d'afficher à tout visiteur, et un front doit pouvoir les lire sans clé.
//
// Contrat → ./model.ts

export const identityRoutes = new Elysia({ prefix: '/identity', detail: { tags: ['Identity'] } })
  .use(models)

  // GET /identity — public : identité du site et mentions légales
  .get('/', () => readSiteIdentity(), { response: withReadErrors({ 200: 'Identity' }) })

  // === ADMIN ROUTES ===
  .use(permissionGuard('identity', 'read'))

  // GET /identity/countries — liste complète des pays, pour les sélecteurs d'administration
  .get('/countries', () => listCountries(), {
    permission: true,
    response: withAuthErrors({ 200: 'CountryList' }),
  })

  .use(permissionGuard('identity', 'update'))

  // PUT /identity — crée ou met à jour (upsert)
  .put(
    '/',
    async ({ body, currentUser, request, server }) => {
      const result = await saveSiteIdentity(body);

      logAudit({
        userId: currentUser?.id,
        action: 'identity.update',
        entityType: 'identity',
        entityId: result.site?.id,
        data: { name: result.site?.name },
        ipAddress: clientAddress(request, server),
      });

      return result;
    },
    { permission: true, body: identityBody, response: withAuthErrors({ 200: 'Identity' }) },
  );
