import { and, asc, count, db, eq, ne } from '@repo/db';
import type { ValidationIssue } from '@repo/shared';
import { collectLinks, type FieldLink } from '@repo/fields';
import { loadRegistry, validateSectionData } from './definition-service';
import { PAGE_TARGET } from './reference';
import { page, section } from './schema';

// Logique du page builder — lecture front et administration —, sans rien savoir du transport.
// Les absences sont des `null`, les refus des issues typées (ADR-0044).

export type PageInput = {
  slug: string;
  title: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
  status?: 'draft' | 'published';
};

export type PagePatch = Partial<PageInput>;

export type SectionInput = {
  name?: string | null;
  type: string;
  data: unknown;
};

/** Sections d'une page, dans l'ordre d'affichage. */
export function loadSections(pageId: string) {
  return db
    .select({
      id: section.id,
      name: section.name,
      type: section.type,
      data: section.data,
      sort: section.sort,
    })
    .from(section)
    .where(eq(section.page, pageId))
    .orderBy(asc(section.sort));
}

// ============================================
// LECTURE PUBLIQUE
// ============================================

/** Aperçu des pages publiées — navigation, plan de site. */
export function listPublishedPages() {
  return db
    .select({ id: page.id, slug: page.slug, title: page.title })
    .from(page)
    .where(eq(page.status, 'published'))
    .orderBy(asc(page.title));
}

export async function findPublishedPageBySlug(slug: string) {
  const [pageRow] = await db
    .select()
    .from(page)
    .where(and(eq(page.slug, slug), eq(page.status, 'published')));

  if (!pageRow) return null;

  // La surface publique ne montre ni le nom interne du bloc ni son rang : l'ordre du tableau
  // porte déjà le second, et le premier ne sert qu'à l'administration.
  const sections = await db
    .select({ id: section.id, type: section.type, data: section.data })
    .from(section)
    .where(eq(section.page, pageRow.id))
    .orderBy(asc(section.sort));

  return {
    id: pageRow.id,
    slug: pageRow.slug,
    title: pageRow.title,
    seoTitle: pageRow.seoTitle,
    seoDescription: pageRow.seoDescription,
    status: pageRow.status,
    sections,
  };
}

// ============================================
// ADMINISTRATION
// ============================================

export function listPages() {
  return db.select().from(page).orderBy(asc(page.title));
}

/** Le nombre de pages, brouillons compris — ce que résume l'accueil de l'administration. */
export async function countPages(): Promise<number> {
  const [row] = await db.select({ total: count(page.id) }).from(page);
  return row?.total ?? 0;
}

export async function findPage(id: string) {
  const [pageRow] = await db.select().from(page).where(eq(page.id, id));
  if (!pageRow) return null;

  return { ...pageRow, sections: await loadSections(pageRow.id) };
}

/** Une page et ses sections — ce que rend `findPage` quand elle en trouve une. */
export type PageWithSections = NonNullable<Awaited<ReturnType<typeof findPage>>>;

export type CreatePageOutcome =
  | { outcome: 'created'; page: PageWithSections }
  /** Le slug identifie la page dans l'URL : il ne peut pas être partagé. */
  | { outcome: 'slug-taken' };

export async function createPage(input: PageInput): Promise<CreatePageOutcome> {
  const [existing] = await db.select({ id: page.id }).from(page).where(eq(page.slug, input.slug));
  if (existing) return { outcome: 'slug-taken' };

  const [created] = await db.insert(page).values(input).returning();
  return { outcome: 'created', page: { ...created, sections: [] } };
}

export async function updatePage(id: string, patch: PagePatch) {
  const [existing] = await db.select({ id: page.id }).from(page).where(eq(page.id, id));
  if (!existing) return null;

  const [updated] = await db
    .update(page)
    .set({ ...patch, dateUpdated: new Date() })
    .where(eq(page.id, id))
    .returning();

  return { ...updated, sections: await loadSections(id) };
}

