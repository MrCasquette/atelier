import { describe, expect, it } from 'bun:test';
import { clientAddress, trustedProxyHops } from './client-address';

const server = { requestIP: () => ({ address: '10.0.0.1' }) };

function address(hops: string, forwarded: string): string | undefined {
  const previous = process.env.TRUSTED_PROXY_HOPS;
  process.env.TRUSTED_PROXY_HOPS = hops;
  try {
    const request = new Request('http://localhost/', {
      headers: { 'x-forwarded-for': forwarded },
    });
    return clientAddress(request, server);
  } finally {
    if (previous === undefined) delete process.env.TRUSTED_PROXY_HOPS;
    else process.env.TRUSTED_PROXY_HOPS = previous;
  }
}

describe('l’adresse du visiteur', () => {
  it('ignore les en-têtes sans proxy déclaré', () => {
    expect(address('0', '1.1.1.1')).toBe('10.0.0.1');
  });

  it('compte depuis la fin, là où le visiteur n’écrit pas', () => {
    expect(address('1', 'forgee, 2.2.2.2')).toBe('2.2.2.2');
    expect(address('2', 'forgee, 2.2.2.2, 3.3.3.3')).toBe('2.2.2.2');
  });

  it('revient à la connexion si la chaîne est trop courte', () => {
    expect(address('2', '2.2.2.2')).toBe('10.0.0.1');
  });

  it('refuse un réglage illisible', () => {
    expect(() => trustedProxyHops('oui')).toThrow('TRUSTED_PROXY_HOPS');
    expect(() => trustedProxyHops('-1')).toThrow('TRUSTED_PROXY_HOPS');
  });
});
