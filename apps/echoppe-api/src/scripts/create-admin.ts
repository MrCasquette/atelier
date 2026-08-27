import { bootstrapOwner } from '@repo/auth';

// Commande serveur d'amorçage du propriétaire (ADR-0057) :
//
//   docker compose exec -it api ./api admin:create
//   bun run --cwd apps/echoppe-api admin:create
//
// Le déroulé vit dans `@repo/auth`, qui possède `user` et `role` — Prisme amorce le sien de la même
// façon. Ne reste ici que ce qui distingue les deux produits.
await bootstrapOwner({ lastName: 'Échoppe', adminPath: '/-/admin' });