export type ReplaceSectionsOutcome =
  | { outcome: 'replaced'; sections: Awaited<ReturnType<typeof loadSections>> }
  | { outcome: 'page-not-found' }
  /** Un bloc cite un type que le registre ne déclare pas : rien n'a pu être validé. */
  | { outcome: 'unknown-type' }
  /** Un ou plusieurs blocs ne satisfont pas la définition de leur type. */
  | { outcome: 'invalid'; issues: ValidationIssue[] };

/**
 * Rend, parmi les identifiants donnés, ceux qui désignent une image de la médiathèque.
 *
 * Fournie par le produit : le paquet ne connaît pas les médias. Appelée UNE fois par
 * enregistrement, avec tous les identifiants d'image de la page.
 */
export type ImageLookup = (ids: readonly string[]) => Promise<ReadonlySet<string>>;

/**
 * Rend, parmi les identifiants donnés, ceux qui désignent une entité existante de la cible `to`.
 *
 * Fournie par le produit, qui connaît ses cibles. Appelée une fois par cible présente dans la page.
 */
export type ReferenceLookup = (to: string, ids: readonly string[]) => Promise<ReadonlySet<string>>;

/** Ce que le produit sait vérifier de ce qu'un champ désigne. Une vérification absente n'a pas lieu. */
export type LinkChecks = {
  readonly knownImages?: ImageLookup;
  readonly knownReferences?: ReferenceLookup;
};

/** Les identifiants d'un groupe de liens que la vérification reconnaît. */
async function knownAmong(links: readonly FieldLink[], lookup: (ids: readonly string[]) => Promise<ReadonlySet<string>>) {
  return links.length === 0 ? new Set<string>() : lookup([...new Set(links.map((link) => link.id))]);
}

/**
 * Un champ image doit désigner une image de la médiathèque, un champ lien une entité existante de sa
 * cible. L'écran ne propose que celles-là ; ce contrôle vaut pour qui écrit par l'API sans lui.
 * Refus `not_allowed` : la valeur est hors de ce que le champ accepte.
 */
async function unknownLinks(blocks: readonly SectionInput[], checks: LinkChecks): Promise<ValidationIssue[]> {
  const { knownImages, knownReferences } = checks;
  if (!knownImages && !knownReferences) return [];

  const { components, sections } = await loadRegistry();
  const links = blocks.flatMap((block, index) =>
    collectLinks(sections[block.type]?.fields ?? [], components, block.data, `/${index}`),
  );

  const refused = new Set<string>();
  if (knownImages) {
    const images = links.filter((link) => link.kind === 'image');
    const known = await knownAmong(images, knownImages);
    for (const link of images) if (!known.has(link.id)) refused.add(link.path);
  }
  if (knownReferences) {
    const refs = links.filter((link) => link.kind === 'ref');
    for (const to of new Set(refs.map((link) => link.to))) {
      const ofTarget = refs.filter((link) => link.to === to);
      const known = await knownAmong(ofTarget, (ids) => knownReferences(to, ids));
      for (const link of ofTarget) if (!known.has(link.id)) refused.add(link.path);
    }
  }

  // Dans l'ordre de la page, pas dans celui des vérifications.
  return links.filter((link) => refused.has(link.path)).map(({ path }) => ({ path, reason: 'not_allowed' }));
}

/**
 * Remplace toutes les sections d'une page d'un bloc — façon « save de la dynamic zone » : plus
 * simple et atomique qu'un CRUD granulaire. L'ordre du tableau devient le rang.
 */
