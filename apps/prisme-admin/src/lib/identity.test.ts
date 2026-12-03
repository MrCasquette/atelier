import { describe, expect, test } from 'bun:test';
import {
  draftFromIdentity,
  emptyIdentityDraft,
  type IdentityRead,
  LEGAL_FIELDS,
  type LegalField,
  SITE_FIELDS,
  siteHref,
  snapshotOfIdentity,
  toIdentityBody,
  validateIdentity,
} from './identity';

function emptyLegalRead(): Record<LegalField, string | null> {
  return {
    name: null,
    legalForm: null,
    siren: null,
    siret: null,
    tvaIntra: null,
    rcsCity: null,
    shareCapital: null,
    street: null,
    street2: null,
    postalCode: null,
    city: null,
    country: null,
  };
}

const nothing: IdentityRead = { site: null, legal: null };

const stored: IdentityRead = {
  site: {
    name: 'Atelier',
    logo: '11111111-1111-4111-8111-111111111111',
    url: 'https://atelier.example',
    description: null,
    publicEmail: 'contact@atelier.example',
    publicPhone: null,
    publisherName: 'Jeanne Martin',
    hostName: null,
    hostAddress: null,
    hostPhone: null,
  },
  legal: {
    name: 'Jeanne Martin',
    legalForm: null,
    siren: null,
    siret: null,
    tvaIntra: null,
    rcsCity: null,
    shareCapital: null,
    street: '1 rue du Four',
    street2: null,
    postalCode: '75001',
    city: 'Paris',
    country: null,
  },
};

describe('draftFromIdentity', () => {
  test('part d’un formulaire vide quand rien n’est enregistré', () => {
    expect(draftFromIdentity(nothing)).toEqual(emptyIdentityDraft());
  });

  test('écrit un champ vide du serveur en chaîne vide', () => {
    const draft = draftFromIdentity(stored);
    expect(draft.site.description).toBe('');
    expect(draft.legal.siren).toBe('');
    expect(draft.site.name).toBe('Atelier');
  });

  test('coche l’entité légale seulement si elle existe', () => {
    expect(draftFromIdentity(nothing).hasLegal).toBe(false);
    expect(draftFromIdentity(stored).hasLegal).toBe(true);
  });

  test('reprend le logo enregistré', () => {
    expect(draftFromIdentity(stored).logo).toBe('11111111-1111-4111-8111-111111111111');
  });
});

describe('toIdentityBody', () => {
  test('rend le vide du site en null, et retire les blancs', () => {
    const draft = draftFromIdentity(stored);
    draft.site.name = '  Atelier  ';
    draft.site.url = '   ';
    const body = toIdentityBody(draft);
    expect(body.site.name).toBe('Atelier');
    expect(body.site.url).toBeNull();
    expect(body.site.description).toBeNull();
  });

  test('n’envoie aucune clé pour un champ vide de l’entité légale', () => {
    const body = toIdentityBody(draftFromIdentity(stored));
    expect(body.legal).toEqual({
      name: 'Jeanne Martin',
      street: '1 rue du Four',
      postalCode: '75001',
      city: 'Paris',
    });
  });

  test('demande la suppression de l’entité légale quand la case est décochée', () => {
    const draft = draftFromIdentity(stored);
    draft.hasLegal = false;
    expect(toIdentityBody(draft).legal).toBeNull();
  });

  test('envoie le logo du brouillon, ou null pour le retirer', () => {
    expect(toIdentityBody(draftFromIdentity(stored)).site.logo).toBe(stored.site?.logo ?? null);
    expect(toIdentityBody({ ...draftFromIdentity(stored), logo: null }).site.logo).toBeNull();
  });

  test('couvre tous les champs du site', () => {
    const body = toIdentityBody(draftFromIdentity(stored));
    for (const field of SITE_FIELDS) expect(field in body.site).toBe(true);
  });

  test('un aller-retour sans modification ne change rien', () => {
    const draft = draftFromIdentity(stored);
    const body = toIdentityBody(draft);
    // Le serveur rend `null` pour tout champ que le corps n'a pas porté.
    const legal = emptyLegalRead();
    for (const field of LEGAL_FIELDS) legal[field] = body.legal?.[field] ?? null;
    const back = draftFromIdentity({ site: body.site, legal: body.legal ? legal : null });
    expect(snapshotOfIdentity(back)).toBe(snapshotOfIdentity(draft));
  });
});

describe('validateIdentity', () => {
  test('exige un nom de site', () => {
    expect(validateIdentity(emptyIdentityDraft()).name).toBeDefined();
  });

  test('refuse un e-mail sans arobase, accepte le vide', () => {
    const draft = draftFromIdentity(stored);
    draft.site.publicEmail = 'contact.atelier.example';
    expect(validateIdentity(draft).publicEmail).toBeDefined();
    draft.site.publicEmail = '';
    expect(validateIdentity(draft)).toEqual({});
  });

  test('ne demande rien d’autre — Prisme n’impose aucune entité légale', () => {
    const draft = emptyIdentityDraft();
    draft.site.name = 'Atelier';
    draft.hasLegal = true;
    expect(validateIdentity(draft)).toEqual({});
  });
});

describe('siteHref', () => {
  test('garde une adresse http ou https', () => {
    expect(siteHref('https://atelier.example')).toBe('https://atelier.example');
    expect(siteHref('http://localhost:4321')).toBe('http://localhost:4321');
  });

  test('refuse ce qui ne serait pas un lien sûr', () => {
    expect(siteHref('javascript:alert(1)')).toBeNull();
    expect(siteHref('atelier.example')).toBeNull();
    expect(siteHref('')).toBeNull();
    expect(siteHref(null)).toBeNull();
  });
});
