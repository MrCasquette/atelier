import type { AssetsResource } from '@repo/assets';
import type { AuthResource } from '@repo/auth';
import type { CommunicationResource } from '@repo/communication';
import type { EntitiesResource } from '@repo/entities';
import type { Fault } from '@repo/shared';
import type { IdentityResource } from '@repo/identity';
import type { MenusResource } from '@repo/menus';
import type { PagesResource } from '@repo/pages';
import type { ReferencesResource } from '@repo/references';

// Le vocabulaire de ressources de Prisme, tel qu'une faute le nomme (ADR-0050, ADR-0070).
//
// COMPOSITION, jamais héritage entre produits : ce fichier n'importe rien d'Échoppe, et ne le
// pourrait pas — `product-isolation` refuse la dépendance croisée, déclarée ou seulement importée.
// Les deux produits arrivent au même ensemble en composant les mêmes paquets, pas en se lisant.
//
// Ce vocabulaire est DISTINCT de `ProtectedResource` (RBAC, ADR-0038), pour la raison qu'ADR-0050
// donne : le RBAC dit « qu'est-ce que je protège » et reste grossier, une faute dit « de quoi je
// parle à l'utilisateur » et doit distinguer « Page introuvable » de « Menu introuvable ».

/**
 * Ce que Prisme nomme : les huit paquets partagés, et rien d'autre.
 *
 * C'est la totalité du socle. Prisme n'ajoute AUCUN vocabulaire propre, et cette absence est le
 * fait le plus important du fichier : elle mesure ce qu'ADR-0058 affirme — Échoppe est ce CMS plus
 * le commerce. Tout ce qu'Échoppe nomme en plus (`product`, `order`, `cart`…) est marchand.
 *
 * L'ensemble se lit donc comme la définition en creux du commerce, et il est GARDÉ : la garde de
 * compilation du schéma (`apps/prisme-api/src/lib/fault-schema.ts`) refuse qu'il dérive d'un côté
 * sans l'autre.
 */
export type PrismeResource =
  | AssetsResource
  | AuthResource
  | CommunicationResource
  | EntitiesResource
  | IdentityResource
  | MenusResource
  | PagesResource
  | ReferencesResource;

/**
 * L'échelle des rangs de Prisme — qui gouverne, et à quelle hauteur.
 *
 * `owner` est STRUCTUREL, pas un choix : il vaut `authority.kind === 'total'`, une forme
 * qu'`@repo/auth` déclare et qu'ADR-0057 amorce. Tout produit qui monte ce paquet l'a.
 *
 * `first_rank` est déclaré ici avant que Prisme ne le mesure, et c'est la seule anticipation de ce
 * fichier. Elle est assumée : le rang tient à une `key` de rôle immuable (ADR-0047, décision 4),
 * donc à une donnée que l'auth d'administration de Prisme posera au moment de naître — la tâche qui
 * précède celle-ci au backlog. La déclarer maintenant évite qu'un contrat publié change de forme au
 * premier écran d'administration.
 *
 * L'union est ADDITIVE. Un rang sur mesure s'y ajoutera sans que rien de ce qui lit n'ait à changer.
 */
export type PrismeRank =
  /** Le propriétaire de l'installation. `authority.kind === 'total'`, indépendant de tout rôle. */
  | 'owner'
  /** Le propriétaire, ou un rôle dont la `key` est du premier rang. */
  | 'first_rank';

/**
 * La faute que Prisme émet.
 *
 * Exactement la forme du socle, sans union supplémentaire : Prisme n'a pas de domaine hors du
 * contenu, donc aucun code propre à joindre. C'est le cas SIMPLE de la composition d'ADR-0070 §1 —
 * composer, ici, c'est n'ajouter rien, et le dire explicitement vaut mieux que de le sous-entendre.
 *
 * Le jour où un code naîtra du config-as-code — un déploiement refusé, une reprise impossible — il
 * s'unira ici, et le socle n'aura pas à le connaître.
 */
export type PrismeFault = Fault<PrismeResource, PrismeRank>;

/** Les codes que Prisme émet. Aujourd'hui ceux du socle, exactement. */
export type PrismeFaultCode = PrismeFault['code'];

/** Ce qu'une route de Prisme met dans un corps d'erreur. */
export type PrismeErrorResponse = { fault: PrismeFault; incident?: string };
