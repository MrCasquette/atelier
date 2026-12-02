import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { db, inArray } from '@repo/db';
import { folder, media } from '@repo/assets';
import { migrate, type OwnerSession, requireDisposableDb, signInAsOwner } from './harness';

// La médiathèque de Prisme, sur un vrai serveur : le montage, et surtout ce que le téléversement
// REFUSE. Un fichier est examiné par son contenu — pas par le nom ni le type que le client annonce —
// et rien n'est écrit quand un lot contient un refus.

const EMAIL = 'test-media-probe@prisme.invalid';

let session: OwnerSession;
const createdMedia: string[] = [];
const createdFolders: string[] = [];

const fromBase64 = (value: string) => Uint8Array.from(Buffer.from(value, 'base64'));
const text = (value: string) => new TextEncoder().encode(value);

const PNG = fromBase64(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
);
const SVG = text('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>alert(1)</script></svg>');
const HTML = text('<html><script>alert(1)</script></html>');

type Sent = { name: string; type: string; bytes: Uint8Array };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function formOf(files: Sent[], extra: Record<string, string> = {}): FormData {
  const form = new FormData();
  for (const { name, type, bytes } of files) form.append('file', new File([bytes], name, { type }));
  for (const [key, value] of Object.entries(extra)) form.append(key, value);
  return form;
}

const upload = (files: Sent[], extra: Record<string, string> = {}, signedIn = true) =>
  fetch(`${session.baseUrl}/media/upload`, {
    method: 'POST',
    headers: signedIn ? { cookie: session.cookie } : {},
    body: formOf(files, extra),
  });

