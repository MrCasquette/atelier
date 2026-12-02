import type { ServerIssue } from './sections';

// La médiathèque, entre ce que le serveur rend et ce que l'écran montre. Pur.

// ── Dossiers ──────────────────────────────────────────────────────────────────────────────────

export interface FolderRow {
  id: string;
  parent: string | null;
  name: string;
}

export interface FolderNode extends FolderRow {
  /** Profondeur depuis la racine : 0 pour un dossier de premier niveau. */
  level: number;
  children: FolderNode[];
}

const byName = (a: FolderRow, b: FolderRow): number => a.name.localeCompare(b.name, 'fr');

/**
 * L'arbre des dossiers, trié par nom à chaque niveau.
 *
 * Un dossier dont le parent n'existe pas (ligne orpheline) n'est atteint par aucune branche : il est
 * rendu à la racine plutôt que perdu, parce que ses fichiers, eux, existent encore.
 */
export function buildFolderTree(rows: readonly FolderRow[]): FolderNode[] {
  const known = new Set(rows.map((row) => row.id));
  const childrenOf = (parent: string | null, level: number, seen: ReadonlySet<string>): FolderNode[] =>
    rows
      .filter((row) =>
        parent === null ? row.parent === null || !known.has(row.parent) : row.parent === parent,
      )
      // Une boucle (A dans B dans A) ne se rend pas : chaque dossier n'apparaît qu'une fois par branche.
      .filter((row) => !seen.has(row.id))
      .sort(byName)
      .map((row) => ({
        ...row,
        level,
        children: childrenOf(row.id, level + 1, new Set([...seen, row.id])),
      }));

  return childrenOf(null, 0, new Set());
}

/** Les dossiers à plat, dans l'ordre de l'arbre : sert aux listes de choix. */
export function flattenFolderTree(nodes: readonly FolderNode[]): FolderNode[] {
  return nodes.flatMap((node) => [node, ...flattenFolderTree(node.children)]);
}

/** Un dossier et tout ce qu'il contient, par identifiant. */
function subtreeIds(node: FolderNode): string[] {
  return [node.id, ...node.children.flatMap(subtreeIds)];
}

export interface FolderChoice {
  /** `''` désigne la racine : un `<select>` ne porte pas `null`. */
  value: string;
  label: string;
  disabled?: boolean;
}

const INDENT = ' ';

/**
 * Les choix d'un sélecteur de dossier, la racine en tête, l'arbre indenté.
 *
 * `exclude` retire un dossier ET ses descendants : déplacer un dossier dans l'un des siens le
 * détacherait de la racine, et la boucle ne se rendrait plus nulle part.
 */
export function folderChoices(tree: readonly FolderNode[], rootLabel: string, exclude?: string): FolderChoice[] {
  const excluded = new Set<string>();
  if (exclude !== undefined) {
    for (const node of flattenFolderTree(tree)) {
      if (node.id === exclude) for (const id of subtreeIds(node)) excluded.add(id);
    }
  }

  return [
    { value: '', label: rootLabel },
    ...flattenFolderTree(tree)
      .filter((node) => !excluded.has(node.id))
      .map((node) => ({ value: node.id, label: `${INDENT.repeat(node.level)}${node.name}` })),
  ];
}

/** Le chemin d'un dossier depuis la racine, pour dire où l'on est. Vide à la racine. */
export function folderPath(rows: readonly FolderRow[], id: string | null): FolderRow[] {
  const path: FolderRow[] = [];
  const byId = new Map(rows.map((row) => [row.id, row]));
  const seen = new Set<string>();
  let current = id === null ? undefined : byId.get(id);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    path.unshift(current);
    current = current.parent === null ? undefined : byId.get(current.parent);
  }
  return path;
}

// ── Fichiers ──────────────────────────────────────────────────────────────────────────────────

export const IMAGE_PREFIX = 'image/';
export const PDF_TYPE = 'application/pdf';

export const isImage = (mimeType: string): boolean => mimeType.startsWith(IMAGE_PREFIX);

/** Ce que le sélecteur de fichier propose d'abord : un indice, le serveur reste seul juge. */
export const ACCEPTED_IMAGE_TYPES = 'image/jpeg,image/png,image/gif,image/webp,image/avif';
export const ACCEPTED_TYPES = `${ACCEPTED_IMAGE_TYPES},${PDF_TYPE}`;

/** Tient à ce que le serveur accepte (`@repo/assets`) : un refus de taille doit pouvoir le citer. */
export const MAX_UPLOAD_MEGABYTES = 10;

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
}

/** Le nom lisible d'un fichier pour qui n'en voit pas l'aperçu. */
export function typeLabel(mimeType: string): string {
  if (mimeType === PDF_TYPE) return 'PDF';
  if (isImage(mimeType)) return `Image ${mimeType.slice(IMAGE_PREFIX.length).toUpperCase()}`;
  return mimeType;
}

/** Le texte alternatif d'une vignette : celui qu'on a écrit, à défaut le titre, à défaut le nom. */
export function altOf(item: { alt: string | null; title: string | null; filenameOriginal: string }): string {
  return item.alt || item.title || item.filenameOriginal;
}

// ── Refus d'un téléversement ──────────────────────────────────────────────────────────────────

/**
 * Dit, fichier par fichier, pourquoi le serveur a refusé le lot.
 *
 * Le pointeur est `/file` quand un seul fichier est parti, `/file/<n>` quand il y en avait
 * plusieurs : on retrouve ainsi LEQUEL, et on le nomme — « le fichier » ne dit pas lequel corriger.
 */
export function uploadRefusals(names: readonly string[], issues: readonly ServerIssue[]): string[] {
  const messages: string[] = [];
  for (const issue of issues) {
    const match = /^\/file(?:\/(\d+))?$/.exec(issue.path);
    if (!match) continue;
    const name = names[Number(match[1] ?? 0)] ?? 'Un fichier';
    if (issue.reason === 'too_large') {
      messages.push(`« ${name} » dépasse ${MAX_UPLOAD_MEGABYTES} Mo.`);
    } else if (issue.reason === 'type') {
      messages.push(`« ${name} » n’est pas d’un type accepté : une image (JPEG, PNG, GIF, WebP, AVIF) ou un PDF.`);
    } else {
      messages.push(`« ${name} » n’a pas pu être accepté.`);
    }
  }
  return messages;
}
