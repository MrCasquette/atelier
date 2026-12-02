import type { Components } from './compile';
import type { SerializedField } from './model';

// Ce qu'une donnée désigne hors d'elle-même — une image, une entité liée —, relevé d'après les
// champs qui la décrivent. Pur : le paquet ne sait pas ce qu'est un média ou une page, il dit
// seulement OÙ une valeur en désigne un, et de quelle sorte.

/** Un champ image ou lien rempli : le pointeur JSON qui le situe, l'identifiant qu'il porte. */
export type FieldLink =
  | { kind: 'image'; path: string; id: string }
  /** `to` est la cible que le champ déclare : `page`, ou une cible du produit. */
  | { kind: 'ref'; path: string; id: string; to: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Parcourt `data` en même temps que `fields`, et rend chaque champ image ou lien rempli.
 *
 * Suppose une donnée déjà validée contre ces champs : ce qui n'a pas la forme attendue est ignoré,
 * pas signalé — signaler est le rôle du validateur. Un composant que le registre ne connaît pas est
 * ignoré de même. La récursion suit la DONNÉE, qui est finie : un composant qui se contient ne peut
 * pas faire boucler le parcours.
 */
export function collectLinks(
  fields: readonly SerializedField[],
  components: Components,
  data: unknown,
  path = '',
): FieldLink[] {
  if (!isRecord(data)) return [];
  const found: FieldLink[] = [];

  for (const field of fields) {
    const value = data[field.name];
    const at = `${path}/${field.name}`;
    const filled = typeof value === 'string' && value !== '';
    switch (field.kind) {
      case 'image':
        if (filled) found.push({ kind: 'image', path: at, id: value });
        break;
      case 'ref':
        if (filled) found.push({ kind: 'ref', path: at, id: value, to: field.to });
        break;
      case 'component': {
        const inner = components[field.of]?.fields;
        if (inner) found.push(...collectLinks(inner, components, value, at));
        break;
      }
      case 'list': {
        const inner = components[field.of]?.fields;
        if (inner && Array.isArray(value)) {
          value.forEach((item, index) => found.push(...collectLinks(inner, components, item, `${at}/${index}`)));
        }
        break;
      }
      case 'repeater':
        if (Array.isArray(value)) {
          value.forEach((item, index) => found.push(...collectLinks(field.fields, components, item, `${at}/${index}`)));
        }
        break;
      default:
        break;
    }
  }

  return found;
}
