import { db, eq } from '@repo/db';
import { country, legalEntity, site } from './schema';

// Lire et écrire l'identité d'un site et de l'entité légale derrière lui (ADR-0040), sans rien savoir
// du transport ni de l'exigence du produit : Échoppe refuse une entité légale incomplète, Prisme
// accepte tout, et cela s'exprime à SA frontière de validation, pas ici.
//
// Un point d'entrée à part (`@repo/identity/service`) et non le barrel : celui-ci n'exporte que des
// tables, et les cœurs l'incluent dans leurs migrations — y mettre `@repo/db` ferait exiger une
// connexion à qui ne veut que le schéma.
//
// Les types d'entrée sont écrits ici en TypeScript nu : le contrat HTTP appartient au produit, et ne
// remonte pas dans un paquet (ADR-0044). Le compilateur garantit l'accord, le contrôleur passe son
// `body` à `saveSiteIdentity`.

export type SiteInput = {
  name: string;
  logo?: string | null;
  url?: string | null;
  description?: string | null;
  publicEmail?: string | null;
  publicPhone?: string | null;
  publisherName?: string | null;
  hostName?: string | null;
  hostAddress?: string | null;
  hostPhone?: string | null;
};

/** Tout est facultatif : c'est le produit qui exige ce qu'il lui faut (Échoppe : de quoi facturer). */
export type LegalEntityInput = {
  name?: string | null;
  legalForm?: string | null;
  siren?: string | null;
  siret?: string | null;
  tvaIntra?: string | null;
  rcsCity?: string | null;
  shareCapital?: string | null;
  street?: string | null;
  street2?: string | null;
  postalCode?: string | null;
  city?: string | null;
  country?: string | null;
};

export type SiteIdentityInput = {
  site: SiteInput;
  /** Absent → inchangé. `null` → supprimé. Sinon upsert. */
  legal?: LegalEntityInput | null;
};

/** `site` et `legal` valent `null` quand aucune ligne n'existe : l'absence EST le signal (ADR-0040). */
export async function readSiteIdentity() {
  const [siteData] = await db.select().from(site).limit(1);
  const [legal] = await db.select().from(legalEntity).limit(1);
  return { site: siteData ?? null, legal: legal ?? null };
}

/** Liste complète des pays, pour les sélecteurs d'administration. */
export function listCountries() {
  return db.select().from(country).orderBy(country.name);
}

/** Upsert du site et, selon `legal`, de l'entité légale ; puis relecture de l'état résultant. */
export async function saveSiteIdentity(input: SiteIdentityInput) {
  const siteValues = {
    name: input.site.name,
    logo: input.site.logo ?? null,
    url: input.site.url ?? null,
    description: input.site.description ?? null,
    publicEmail: input.site.publicEmail ?? null,
    publicPhone: input.site.publicPhone ?? null,
    publisherName: input.site.publisherName ?? null,
    hostName: input.site.hostName ?? null,
    hostAddress: input.site.hostAddress ?? null,
    hostPhone: input.site.hostPhone ?? null,
  };

  const [existingSite] = await db.select({ id: site.id }).from(site).limit(1);
  if (existingSite) {
    await db.update(site).set(siteValues).where(eq(site.id, existingSite.id));
  } else {
    await db.insert(site).values(siteValues);
  }

  if (input.legal !== undefined) {
    const [existingLegal] = await db.select({ id: legalEntity.id }).from(legalEntity).limit(1);

    if (input.legal === null) {
      if (existingLegal) {
        await db.delete(legalEntity).where(eq(legalEntity.id, existingLegal.id));
      }
    } else {
      const legalValues = {
        name: input.legal.name ?? null,
        legalForm: input.legal.legalForm ?? null,
        siren: input.legal.siren ?? null,
        siret: input.legal.siret ?? null,
        tvaIntra: input.legal.tvaIntra ?? null,
        rcsCity: input.legal.rcsCity ?? null,
        shareCapital: input.legal.shareCapital ?? null,
        street: input.legal.street ?? null,
        street2: input.legal.street2 ?? null,
        postalCode: input.legal.postalCode ?? null,
        city: input.legal.city ?? null,
        country: input.legal.country ?? null,
      };

      if (existingLegal) {
        await db.update(legalEntity).set(legalValues).where(eq(legalEntity.id, existingLegal.id));
      } else {
        await db.insert(legalEntity).values(legalValues);
      }
    }
  }

  return readSiteIdentity();
}
