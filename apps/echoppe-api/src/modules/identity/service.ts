import { readStoreSettings, saveStoreSettings } from '@echoppe/core';
import { type LegalEntityInput as SharedLegalEntityInput, type SiteInput, listCountries as listAllCountries, readSiteIdentity, saveSiteIdentity } from '@repo/identity/service';

// Identité du site et entité légale (ADR-0040), côté Échoppe : le service du site et de l'entité est
// celui de `@repo/identity` — Prisme le partage —, ce fichier n'y ajoute que ce qui est propre au
// commerce : les réglages de facturation.
//
// Les types d'entrée sont écrits en TypeScript nu plutôt que dérivés de `identityBody` : ce dernier
// est le CONTRAT, il appartient au produit (ADR-0044, amendement du 2026-08-09). Les deux
// représentations doivent s'accorder, et c'est le compilateur qui le garantit.

export type { SiteInput };

/** Les quatre champs requis sont ce qu'une facture impose (ADR-0040). */
export type LegalEntityInput = SharedLegalEntityInput & {
  name: string;
  street: string;
  postalCode: string;
  city: string;
};

export type IdentityInput = {
  site: SiteInput;
  /** Absent → inchangé. `null` → supprimé. Sinon upsert. */
  legal?: LegalEntityInput | null;
  settings?: {
    documentPrefix?: string;
    invoicePrefix?: string;
    taxExempt?: boolean;
  };
};

export async function readIdentity() {
  const identity = await readSiteIdentity();
  const { documentPrefix, invoicePrefix, taxExempt } = await readStoreSettings();

  return { ...identity, settings: { documentPrefix, invoicePrefix, taxExempt } };
}

/** Liste complète des pays, pour les sélecteurs d'administration. */
export const listCountries = listAllCountries;

/** Upsert des deux tables et des réglages, puis relecture de l'état résultant. */
export async function saveIdentity(input: IdentityInput) {
  await saveSiteIdentity({ site: input.site, legal: input.legal });

  if (input.settings) {
    await saveStoreSettings({
      documentPrefix: input.settings.documentPrefix ?? 'REC',
      invoicePrefix: input.settings.invoicePrefix ?? 'FA',
      taxExempt: input.settings.taxExempt ?? false,
    });
  }

  return readIdentity();
}