export async function replaceSections(
  pageId: string,
  blocks: SectionInput[],
  checks: LinkChecks = {},
): Promise<ReplaceSectionsOutcome> {
  const [existing] = await db.select({ id: page.id }).from(page).where(eq(page.id, pageId));
  if (!existing) return { outcome: 'page-not-found' };

  // Valide chaque bloc contre sa définition dans le registre (validateur générique P2b).
  //
  // Le rang du bloc PRÉFIXE le chemin — `/2/titre` — au lieu d'être rédigé devant la faute
  // (« bloc 2 « hero » : … »). C'est le même pointeur JSON que le corps soumis, donc une surface
  // peut désigner le champ fautif dans le formulaire ; une phrase ne le permettait pas. Le type du
  // bloc n'y est plus : l'appelant a soumis le tableau, il sait ce qu'il y a au rang 2.
  const issues: ValidationIssue[] = [];
  for (const [index, block] of blocks.entries()) {
    const result = await validateSectionData(block.type, block.data);
    if (result.ok) continue;
    if (result.reason === 'unknown_type') return { outcome: 'unknown-type' };
    issues.push(...result.issues.map((issue) => ({ ...issue, path: `/${index}${issue.path}` })));
  }
  if (issues.length > 0) return { outcome: 'invalid', issues };

  // Sans vérification fournie (Échoppe, pour l'instant), seule la forme de l'identifiant est contrôlée.
  const refused = await unknownLinks(blocks, checks);
  if (refused.length > 0) return { outcome: 'invalid', issues: refused };

  await db.transaction(async (tx) => {
    await tx.delete(section).where(eq(section.page, pageId));
    if (blocks.length > 0) {
      await tx.insert(section).values(
        blocks.map((block, index) => ({
          page: pageId,
          name: block.name ?? null,
          type: block.type,
          data: block.data,
          sort: index,
        })),
      );
    }
    await tx.update(page).set({ dateUpdated: new Date() }).where(eq(page.id, pageId));
  });

  return { outcome: 'replaced', sections: await loadSections(pageId) };
}

export type DeletePageOutcome =
  | { outcome: 'deleted' }
  | { outcome: 'not-found' }
  /** Un bloc d'une autre page la désigne : la supprimer laisserait ce lien orphelin. */
  | { outcome: 'in-use' };

export async function deletePage(id: string): Promise<DeletePageOutcome> {
  const [existing] = await db.select({ id: page.id }).from(page).where(eq(page.id, id));
  if (!existing) return { outcome: 'not-found' };

  // Ses propres liens vers elle-même partent avec elle : ils ne la retiennent pas.
  const links = await sectionLinks(id);
  if (links.some((link) => link.kind === 'ref' && link.to === PAGE_TARGET && link.id === id)) {
    return { outcome: 'in-use' };
  }

  await db.delete(page).where(eq(page.id, id)); // sections supprimées en cascade
  return { outcome: 'deleted' };
}

// ============================================
// USAGES
// ============================================

/**
 * Les liens que portent les blocs de toutes les pages, sauf ceux de `exceptPage`.
 *
 * Parcours en code, pas requête sur le JSON : un lien vit à toute profondeur (composant, liste,
 * répéteur), et seule la définition du bloc dit où — la requête devrait recopier la grammaire des
 * champs. À l'échelle d'un site, la table des sections se lit en entier.
 */
async function sectionLinks(exceptPage?: string): Promise<FieldLink[]> {
  const { components, sections } = await loadRegistry();
  const rows = await db
    .select({ type: section.type, data: section.data })
    .from(section)
    .where(exceptPage ? ne(section.page, exceptPage) : undefined);

  return rows.flatMap((row) => collectLinks(sections[row.type]?.fields ?? [], components, row.data));
}

/**
 * Rend, parmi les identifiants donnés, ceux qu'un champ image d'un bloc emploie. Le produit la
 * fournit à sa médiathèque, qui ne connaît pas les pages, pour refuser d'y supprimer ce qui sert.
 */
export async function imagesInUse(ids: readonly string[]): Promise<ReadonlySet<string>> {
  if (ids.length === 0) return new Set();
  const wanted = new Set(ids);
  const links = await sectionLinks();

  return new Set(links.filter((link) => link.kind === 'image' && wanted.has(link.id)).map((link) => link.id));
}