const call = (path: string, init: { method?: string; body?: unknown; signedIn?: boolean } = {}) =>
  fetch(`${session.baseUrl}${path}`, {
    method: init.method ?? 'GET',
    headers: {
      'content-type': 'application/json',
      ...(init.signedIn === false ? {} : { cookie: session.cookie }),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });

async function json(response: Response): Promise<Record<string, unknown>> {
  const body: unknown = await response.json();
  if (!isRecord(body)) throw new Error(`corps inattendu : ${JSON.stringify(body)}`);
  return body;
}

/** Téléverse un PNG valide et le range parmi ce que le test devra rendre. */
async function uploadPng(name = 'photo.png', extra: Record<string, string> = {}): Promise<Record<string, unknown>> {
  const response = await upload([{ name, type: 'image/png', bytes: PNG }], extra);
  expect(response.status).toBe(200);
  const item = await json(response);
  createdMedia.push(String(item.id));
  return item;
}

const count = async () => (await json(await call('/media?all=true'))).meta;

beforeAll(async () => {
  requireDisposableDb();
  await migrate();
  session = await signInAsOwner(EMAIL);
});

afterAll(async () => {
  if (createdMedia.length > 0) await db.delete(media).where(inArray(media.id, createdMedia));
  if (createdFolders.length > 0) await db.delete(folder).where(inArray(folder.id, createdFolders));
  await session?.stop();
});

describe('ce qu’un téléversement accepte', () => {
  it('reconnaît une image par son contenu et en lit les dimensions', async () => {
    const item = await uploadPng();
    expect(item).toMatchObject({ mimeType: 'image/png', width: 1, height: 1, filenameOriginal: 'photo.png' });
  });

  it('nomme le fichier sur disque d’après son contenu, pas d’après le nom envoyé', async () => {
    const response = await upload([{ name: 'rapport.html', type: 'text/html', bytes: PNG }]);
    expect(response.status).toBe(200);
    const item = await json(response);
    createdMedia.push(String(item.id));

    // Le client a annoncé du HTML ; c'est un PNG, et c'est ce que le serveur retient.
    expect(item.mimeType).toBe('image/png');
    expect(String(item.filenameDisk)).toMatch(/^[0-9a-f-]{36}\.png$/);
  });

  it('retire tout chemin du nom d’origine conservé', async () => {
    const item = await uploadPng('../../etc/passwd.png');
    expect(item.filenameOriginal).toBe('passwd.png');
  });

  it('range un fichier dans un dossier créé par son nom', async () => {
    const item = await uploadPng('rangee.png', { folderName: 'Sondes' });
    expect(item.folder).toEqual(expect.any(String));
    createdFolders.push(String(item.folder));
  });
});

describe('ce qu’un téléversement refuse', () => {
  it('refuse du HTML déguisé en image', async () => {
    const response = await upload([{ name: 'innocent.png', type: 'image/png', bytes: HTML }]);
    expect(response.status).toBe(422);
    const body = await json(response);
    expect(body.fault).toMatchObject({
      code: 'validation_failed',
      details: [{ path: '/file', reason: 'type' }],
    });
  });

  it('refuse un SVG, qui peut porter du script', async () => {
    const response = await upload([{ name: 'logo.svg', type: 'image/svg+xml', bytes: SVG }]);
    expect(response.status).toBe(422);
  });

  it('refuse un fichier au-delà de dix mégaoctets', async () => {
    const big = new Uint8Array(10 * 1024 * 1024 + 1);
    big.set(text('%PDF-1.7\n'));
    const response = await upload([{ name: 'lourd.pdf', type: 'application/pdf', bytes: big }]);
    expect(response.status).toBe(422);
    expect((await json(response)).fault).toMatchObject({ details: [{ reason: 'too_large' }] });
  });

  it('refuse tout le lot quand un seul fichier est refusé, et n’écrit rien', async () => {
    const before = await count();
    const response = await upload([
      { name: 'bon.png', type: 'image/png', bytes: PNG },
      { name: 'mauvais.png', type: 'image/png', bytes: HTML },
    ]);
    expect(response.status).toBe(422);
    // Le pointeur dit LEQUEL des fichiers est refusé.
    expect((await json(response)).fault).toMatchObject({ details: [{ path: '/file/1', reason: 'type' }] });
    expect(await count()).toEqual(before);
  });

  it('ne crée pas de dossier quand le lot est refusé', async () => {
    const response = await upload([{ name: 'x.png', type: 'image/png', bytes: HTML }], {
      folderName: 'Dossier-fantôme',
    });
    expect(response.status).toBe(422);
    const folders = await call('/media/folders');
    expect(JSON.stringify(await folders.json())).not.toContain('Dossier-fantôme');
  });

  it('refuse sans connexion', async () => {
    const response = await upload([{ name: 'a.png', type: 'image/png', bytes: PNG }], {}, false);
    expect(response.status).toBe(403);
    expect((await call('/media', { signedIn: false })).status).toBe(403);
  });
});

describe('la livraison publique', () => {
  it('sert le fichier sans connexion, avec le type de son contenu, sans sniffing ni script possible', async () => {
    const item = await uploadPng('publique.png');
    const response = await fetch(`${session.baseUrl}/assets/${String(item.id)}`);

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/png');
    // La politique vient du plugin de sécurité de l'application, pas de la route : elle couvre tout.
    expect(response.headers.get('content-security-policy')).toContain("default-src 'none'");
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(PNG);
  });

  it('rend introuvable un identifiant inconnu', async () => {
    const response = await fetch(`${session.baseUrl}/assets/00000000-0000-4000-8000-000000000000`);
    expect(response.status).toBe(404);
  });
});

describe('la gestion des fichiers', () => {
  it('modifie les métadonnées, et ne touche que ce qui est envoyé', async () => {
    const item = await uploadPng('meta.png');
    const response = await call(`/media/${String(item.id)}`, { method: 'PUT', body: { alt: 'Une sonde' } });
    expect(response.status).toBe(200);
    expect(await json(response)).toMatchObject({ alt: 'Une sonde', title: 'meta' });
  });

  it('filtre par type et par recherche, sans traiter % comme un motif', async () => {
    await uploadPng('recherche-100%.png');
    const images = await json(await call('/media?all=true&type=images&search=recherche-100%25'));
    expect(JSON.stringify(images)).toContain('recherche-100%.png');
    const none = await json(await call('/media?all=true&search=%25%25%25'));
    expect(JSON.stringify(none)).not.toContain('recherche-100%.png');
  });

  it('supprime la ligne ET le fichier sur disque', async () => {
    const item = await uploadPng('ephemere.png');
    const onDisk = join(String(process.env.UPLOAD_DIR), String(item.filenameDisk));
    expect(existsSync(onDisk)).toBe(true);

    const response = await call(`/media/${String(item.id)}`, { method: 'DELETE' });
    expect(response.status).toBe(200);
    expect(existsSync(onDisk)).toBe(false);
    expect((await call(`/media/${String(item.id)}`)).status).toBe(404);
  });

  it('rend 404 pour un média inconnu', async () => {
    const response = await call('/media/00000000-0000-4000-8000-000000000000');
    expect(response.status).toBe(404);
  });
});

describe('l’arborescence', () => {
  it('crée un dossier, y déplace un fichier, et le supprime : le fichier remonte', async () => {
    const created = await json(await call('/media/folders', { method: 'POST', body: { name: 'Sonde' } }));
    const folderId = String(created.id);
    createdFolders.push(folderId);

    const item = await uploadPng('deplace.png');
    const moved = await call('/media/batch/move', {
      method: 'PUT',
      body: { ids: [String(item.id)], folder: folderId },
    });
    expect(await json(moved)).toMatchObject({ count: 1 });
    expect(await json(await call(`/media/${String(item.id)}`))).toMatchObject({ folder: folderId });

    expect((await call(`/media/folders/${folderId}`, { method: 'DELETE' })).status).toBe(200);
    expect(await json(await call(`/media/${String(item.id)}`))).toMatchObject({ folder: null });
  });

  it('rend 404 pour un dossier inconnu', async () => {
    const response = await call('/media/folders/00000000-0000-4000-8000-000000000000', {
      method: 'PUT',
      body: { name: 'x' },
    });
    expect(response.status).toBe(404);
  });
});
