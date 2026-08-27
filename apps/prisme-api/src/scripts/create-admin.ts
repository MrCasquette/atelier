import { bootstrapOwner } from '@repo/auth';

// Commande serveur d'amorçage du propriétaire (ADR-0057) :
//
//   docker compose exec -it api ./api admin:create
//   bun run --cwd apps/prisme-api admin:create
//
// Le déroulé vit dans `@repo/auth`. `/-/admin` n'est pas encore servi par Prisme — la surface
// d'administration viendra —, mais l'adresse est celle de l'espace réservé (ADR-0052) et ne
// changera pas.
await bootstrapOwner({ lastName: 'Prisme', adminPath: '/-/admin' });
