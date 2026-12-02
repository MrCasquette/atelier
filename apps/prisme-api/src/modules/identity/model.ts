import {
  countrySchema,
  legalEntityFields,
  legalEntitySchema,
  siteInput,
  siteSchema,
} from '@repo/identity/http';
import { t } from 'elysia';

// Le contrat de l'identité du site côté Prisme (ADR-0040).
//
// La liste de champs est celle de `@repo/identity/http`, commune aux deux produits. Ce qui est propre
// à Prisme tient en une ligne : **aucune exigence**. Une entité légale peut être enregistrée vide ou
// partielle — un particulier n'a ni SIREN ni forme juridique, et un CMS n'a pas de facture à émettre.
// Échoppe, elle, rend obligatoires de quoi facturer ; et elle seule porte des réglages de facturation.

// `site` et `legal` valent null quand rien n'est enregistré : l'absence de ligne EST le signal.
export const identitySchema = t.Object({
  site: t.Nullable(siteSchema),
  legal: t.Nullable(legalEntitySchema),
});

export const identityBody = t.Object({
  site: siteInput,
  // `null` supprime l'entité légale ; absente, elle est laissée inchangée.
  legal: t.Optional(t.Nullable(t.Partial(legalEntityFields))),
});

export const identityModels = {
  Identity: identitySchema,
  CountryList: t.Array(countrySchema),
};
