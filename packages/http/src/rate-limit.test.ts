import { describe, expect, it } from 'bun:test';
import { Elysia } from 'elysia';
import { limitRequests, resetRateLimits } from './rate-limit';

const surface = (name: string) => ({ name, duration: 60_000, max: 2, message: 'trop' });

// Deux surfaces aux seuils IDENTIQUES : Elysia dédoublonne les plugins de même signature, et c'est
// là que deux compteurs pourraient n'en faire qu'un.
function application(prefix: string) {
  const first = new Elysia().use(limitRequests(surface(`${prefix}:a`))).get('/a', () => 'a');
  const second = new Elysia().use(limitRequests(surface(`${prefix}:b`))).get('/b', () => 'b');
  return new Elysia()
    .use(first)
    .use(second)
    .get('/libre', () => 'libre');
}

const statuses = async (app: ReturnType<typeof application>, path: string, times: number) => {
  const seen: number[] = [];
  for (let i = 0; i < times; i++) {
    seen.push((await app.handle(new Request(`http://localhost${path}`))).status);
  }
  return seen;
};

describe('la limitation sans Redis', () => {
  it('limite, surface par surface, sans toucher au reste', async () => {
    const app = application('memoire');

    expect(await statuses(app, '/a', 3)).toEqual([200, 200, 429]);
    expect(await statuses(app, '/b', 3)).toEqual([200, 200, 429]);
    expect(await statuses(app, '/libre', 4)).toEqual([200, 200, 200, 200]);

    await resetRateLimits();
    expect(await statuses(app, '/a', 1)).toEqual([200]);
  });
});

describe('la limitation avec un Redis injoignable', () => {
  it('compte en mémoire sans faire attendre ni échouer', async () => {
    const previous = process.env.REDIS_URL;
    process.env.REDIS_URL = 'redis://127.0.0.1:1';
    try {
      const app = application('panne');
      const start = Date.now();

      expect(await statuses(app, '/a', 3)).toEqual([200, 200, 429]);
      expect(Date.now() - start).toBeLessThan(1_000);
    } finally {
      if (previous === undefined) delete process.env.REDIS_URL;
      else process.env.REDIS_URL = previous;
    }
  });
});
