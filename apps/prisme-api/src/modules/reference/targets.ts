import { pageReferenceTarget } from '@repo/pages';
import { createReferenceRegistry } from '@repo/references';

// Le registre de cibles référençables de PRISME (ADR-0032) : le socle sait qu'il existe des cibles,
// c'est ici qu'on dit lesquelles. Échoppe y ajoute `product`, `category`, `collection` ; Prisme n'a
// pas de commerce, et n'inscrit donc que ce qui sert un contenu.
//
// `page` est GÉNÉRIQUE : son descripteur est livré par `@repo/pages`, le paquet qui livre la table.
// On l'inscrit, on ne le réécrit pas. Un paquet ne s'inscrit jamais tout seul : le produit décide
// de ce que son registre contient. Les entités déclarées s'y ajouteront avec leur tranche.
export const references = createReferenceRegistry();

references.register(pageReferenceTarget());
