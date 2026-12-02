import { t } from 'elysia';

// Les schémas de contrat du site, de l'entité légale et des pays (ADR-0040) — la partie COMMUNE aux
// deux produits, extraite à la deuxième occurrence : Échoppe les écrivait seule, Prisme est venu.
//
// Ce qui est commun, c'est la LISTE de champs et ce qu'elle dit d'eux. Ce qui ne l'est pas, c'est
// l'exigence : Échoppe impose de quoi facturer, Prisme n'impose rien. Chaque produit compose donc ses
// propres profils depuis `legalEntityFields` (`t.Partial`, `t.Required(t.Pick(…))`), à SA frontière.
// Les réglages de facturation et le contrat de réponse complet restent chez Échoppe.
//
// Point d'entrée à part (`@repo/identity/http`) : le barrel n'exporte que des tables, et les cœurs
// l'incluent dans leurs migrations sans avoir besoin d'`elysia`.

export const siteSchema = t.Object({
  id: t.String({ format: 'uuid', description: 'Identifiant unique de la fiche site.' }),
  name: t.String({ description: 'Nom du site.' }),
  logo: t.Nullable(t.String({ format: 'uuid', description: 'UUID du média du logo.' })),
  url: t.Nullable(t.String({ description: 'URL publique du site.' })),
  description: t.Nullable(t.String({ description: 'Description courte du site.' })),
  publicEmail: t.Nullable(t.String({ description: 'E-mail de contact public.' })),
  publicPhone: t.Nullable(t.String({ description: 'Téléphone de contact public.' })),
  publisherName: t.Nullable(t.String({ description: 'Nom du directeur de la publication.' })),
  hostName: t.Nullable(t.String({ description: "Nom de l'hébergeur du site." })),
  hostAddress: t.Nullable(t.String({ description: "Adresse de l'hébergeur." })),
  hostPhone: t.Nullable(t.String({ description: "Téléphone de l'hébergeur." })),
});

export const legalEntitySchema = t.Object({
  id: t.String({ format: 'uuid', description: "Identifiant unique de l'entité légale." }),
  name: t.Nullable(t.String({ description: 'Raison sociale, ou prénom et nom.' })),
  legalForm: t.Nullable(t.String({ description: 'Forme juridique (ex. « SASU », « AE »).' })),
  siren: t.Nullable(t.String({ description: 'Numéro SIREN (9 chiffres).' })),
  siret: t.Nullable(t.String({ description: 'Numéro SIRET (14 chiffres).' })),
  tvaIntra: t.Nullable(t.String({ description: 'Numéro de TVA intracommunautaire.' })),
  rcsCity: t.Nullable(t.String({ description: "Ville d'immatriculation au RCS." })),
  shareCapital: t.Nullable(t.String({ description: 'Capital social, décimal en chaîne.' })),
  street: t.Nullable(t.String({ description: 'Rue et numéro du siège.' })),
  street2: t.Nullable(t.String({ description: "Complément d'adresse." })),
  postalCode: t.Nullable(t.String({ description: 'Code postal.' })),
  city: t.Nullable(t.String({ description: 'Ville.' })),
  country: t.Nullable(t.String({ format: 'uuid', description: 'UUID du pays du siège.' })),
});

export const countrySchema = t.Object({
  id: t.String({ format: 'uuid', description: 'Identifiant unique du pays.' }),
  name: t.String({ description: 'Nom du pays.' }),
  code: t.String({ description: 'Code ISO du pays (ex. « FR »).' }),
});

/** Ce qu'un site accepte en écriture : seul le nom est obligatoire (ADR-0040). */
export const siteInput = t.Object({
  name: t.String({ minLength: 1, maxLength: 255 }),
  logo: t.Optional(t.Nullable(t.String({ format: 'uuid' }))),
  url: t.Optional(t.Nullable(t.String({ maxLength: 255 }))),
  description: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
  publicEmail: t.Optional(t.Nullable(t.String({ format: 'email', maxLength: 255 }))),
  publicPhone: t.Optional(t.Nullable(t.String({ maxLength: 20 }))),
  publisherName: t.Optional(t.Nullable(t.String({ maxLength: 255 }))),
  hostName: t.Optional(t.Nullable(t.String({ maxLength: 255 }))),
  hostAddress: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
  hostPhone: t.Optional(t.Nullable(t.String({ maxLength: 20 }))),
});

/**
 * La liste complète des champs d'une entité légale, écrite une fois, TOUS requis : c'est une
 * matière première. Prisme en fait `t.Partial(legalEntityFields)` ; Échoppe y reprend quatre champs
 * obligatoires pour facturer.
 */
export const legalEntityFields = t.Object({
  name: t.String({ minLength: 1, maxLength: 255 }),
  legalForm: t.String({ maxLength: 50 }),
  siren: t.String({ maxLength: 9 }),
  siret: t.String({ maxLength: 14 }),
  tvaIntra: t.String({ maxLength: 20 }),
  rcsCity: t.String({ maxLength: 100 }),
  shareCapital: t.String(),
  street: t.String({ minLength: 1, maxLength: 255 }),
  street2: t.String({ maxLength: 255 }),
  postalCode: t.String({ minLength: 1, maxLength: 10 }),
  city: t.String({ minLength: 1, maxLength: 100 }),
  country: t.String({ format: 'uuid' }),
});
