import { db } from '@repo/db';
import { legalEntity, site } from './schema';

// Ce que l'identité du site accepte de dire au contenu : les variables d'une mention légale
// (ADR-0035). Une mention cite la raison sociale et le SIREN ; sans mécanisme, on les recopie à la
// main et elles se périment en silence.
//
// Ce fichier ne sait QUE lire : quelles variables existent, et leurs valeurs. Où les substituer —
// le parcours des sections, l'échappement selon le type de champ — est l'affaire de `@repo/pages`,
// qui n'a pas à dépendre de l'identité. Chaque produit relie les deux.
//
// Point d'entrée à part (`@repo/identity/variables`), comme `/service` : il tire `@repo/db`.

type Identity = {
  site: typeof site.$inferSelect | undefined;
  legal: typeof legalEntity.$inferSelect | undefined;
};

/**
 * Le jeu de variables : **déclaré et fini**. Pas de chemin libre vers la base — `{{ user.passwordHash }}`
 * ou `{{ settings.stripeSecret }}` fuiterait dans du contenu public.
 *
 * Cet objet est la SSOT : le type union `ContentVariable` en dérive, donc ajouter une variable ici
 * suffit — la validation à l'écriture et l'autocomplétion de l'éditeur liront le même jeu.
 */
const VARIABLE_SOURCES = {
  'site.name': (i: Identity) => i.site?.name,
  'site.url': (i: Identity) => i.site?.url,
  'site.description': (i: Identity) => i.site?.description,
  'site.email': (i: Identity) => i.site?.publicEmail,
  'site.phone': (i: Identity) => i.site?.publicPhone,
  'site.publisher': (i: Identity) => i.site?.publisherName,
  'site.host': (i: Identity) => i.site?.hostName,
  'site.hostAddress': (i: Identity) => i.site?.hostAddress,
  'site.hostPhone': (i: Identity) => i.site?.hostPhone,
  'legal.name': (i: Identity) => i.legal?.name,
  'legal.form': (i: Identity) => i.legal?.legalForm,
  'legal.siren': (i: Identity) => i.legal?.siren,
  'legal.siret': (i: Identity) => i.legal?.siret,
  'legal.tva': (i: Identity) => i.legal?.tvaIntra,
  'legal.capital': (i: Identity) => i.legal?.shareCapital,
  'legal.rcsCity': (i: Identity) => i.legal?.rcsCity,
  'legal.street': (i: Identity) => i.legal?.street,
  'legal.postalCode': (i: Identity) => i.legal?.postalCode,
  'legal.city': (i: Identity) => i.legal?.city,
} as const satisfies Record<string, (identity: Identity) => string | null | undefined>;

/** Le jeu exposé, en union — SSOT unique (ADR-0035). */
export type ContentVariable = keyof typeof VARIABLE_SOURCES;

// `Object.keys` rend `string[]` : c'est une limite de sa signature, pas une inconnue. Les clés
// sont énumérées à partir du Record qui les déclare, ce qui reste exhaustif par construction.
export const CONTENT_VARIABLES: ContentVariable[] = Object.keys(VARIABLE_SOURCES).filter(
  (key): key is ContentVariable => key in VARIABLE_SOURCES,
);

/**
 * Lit l'identité et résout le jeu. Une variable dont la source est vide n'entre PAS dans la carte :
 * elle est alors traitée comme inconnue, donc laissée en littéral — c'est le comportement voulu,
 * un SIREN non renseigné doit se voir.
 */
export async function loadVariables(): Promise<ReadonlyMap<string, string>> {
  const [siteRow] = await db.select().from(site).limit(1);
  const [legalRow] = await db.select().from(legalEntity).limit(1);
  const identity: Identity = { site: siteRow, legal: legalRow };

  const values = new Map<string, string>();
  for (const [name, read] of Object.entries(VARIABLE_SOURCES)) {
    const value = read(identity);
    if (value !== null && value !== undefined && value !== '') values.set(name, value);
  }
  return values;
}
