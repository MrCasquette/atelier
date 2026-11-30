import { type Context, DefaultContext, type Options, rateLimit } from 'elysia-rate-limit';
import Redis from 'ioredis';
import { clientAddress, trustedProxyHops } from './client-address';

/**
 * La limitation de débit (ADR-0077) : compteur en mémoire, Redis s'il est configuré, et retour à la
 * mémoire tant que Redis ne répond pas. Les surfaces, seuils et messages sont ceux du produit.
 */

export interface RateLimitSurface {
  /** Nomme le compteur, produit compris : deux surfaces ne partagent jamais le leur. */
  name: string;
  duration: number;
  max: number;
  message: string;
}

/** Au-delà, la requête ne l'attend plus et compte en mémoire. */
const REDIS_TIMEOUT_MS = 200;

// Atomique : une clé ne peut pas exister sans expiration, donc bloquer un visiteur sans fin.
const INCREMENT = `
local count = redis.call('INCR', KEYS[1])
local ttl = redis.call('PTTL', KEYS[1])
if ttl < 0 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
  ttl = tonumber(ARGV[1])
end
return { count, ttl }
`;

// `DECR` seul créerait la clé absente, sans expiration.
const DECREMENT = `
if redis.call('EXISTS', KEYS[1]) == 1 then redis.call('DECR', KEYS[1]) end
`;

class SharedStore {
  private readonly client: Redis;
  private degraded = false;

  constructor(url: string) {
    this.client = new Redis(url, {
      commandTimeout: REDIS_TIMEOUT_MS,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
    });
    // Sans écouteur, ioredis écrit chaque tentative de reconnexion. La panne se signale une fois,
    // par `attempt`.
    this.client.on('error', () => {});
  }

  /** `undefined` : Redis n'a pas répondu, à l'appelant de compter lui-même. */
  async attempt<T>(command: (client: Redis) => Promise<T>): Promise<T | undefined> {
    try {
      const result = await command(this.client);
      if (this.degraded) console.warn('[Limitation] Redis répond de nouveau.');
      this.degraded = false;
      return result;
    } catch (error) {
      if (!this.degraded) {
        console.warn('[Limitation] Redis injoignable, compteur en mémoire en attendant :', error);
      }
      this.degraded = true;
      return undefined;
    }
  }
}

let sharedStore: SharedStore | undefined;

function getSharedStore(): SharedStore | undefined {
  const url = process.env.REDIS_URL;
  if (!url) return undefined;
  sharedStore ??= new SharedStore(url);
  return sharedStore;
}

class SurfaceContext implements Context {
  private readonly memory = new DefaultContext();
  private duration = 60_000;

  constructor(
    private readonly prefix: string,
    private readonly shared: SharedStore | undefined,
  ) {}

  init(options: Omit<Options, 'context'>): void {
    this.memory.init(options);
    if (typeof options.duration === 'number') this.duration = options.duration;
  }

  async increment(key: string, duration = this.duration, requestTime = Date.now()) {
    const reply = await this.shared?.attempt((client) =>
      client.eval(INCREMENT, 1, this.prefix + key, duration),
    );

    if (Array.isArray(reply)) {
      const [count, ttl] = reply.map(Number);
      if (count !== undefined && ttl !== undefined) {
        const nextReset = new Date(requestTime + ttl);
        return { count, nextReset, start: nextReset.getTime() - duration };
      }
    }

    return this.memory.increment(key, duration, requestTime);
  }

  async decrement(key: string): Promise<void> {
    await this.memory.decrement(key);
    await this.shared?.attempt((client) => client.eval(DECREMENT, 1, this.prefix + key));
  }

  async reset(key?: string): Promise<void> {
    await this.memory.reset(key);
    await this.shared?.attempt(async (client) => {
      const keys = key ? [this.prefix + key] : await client.keys(`${this.prefix}*`);
      if (keys.length > 0) await client.del(...keys);
    });
  }

  kill(): void {
    this.memory.kill();
  }
}

const contexts: SurfaceContext[] = [];

/** Le plugin à monter sur l'instance qui porte la surface, et elle seule. */
export function limitRequests({ name, duration, max, message }: RateLimitSurface) {
  const context = new SurfaceContext(`rl:${name}:`, getSharedStore());
  contexts.push(context);

  return rateLimit({
    scoping: 'scoped',
    duration,
    max,
    context,
    generator: (request, server) => clientAddress(request, server) ?? 'unknown',
    errorResponse: new Response(JSON.stringify({ message }), {
      status: 429,
      headers: { 'Content-Type': 'application/json' },
    }),
  });
}

/** Remet tous les compteurs à zéro — pour les tests, qui frappent tous depuis la même adresse. */
export async function resetRateLimits(): Promise<void> {
  await Promise.all(contexts.map((context) => context.reset()));
}

/** Ce que l'API annonce au démarrage. */
export function describeRateLimit(): string {
  const store = process.env.REDIS_URL ? 'Redis' : 'mémoire de cette instance';
  return `[Limitation] Compteur : ${store} · proxys de confiance : ${trustedProxyHops()}`;
}
