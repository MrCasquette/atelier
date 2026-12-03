// L'identité du site, entre ce que le serveur rend et ce que le formulaire édite.
//
// Le formulaire ne manipule que des chaînes : un champ vide est `''`, jamais `null`. C'est à
// l'aller et au retour qu'on traduit — le serveur dit `null` pour « rien », et attend `null` pour
// effacer un champ du site, mais n'attend AUCUNE clé pour un champ vide de l'entité légale.

export const SITE_FIELDS = [
  'name',
  'url',
  'description',
  'publicEmail',
  'publicPhone',
  'publisherName',
  'hostName',
  'hostAddress',
  'hostPhone',
] as const;

export const LEGAL_FIELDS = [
  'name',
  'legalForm',
  'siren',
  'siret',
  'tvaIntra',
  'rcsCity',
  'shareCapital',
  'street',
  'street2',
  'postalCode',
  'city',
  'country',
] as const;

export type SiteField = (typeof SITE_FIELDS)[number];
export type LegalField = (typeof LEGAL_FIELDS)[number];

export type SiteDraft = Record<SiteField, string>;
export type LegalDraft = Record<LegalField, string>;

export interface IdentityDraft {
  site: SiteDraft;
  /** L'identifiant du média du logo, `null` sans logo. */
  logo: string | null;
  /** Décoché puis enregistré, l'entité légale est supprimée. */
  hasLegal: boolean;
  legal: LegalDraft;
}

/** Ce que le serveur rend : `null` pour une ligne absente, `null` pour un champ vide. */
export interface IdentityRead {
  site: (Record<SiteField, string | null> & { logo: string | null }) | null;
  legal: Record<LegalField, string | null> | null;
}

export interface IdentityBody {
  site: Record<SiteField, string | null> & { name: string; logo: string | null };
  legal: Partial<Record<LegalField, string>> | null;
}

export type IdentityErrors = Partial<Record<'name' | 'publicEmail', string>>;

const orEmpty = (value: string | null | undefined): string => value ?? '';

export function emptyIdentityDraft(): IdentityDraft {
  return {
    site: {
      name: '',
      url: '',
      description: '',
      publicEmail: '',
      publicPhone: '',
      publisherName: '',
      hostName: '',
      hostAddress: '',
      hostPhone: '',
    },
    logo: null,
    hasLegal: false,
    legal: {
      name: '',
      legalForm: '',
      siren: '',
      siret: '',
      tvaIntra: '',
      rcsCity: '',
      shareCapital: '',
      street: '',
      street2: '',
      postalCode: '',
      city: '',
      country: '',
    },
  };
}

export function draftFromIdentity(identity: IdentityRead): IdentityDraft {
  const draft = emptyIdentityDraft();
  if (identity.site) {
    for (const field of SITE_FIELDS) draft.site[field] = orEmpty(identity.site[field]);
    draft.logo = identity.site.logo;
  }
  if (identity.legal) {
    draft.hasLegal = true;
    for (const field of LEGAL_FIELDS) draft.legal[field] = orEmpty(identity.legal[field]);
  }
  return draft;
}

/** Un « @ » entre deux morceaux : le serveur fait foi pour le reste, on ne refait pas son contrôle. */
const looksLikeEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+$/.test(value);

export function validateIdentity(draft: IdentityDraft): IdentityErrors {
  const errors: IdentityErrors = {};
  if (!draft.site.name.trim()) errors.name = 'Donnez un nom au site.';
  const email = draft.site.publicEmail.trim();
  if (email && !looksLikeEmail(email)) errors.publicEmail = 'Cette adresse e-mail ne semble pas valide.';
  return errors;
}

export function toIdentityBody(draft: IdentityDraft): IdentityBody {
  const text = (value: string): string | null => value.trim() || null;

  const legal: Partial<Record<LegalField, string>> = {};
  for (const field of LEGAL_FIELDS) {
    const value = draft.legal[field].trim();
    if (value) legal[field] = value;
  }

  return {
    site: {
      name: draft.site.name.trim(),
      logo: draft.logo,
      url: text(draft.site.url),
      description: text(draft.site.description),
      publicEmail: text(draft.site.publicEmail),
      publicPhone: text(draft.site.publicPhone),
      publisherName: text(draft.site.publisherName),
      hostName: text(draft.site.hostName),
      hostAddress: text(draft.site.hostAddress),
      hostPhone: text(draft.site.hostPhone),
    },
    legal: draft.hasLegal ? legal : null,
  };
}

/** Sert à savoir si le formulaire a bougé depuis le dernier état connu du serveur. */
export const snapshotOfIdentity = (draft: IdentityDraft): string => JSON.stringify(draft);

/**
 * L'adresse du site si elle peut devenir un lien : `http` ou `https` seulement. Le serveur ne valide
 * pas sa forme, et une valeur comme `javascript:…` exécuterait du script au clic.
 */
export function siteHref(url: string | null): string | null {
  if (!url) return null;
  try {
    const { protocol } = new URL(url);
    return protocol === 'http:' || protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}
