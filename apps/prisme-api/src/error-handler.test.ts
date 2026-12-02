import { afterEach, describe, expect, it, spyOn } from 'bun:test';
import { Elysia, t } from 'elysia';
import { errorHandler } from './error-handler';

// Le comportement général du gestionnaire est prouvé avec le paquet qui le porte ; ici on prouve que
// Prisme le monte avec SA faute de validation, et que l'invariant d'ADR-0050 tient chez lui.

const SECRET = 'la clé de chiffrement est absente';

const probe = new Elysia()
  .use(errorHandler)
  .get('/boom', () => {
    throw new Error(SECRET);
  })
  .post('/typed', () => ({ ok: true }), { body: t.Object({ name: t.String({ minLength: 1 }) }) });

afterEach(() => {
  spyOn(console, 'error').mockRestore();
});

describe('le gestionnaire d’erreurs de Prisme', () => {
  it('ne laisse rien passer du message d’une exception, et rend un incident', async () => {
    spyOn(console, 'error').mockImplementation(() => {});

    const res = await probe.handle(new Request('http://localhost/boom'));
    const text = await res.text();

    expect(res.status).toBe(500);
    expect(text).not.toContain(SECRET);
    expect(text).toMatch(/"incident":"[0-9a-f-]{36}"/);
  });

  it('rend un corps refusé en 422 `validation_failed`, sans la prose du validateur', async () => {
    const res = await probe.handle(
      new Request('http://localhost/typed', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: '' }),
      }),
    );
    const body = await res.text();

    expect(res.status).toBe(422);
    expect(body).toContain('"code":"validation_failed"');
    expect(body).not.toContain('Expected');
  });
});
