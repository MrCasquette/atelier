import type { InjectionKey } from 'vue';
import type { Registry } from '@/lib/blocks';

// Ce que l'éditeur de sections fournit à ses champs, sans le faire passer par chaque niveau :
// le registre (pour résoudre un composant par son nom) et les refus du serveur (par pointeur).
// `& symbol` : la clé est aussi un `symbol` pour le typage, de sorte qu'un test puisse s'en servir
// comme clé d'objet (`provide: { [registryKey]: … }`) sans assertion.
export const registryKey: InjectionKey<Registry> & symbol = Symbol('registry');
export const issuesKey: InjectionKey<Record<string, string>> & symbol = Symbol('section-issues');
