import { createFaults } from '@repo/shared';
import type { CommerceFault, EchoppeRank, EchoppeResource } from './fault-resources';

// Les constructeurs de fautes d'Échoppe (ADR-0050, ADR-0070).
//
// C'est ici que le vocabulaire se FERME, et la fermeture tient en une ligne : la fabrique du socle
// est instanciée sur `EchoppeResource` et `EchoppeRank`. En entrée, une faute de frappe échoue à la
// compilation ; en sortie, ce qui lit une faute énumère ses ressources au lieu de recevoir une
// chaîne ouverte. Le socle n'a pas eu à connaître le commerce pour autant.
//
// Les vingt-sept constructeurs de la forme viennent du socle, où ils appartiennent : aucun ne nomme
// quoi que ce soit d'Échoppe. Ce fichier ne garde que les DEUX que le commerce ajoute, et il les
// garde ici parce que le socle ne les connaît pas — c'est la composition d'ADR-0070 §1, appliquée
// aux constructeurs comme elle l'est aux codes.

const shared = createFaults<EchoppeResource, EchoppeRank>();

/** Le membre de commerce que ce constructeur bâtit — même précision que ceux du socle. */
type CommerceFaultOf<C extends CommerceFault['code']> = Extract<CommerceFault, { code: C }>;

/** `variant` identifie la ligne de catalogue, jamais son libellé — donnée marchande. */
const insufficientStock = (
  variant: string,
  available: number,
  requested: number,
): CommerceFaultOf<'insufficient_stock'> => ({
  code: 'insufficient_stock',
  variant,
  available,
  requested,
});

/** `field` est l'identifiant du champ ; son libellé appartient au marchand et ne voyage pas. */
const personalizationRejected = (
  field: string,
  reason: 'unknown' | 'required' | 'too_long',
): CommerceFaultOf<'personalization_rejected'> => ({
  code: 'personalization_rejected',
  field,
  reason,
});

/**
 * Le catalogue d'Échoppe : la forme du socle, plus son commerce.
 *
 * Un objet et non des exports nommés, parce que la fabrique en rend un — et parce que rien ne
 * consomme un constructeur nommément : les 258 sites d'appel passent tous par `faults.xxx`, ce que
 * `export * as faults` leur donnait déjà. Le déplacement ne se voit pas d'un site d'appel.
 */
export const faults = { ...shared, insufficientStock, personalizationRejected };
