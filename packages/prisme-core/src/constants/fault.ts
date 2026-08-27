import { createFaults } from '@repo/shared';
import type { PrismeRank, PrismeResource } from './fault-resources';

// Les constructeurs de fautes de Prisme (ADR-0050, ADR-0070, ADR-0072).
//
// Une ligne, et c'est tout le propos : la fabrique du socle instanciée sur le vocabulaire de Prisme.
// En entrée, une faute de frappe échoue à la compilation ; en sortie, ce qui lit une faute énumère
// ses ressources au lieu de recevoir une chaîne ouverte.
//
// Rien n'est étalé par-dessus, parce que Prisme n'ajoute aucun code : il n'a pas de domaine hors du
// contenu. Un produit qui en aurait joindrait les siens ici, sans que le socle les connaisse.
//
// Aucun texte n'est produit ici. Chaque surface tient son catalogue `code → message`.

export const faults = createFaults<PrismeResource, PrismeRank>();
