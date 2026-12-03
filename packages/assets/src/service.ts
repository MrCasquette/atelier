import { randomUUID } from 'node:crypto';
import { mkdir, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { and, asc, count, db, desc, eq, inArray, isNull, like, or, type SQL } from '@repo/db';
import { inspectUpload } from './inspect';
import { folder, media } from './schema';

// La logique de la médiathèque : fichiers, arborescence, disque. Sans rien savoir du transport — une
// absence est un `null` de retour, pas un 404 (ADR-0044).
//
// Point d'entrée à part (`@repo/assets/service`), comme `@repo/identity/service` : le barrel n'exporte
// que des tables, et les cœurs l'incluent dans leurs migrations sans avoir besoin de `@repo/db`.
//
// Un fichier téléversé est examiné AVANT toute écriture : son type vient de son contenu, jamais de ce
// que le client en dit, et son nom sur disque ne dérive pas du nom qu'il a envoyé (`inspect.ts`).

export type Media = typeof media.$inferSelect;
export type Folder = typeof folder.$inferSelect;

/** Dix mégaoctets : largement assez pour des photos de site et des PDF courants. */
export const DEFAULT_MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export type MediaListFilters = {
  folder?: string;
  search?: string;
  sort?: string;
  order?: string;
  /** `'true'` ignore le filtre de dossier et liste toute la médiathèque à plat. */
  all?: string;
  type?: string;
};

/** Pourquoi un fichier est refusé : ce n'est pas un type accepté, ou il dépasse la taille permise. */
export type UploadRejection = { index: number; reason: 'type' | 'too_large' };

export type UploadOutcome =
  | { outcome: 'uploaded'; items: Media[] }
  /** Rien n'a été écrit : un lot est accepté en entier ou refusé en entier. */
  | { outcome: 'rejected'; rejections: UploadRejection[] };

export type MediaMetadata = {
  title?: string;
  description?: string | null;
  alt?: string | null;
  folder?: string | null;
};

export type AssetLookup =
  | { outcome: 'found'; file: ReturnType<typeof Bun.file>; mimeType: string }
  /** Aucune ligne pour cet identifiant. */
  | { outcome: 'media-not-found' }
  /** La ligne existe mais le fichier a disparu du disque — les deux 404 ne disent pas la même chose. */
  | { outcome: 'file-missing' };

/** Les familles de types MIME que l'administration propose au filtrage. */
const DOCUMENT_MIME_PATTERNS = ['application/pdf'] as const;

/** Échappe `%`, `_` et `\` : une recherche est du texte, pas un motif. */
function literalPattern(search: string): string {
  return `%${search.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

function buildMediaFilter(filters: MediaListFilters): SQL | undefined {
  const conditions: SQL[] = [];

  if (filters.all !== 'true') {
    conditions.push(filters.folder ? eq(media.folder, filters.folder) : isNull(media.folder));
  }

  if (filters.search) {
    const pattern = literalPattern(filters.search);
    const searchCondition = or(like(media.title, pattern), like(media.filenameOriginal, pattern));
    if (searchCondition) conditions.push(searchCondition);
  }

  if (filters.type && filters.type !== 'all') {
    if (filters.type === 'images') {
      conditions.push(like(media.mimeType, 'image/%'));
    } else if (filters.type === 'pdf' || filters.type === 'documents') {
      const documents = or(...DOCUMENT_MIME_PATTERNS.map((mime) => eq(media.mimeType, mime)));
      if (documents) conditions.push(documents);
    }
  }

  return conditions.length > 0 ? and(...conditions) : undefined;
}

/**
 * Le nom d'origine tel qu'on le CONSERVE, à titre d'information : sans chemin, sans caractère de
 * contrôle, borné. Il ne sert jamais à nommer un fichier sur disque.
 */
function displayName(raw: string): string {
  const base = raw.split(/[\\/]/).pop() ?? '';
  // Les caractères de contrôle sont exactement ce qu'on veut retirer : le motif les cible à dessein.
  // eslint-disable-next-line no-control-regex
  const clean = base.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  return (clean || 'fichier').slice(0, 255);
}

export type MediaStoreOptions = {
  /** Où vivent les fichiers (ADR-0056). Créé au besoin. */
  dir: string;
  maxBytes?: number;
};

/**
 * La médiathèque d'un produit : un dossier sur disque, et ce que la base en dit.
 *
 * Un acteur, pas une donnée : il tient un dossier et une limite, d'où une fabrique. Les opérations
 * qui ne touchent que la base (l'arborescence) restent des fonctions libres.
 */
export function createMediaStore({ dir, maxBytes = DEFAULT_MAX_UPLOAD_BYTES }: MediaStoreOptions) {
  const ready = mkdir(dir, { recursive: true });

  async function list(filters: MediaListFilters, limit: number, offset: number) {
    const whereClause = buildMediaFilter(filters);

    const sortField =
      filters.sort === 'name'
        ? media.filenameOriginal
        : filters.sort === 'size'
          ? media.size
          : media.dateCreated;
    const sortOrder = filters.order === 'asc' ? asc(sortField) : desc(sortField);

    const [items, [counted]] = await Promise.all([
      db.select().from(media).where(whereClause).orderBy(sortOrder).limit(limit).offset(offset),
      db.select({ total: count(media.id) }).from(media).where(whereClause),
    ]);

    return { items, total: counted?.total ?? 0 };
  }

  async function find(id: string): Promise<Media | null> {
    const [item] = await db.select().from(media).where(eq(media.id, id));
    return item ?? null;
  }

  /** Retrouve un dossier par son nom, ou le crée. Sert au téléversement par nom de dossier. */
  async function resolveFolderByName(name: string): Promise<string> {
    const [existing] = await db.select({ id: folder.id }).from(folder).where(eq(folder.name, name));
    if (existing) return existing.id;

    const [created] = await db.insert(folder).values({ name }).returning({ id: folder.id });
    if (!created) throw new Error('Le dossier n’a pas pu être créé.');
    return created.id;
  }

  /**
   * Examine, puis écrit. Tout le lot est vérifié avant le moindre octet écrit — et avant la création
   * d'un dossier par nom : un refus ne laisse aucune trace.
   */
  async function upload(
    files: File[],
    target: { folder?: string | null; folderName?: string },
  ): Promise<UploadOutcome> {
    const rejections: UploadRejection[] = [];
    const accepted: { file: File; bytes: Uint8Array; inspected: NonNullable<ReturnType<typeof inspectUpload>> }[] = [];

    for (const [index, file] of files.entries()) {
      if (file.size > maxBytes) {
        rejections.push({ index, reason: 'too_large' });
        continue;
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      const inspected = inspectUpload(bytes);
      if (!inspected) {
        rejections.push({ index, reason: 'type' });
        continue;
      }
      accepted.push({ file, bytes, inspected });
    }

    if (rejections.length > 0) return { outcome: 'rejected', rejections };

    await ready;
    let folderId = target.folder || null;
    if (target.folderName && !folderId) folderId = await resolveFolderByName(target.folderName);

    const items: Media[] = [];
    for (const { file, bytes, inspected } of accepted) {
      const filenameDisk = `${randomUUID()}.${inspected.extension}`;
      await Bun.write(join(dir, filenameDisk), bytes);

      try {
        const name = displayName(file.name);
        const [row] = await db
          .insert(media)
          .values({
            folder: folderId,
            filenameDisk,
            filenameOriginal: name,
            title: name.replace(/\.[^/.]+$/, ''),
            mimeType: inspected.mimeType,
            size: bytes.byteLength,
            width: inspected.width,
            height: inspected.height,
          })
          .returning();
        if (!row) throw new Error('Le média n’a pas pu être enregistré.');
        items.push(row);
      } catch (error) {
        // La ligne n'existe pas : le fichier écrit ne serait référencé par personne.
        await removeFromDisk(filenameDisk);
        throw error;
      }
    }

    return { outcome: 'uploaded', items };
  }

  async function updateMetadata(id: string, metadata: MediaMetadata): Promise<Media | null> {
    // Seules les clés réellement soumises sont écrites : `undefined` veut dire « ne touche pas »,
    // là où `null` veut dire « efface ».
    const changes: Partial<Pick<Media, 'title' | 'description' | 'alt' | 'folder'>> = {};
    if (metadata.title !== undefined) changes.title = metadata.title;
    if (metadata.description !== undefined) changes.description = metadata.description;
    if (metadata.alt !== undefined) changes.alt = metadata.alt;
    if (metadata.folder !== undefined) changes.folder = metadata.folder;

    if (Object.keys(changes).length === 0) return find(id);

    const [updated] = await db.update(media).set(changes).where(eq(media.id, id)).returning();
    return updated ?? null;
  }

  async function moveBatch(ids: string[], folderId: string | null): Promise<string[]> {
    const moved: string[] = [];
    for (const id of ids) {
      const [updated] = await db
        .update(media)
        .set({ folder: folderId })
        .where(eq(media.id, id))
        .returning({ id: media.id });
      if (updated) moved.push(id);
    }
    return moved;
  }

  /** Supprime le fichier du disque. Disque et base peuvent diverger : c'est la base qui fait foi. */
  async function removeFromDisk(filenameDisk: string): Promise<void> {
    try {
      await unlink(join(dir, filenameDisk));
    } catch {
      // Le fichier peut avoir déjà disparu du disque — la ligne, elle, doit partir.
    }
  }

  async function remove(id: string): Promise<Media | null> {
    const item = await find(id);
    if (!item) return null;

    await removeFromDisk(item.filenameDisk);
    await db.delete(media).where(eq(media.id, id));
    return item;
  }

  async function removeBatch(ids: string[]): Promise<string[]> {
    const deleted: string[] = [];
    for (const id of ids) {
      if (await remove(id)) deleted.push(id);
    }
    return deleted;
  }

  async function readAsset(id: string): Promise<AssetLookup> {
    const item = await find(id);
    if (!item) return { outcome: 'media-not-found' };

    const file = Bun.file(join(dir, item.filenameDisk));
    if (!(await file.exists())) return { outcome: 'file-missing' };

    return { outcome: 'found', file, mimeType: item.mimeType };
  }

  return { list, find, upload, updateMetadata, moveBatch, remove, removeBatch, readAsset };
}

export type MediaStore = ReturnType<typeof createMediaStore>;

/**
 * Parmi ces identifiants, ceux qui désignent une image de la médiathèque.
 *
 * Le type est celui que l'envoi a lu dans le CONTENU du fichier, jamais celui annoncé par le client :
 * il est fiable sans relire le fichier. Une requête, quel que soit le nombre d'identifiants.
 */
export async function imageIdsAmong(ids: readonly string[]): Promise<ReadonlySet<string>> {
  if (ids.length === 0) return new Set();
  const rows = await db
    .select({ id: media.id })
    .from(media)
    .where(and(inArray(media.id, [...ids]), like(media.mimeType, 'image/%')));
  return new Set(rows.map((row) => row.id));
}

/** Le nombre de fichiers de la médiathèque, tous dossiers confondus. */
export async function countMedia(): Promise<number> {
  const [row] = await db.select({ total: count(media.id) }).from(media);
  return row?.total ?? 0;
}

// ============================================
// ARBORESCENCE
// ============================================

export function listFolders(): Promise<Folder[]> {
  return db.select().from(folder).orderBy(asc(folder.name));
}

export async function createFolder(input: { name: string; parent?: string | null }): Promise<Folder> {
  const [created] = await db
    .insert(folder)
    .values({ name: input.name, parent: input.parent || null })
    .returning();
  if (!created) throw new Error('Le dossier n’a pas pu être créé.');
  return created;
}

export async function updateFolder(
  id: string,
  input: { name: string; parent?: string | null },
): Promise<Folder | null> {
  const [updated] = await db
    .update(folder)
    .set({ name: input.name, parent: input.parent || null })
    .where(eq(folder.id, id))
    .returning();
  return updated ?? null;
}

/** Supprime un dossier ; ses enfants — dossiers comme médias — remontent au parent. */
export async function deleteFolder(id: string): Promise<Folder | null> {
  const [current] = await db.select().from(folder).where(eq(folder.id, id));

  if (current) {
    await db.update(folder).set({ parent: current.parent }).where(eq(folder.parent, id));
    await db.update(media).set({ folder: current.parent }).where(eq(media.folder, id));
  }

  const [deleted] = await db.delete(folder).where(eq(folder.id, id)).returning();
  return deleted ?? null;
}
