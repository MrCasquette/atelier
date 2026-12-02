import { imageSize } from 'image-size';

// Ce qu'un fichier EST, d'après son contenu — jamais d'après ce que le client en dit.
//
// Le nom et le type MIME d'un téléversement sont déclarés par celui qui l'envoie. Servir un fichier
// avec le type qu'il prétend avoir permet d'envoyer du HTML ou du SVG (qui peut porter du script) et
// de le faire exécuter depuis le domaine de l'API. On lit donc les premiers octets, et on ne retient
// que ce qu'on sait servir sans danger : des images raster et du PDF.
//
// Le SVG est reconnu par la bibliothèque, puis REFUSÉ ici : il n'est pas dans la table ci-dessous, et
// c'est cette table qui décide — pas la détection.
//
// Lire les dimensions ne retaille rien : c'est l'en-tête qui les porte (ADR-0021).

export type InspectedFile = {
  /** Le type MIME à servir — celui du contenu, pas celui que le client a annoncé. */
  readonly mimeType: string;
  /** L'extension du fichier sur disque. Elle vient d'ICI, jamais du nom envoyé. */
  readonly extension: string;
  readonly width: number | null;
  readonly height: number | null;
};

type Accepted = { readonly mimeType: string; readonly extension: string };

const IMAGES = new Map<string, Accepted>([
  ['jpg', { mimeType: 'image/jpeg', extension: 'jpg' }],
  ['png', { mimeType: 'image/png', extension: 'png' }],
  ['gif', { mimeType: 'image/gif', extension: 'gif' }],
  ['webp', { mimeType: 'image/webp', extension: 'webp' }],
  ['avif', { mimeType: 'image/avif', extension: 'avif' }],
]);

const PDF: Accepted = { mimeType: 'application/pdf', extension: 'pdf' };
const PDF_SIGNATURE = '%PDF-';

function isPdf(bytes: Uint8Array): boolean {
  if (bytes.length < PDF_SIGNATURE.length) return false;
  return PDF_SIGNATURE.split('').every((char, index) => bytes[index] === char.charCodeAt(0));
}

/** `null` quand le fichier n'est ni une image acceptée ni un PDF. */
export function inspectUpload(bytes: Uint8Array): InspectedFile | null {
  if (isPdf(bytes)) return { ...PDF, width: null, height: null };

  try {
    const { type, width, height } = imageSize(bytes);
    const accepted = type === undefined ? undefined : IMAGES.get(type);
    if (!accepted) return null;
    return { ...accepted, width: width ?? null, height: height ?? null };
  } catch {
    // La bibliothèque lève sur ce qu'elle ne reconnaît pas : ce n'est pas une panne, c'est le verdict.
    return null;
  }
}
