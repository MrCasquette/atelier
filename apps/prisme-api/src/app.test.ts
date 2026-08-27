import { expect, test } from 'bun:test';
import { app } from './app';

// L'application PURE se teste sans CONNEXION ni port : c'est tout l'intérêt de la séparer du
// bootstrap. Elle a en revanche besoin des `--env-file` du produit (cf. `package.json`), parce que
// le barrel de `@repo/db` instancie son client à l'import et refuse une `DATABASE_URL` absente —
// il est atteint transitivement depuis `@repo/http`. Aucune requête n'est émise pour autant.
//
// Ces tests ne prouvent pas grand-chose du produit — ils prouvent que le squelette tient.

test("la racine annonce l'API", async () => {
  const response = await app.handle(new Request('http://localhost/'));
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ name: 'Prisme API' });
});

test('la sonde de santé vit dans l’espace réservé', async () => {
  const response = await app.handle(new Request('http://localhost/-/health'));
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ status: 'ok' });
});

test('les en-têtes de sécurité couvrent toute réponse', async () => {
  // Montés depuis `@repo/http` plutôt que recopiés : le plugin ne connaît que l'espace réservé
  // `/-/` (ADR-0052), donc aucun produit. Ce test est le témoin de l'extraction.
  const response = await app.handle(new Request('http://localhost/-/health'));

  expect(response.headers.get('X-Frame-Options')).toBe('DENY');
  expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
  expect(response.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'");
  // Hors production, HSTS ne doit PAS être posé — la branche conditionnelle est gardée aussi.
  expect(response.headers.get('Strict-Transport-Security')).toBeNull();
});
