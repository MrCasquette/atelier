/**
 * L'adresse du visiteur, lue au même endroit par la limitation, l'audit et les sessions (ADR-0077).
 *
 * `x-forwarded-for` se lit depuis la FIN : chaque intermédiaire y ajoute l'adresse qu'il a vue, et
 * tout ce qui précède vient du visiteur, qui écrit ce qu'il veut.
 */

interface AddressSource {
  requestIP(request: Request): { address: string } | null;
}

/** Nombre d'intermédiaires de confiance devant l'API. Une valeur illisible refuse le démarrage. */
export function trustedProxyHops(raw: string | undefined = process.env.TRUSTED_PROXY_HOPS): number {
  if (raw === undefined || raw === '') return 0;
  if (!/^\d+$/.test(raw)) {
    throw new Error(`TRUSTED_PROXY_HOPS : entier positif ou nul attendu, reçu « ${raw} ».`);
  }
  return Number(raw);
}

let undeclaredProxyReported = false;

export function clientAddress(
  request: Request,
  server: AddressSource | null | undefined,
): string | undefined {
  const hops = trustedProxyHops();
  const forwarded = request.headers.get('x-forwarded-for');

  if (forwarded && hops > 0) {
    const address = forwarded.split(',').at(-hops)?.trim();
    if (address) return address;
  }

  if (forwarded && hops === 0 && !undeclaredProxyReported) {
    undeclaredProxyReported = true;
    console.warn(
      '[Réseau] Une requête porte `x-forwarded-for` alors que TRUSTED_PROXY_HOPS vaut 0. ' +
        'Derrière un proxy, tous les visiteurs partagent son adresse, donc les mêmes limites.',
    );
  }

  return server?.requestIP(request)?.address;
}
