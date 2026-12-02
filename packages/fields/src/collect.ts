import type { Components } from './compile';
import type { SerializedField } from './model';

// Les images qu'une donnée désigne, relevées d'après les champs qui la décrivent. Pur : le paquet
// ne sait pas ce qu'est un média, il dit seulement OÙ une valeur en désigne un.

/** Un champ image et ce qu'il contient : le pointeur JSON qui le situe, l'identifiant qu'il porte. */
export interface ImageReference {
  path: string;
  id: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Parcourt `data` en même temps que `fields`, et rend chaque champ image rempli.
 *
 * Suppose une donnée déjà validée contre ces champs : ce qui n'a pas la forme attendue est ignoré,
 * pas signalé — signaler est le rôle du validateur. Un composant que le registre ne connaît pas est
 * ignoré de même. La récursion suit la DONNÉE, qui est finie : un composant qui se contient ne peut
 * pas faire boucler le parcours.
 */
export function collectImages(
  fields: readonly SerializedField[],
  components: Components,
  data: unknown,
  path = '',
): ImageReference[] {
  if (!isRecord(data)) return [];
  const found: ImageReference[] = [];

  for (const field of fields) {
    const value = data[field.name];
    const at = `${path}/${field.name}`;
    switch (field.kind) {
      case 'image':
        if (typeof value === 'string' && value !== '') found.push({ path: at, id: value });
        break;
      case 'component': {
        const inner = components[field.of]?.fields;
        if (inner) found.push(...collectImages(inner, components, value, at));
        break;
      }
      case 'list': {
        const inner = components[field.of]?.fields;
        if (inner && Array.isArray(value)) {
          value.forEach((item, index) => found.push(...collectImages(inner, components, item, `${at}/${index}`)));
        }
        break;
      }
      case 'repeater':
        if (Array.isArray(value)) {
          value.forEach((item, index) => found.push(...collectImages(field.fields, components, item, `${at}/${index}`)));
        }
        break;
      default:
        break;
    }
  }

  return found;
}
