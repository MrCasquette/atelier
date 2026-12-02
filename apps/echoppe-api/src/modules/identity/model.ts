import {
  legalEntityFields,
  legalEntitySchema,
  siteInput,
  siteSchema,
} from '@repo/identity/http';
import { t } from 'elysia';

// Schémas d'entité du domaine identité — SOURCE UNIQUE (ADR-0040).
//
// `site` et `legalEntity` sont deux tables permissives partagées entre les produits ; c'est ICI que
// s'exprime l'exigence propre à Échoppe. La liste de champs est écrite UNE FOIS, les profils
// d'exigence en dérivent par t.Partial / t.Required / t.Composite.
//
// La liste de champs, elle, est extraite dans `@repo/identity/http` : Prisme est venu, c'était la
// deuxième occurrence. Il reste ici ce qui est propre à Échoppe — l'exigence de facturation et les
// réglages.

// Réglages de facturation — propres à Échoppe (ADR-0034), exposés sur la même surface tant qu'ils
// partagent le même écran.
export const storeSettingsSchema = t.Object({
  documentPrefix: t.String({ description: 'Préfixe des numéros de documents (ex. « REC »).' }),
  invoicePrefix: t.String({ description: 'Préfixe des numéros de factures (ex. « FA »).' }),
  taxExempt: t.Boolean({ description: 'Franchise de TVA (art. 293 B).' }),
});

// `legal` vaut null quand aucune entité légale n'est renseignée — l'absence de ligne EST le signal
// (ADR-0040), et le contrat le reflète.
export const identitySchema = t.Object({
  site: t.Nullable(siteSchema),
  legal: t.Nullable(legalEntitySchema),
  settings: storeSettingsSchema,
});

// ============================================
// PROFILS D'EXIGENCE
// ============================================

// Ce qu'une facture impose (ADR-0040). Échoppe refuse d'enregistrer une entité légale partielle ;
// `generateInvoice` reste le garde-fou pour le cas « aucune entité du tout ».
const SELLER_REQUIRED = ['name', 'street', 'postalCode', 'city'] as const;

export const legalEntityInput = t.Composite([
  t.Partial(legalEntityFields),
  t.Required(t.Pick(legalEntityFields, SELLER_REQUIRED)),
]);

export const identityBody = t.Object({
  site: siteInput,
  // `null` supprime l'entité légale ; absente, elle est laissée inchangée.
  legal: t.Optional(t.Nullable(legalEntityInput)),
  settings: t.Optional(
    t.Object({
      documentPrefix: t.Optional(t.String({ minLength: 1, maxLength: 10 })),
      invoicePrefix: t.Optional(t.String({ minLength: 1, maxLength: 10 })),
      taxExempt: t.Optional(t.Boolean()),
    }),
  ),
});

// Modèles nommés exposés dans le contrat (components.schemas).
export const identityModels = {
  Identity: identitySchema,
  Site: siteSchema,
  LegalEntity: legalEntitySchema,
};
