import { describe, expect, test } from 'bun:test';
import { inspectUpload } from './inspect';

const fromBase64 = (value: string) => Uint8Array.from(Buffer.from(value, 'base64'));
const text = (value: string) => new TextEncoder().encode(value);

const PNG = fromBase64(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
);
const GIF = fromBase64('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7');
const JPEG = fromBase64(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
);
const WEBP = fromBase64('UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==');

// Un AVIF minimal : ftyp, puis meta > iprp > ipco > ispe (7 × 5). Assez pour que l'en-tête parle.
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const ascii = (value: string) => [...value].map((char) => char.charCodeAt(0));
const box = (type: string, payload: number[]) => [...u32(8 + payload.length), ...ascii(type), ...payload];
const AVIF = Uint8Array.from([
  ...box('ftyp', [...ascii('avif'), 0, 0, 0, 0, ...ascii('avif')]),
  ...box('meta', [0, 0, 0, 0, ...box('iprp', box('ipco', box('ispe', [0, 0, 0, 0, ...u32(7), ...u32(5)])))]),
]);

describe('inspectUpload — ce qui est accepté', () => {
  test.each([
    ['PNG', PNG, 'image/png', 'png', 1, 1],
    ['GIF', GIF, 'image/gif', 'gif', 1, 1],
    ['JPEG', JPEG, 'image/jpeg', 'jpg', 1, 1],
    ['WebP', WEBP, 'image/webp', 'webp', 1, 1],
    ['AVIF', AVIF, 'image/avif', 'avif', 7, 5],
  ])('reconnaît un %s et lit ses dimensions', (_name, bytes, mimeType, extension, width, height) => {
    expect(inspectUpload(bytes)).toEqual({ mimeType, extension, width, height });
  });

  test('reconnaît un PDF, sans dimensions', () => {
    expect(inspectUpload(text('%PDF-1.7\n%âãÏÓ\n'))).toEqual({
      mimeType: 'application/pdf',
      extension: 'pdf',
      width: null,
      height: null,
    });
  });
});

describe('inspectUpload — ce qui est refusé', () => {
  test('refuse le SVG, que la bibliothèque sait pourtant lire : il peut porter du script', () => {
    const svg = text('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>');
    expect(inspectUpload(svg)).toBeNull();
  });

  test('refuse du HTML, quel que soit le nom ou le type annoncé', () => {
    expect(inspectUpload(text('<html><script>alert(1)</script></html>'))).toBeNull();
  });

  test('refuse un texte quelconque, un fichier vide, des octets au hasard', () => {
    expect(inspectUpload(text('bonjour'))).toBeNull();
    expect(inspectUpload(new Uint8Array())).toBeNull();
    expect(inspectUpload(Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8]))).toBeNull();
  });

  test('refuse un PDF dont la signature n’est pas en tête', () => {
    expect(inspectUpload(text('<html>%PDF-1.7'))).toBeNull();
  });

  test('refuse un fichier tronqué avant la fin de son en-tête', () => {
    expect(inspectUpload(PNG.slice(0, 12))).toBeNull();
  });
});
