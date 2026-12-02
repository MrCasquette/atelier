// L'adresse d'une page : ce qui suit le nom du site dans l'URL. Pur.

/** Lettres minuscules et chiffres, séparés par des tirets simples : `mentions-legales`. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Propose une adresse à partir d'un titre : sans accents, en minuscules, les séparateurs réduits à un
 * tiret. « Qui sommes-nous ? » devient `qui-sommes-nous`.
 */
export function slugify(title: string): string {
  return title
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function isValidSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug);
}
