import type { Fault } from '@prisme/api';

// Le catalogue de l'ADMINISTRATION de Prisme (ADR-0050 §6) : c'est ici que le texte est écrit, le
// serveur ne dit que des codes.
//
// Il est PARTIEL, et c'est correct : il couvre les codes que les surfaces déjà construites peuvent
// rencontrer. Le repli de l'appelant couvre le reste — et aussi le code qu'une API plus récente
// livrera un jour à une administration déployée plus tôt.

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFault(value: unknown): value is Fault {
  return isRecord(value) && typeof value.code === 'string';
}

/** La faute portée par une réponse d'erreur, si la route qui l'a rendue en émet une. */
export function faultOf(error: { value: unknown }): Fault | null {
  const body = error.value;
  if (!isRecord(body) || !isFault(body.fault)) return null;
  return body.fault;
}

/** Rend une faute, ou `null` si ce catalogue ne la connaît pas encore. */
export function faultText(fault: Fault): string | null {
  switch (fault.code) {
    // Volontairement indistinct entre « adresse inconnue » et « mot de passe faux » : le texte ne
    // doit pas redevenir l'oracle que le serveur s'interdit d'être.
    case 'invalid_credentials':
      return 'Adresse e-mail ou mot de passe incorrect.';
    case 'unauthenticated':
      return 'Votre session a expiré. Reconnectez-vous.';
    case 'invalid_token':
      return 'Ce lien est invalide ou a expiré.';
    case 'invalid_state':
      return fault.resource === 'user' && fault.current === 'disabled'
        ? 'Ce compte est désactivé. Contactez le propriétaire du site.'
        : null;
    case 'already_exists':
      return fault.resource === 'page' && fault.field === 'slug'
        ? 'Une page porte déjà cette adresse. Choisissez-en une autre.'
        : null;
    // Refus simple : la page désigne la chose dans un bloc, on l'en retire d'abord.
    case 'in_use':
      if (fault.usedBy !== 'page') return null;
      switch (fault.resource) {
        case 'page':
          return 'Une autre page renvoie vers celle-ci. Retirez ce lien avant de la supprimer.';
        case 'media':
          return 'Une page affiche ce fichier. Retirez-le de la page avant de le supprimer.';
        default:
          return null;
      }
    case 'not_found':
      switch (fault.resource) {
        case 'page':
          return 'Cette page n’existe plus. Rechargez la liste.';
        case 'media':
        case 'file':
          return 'Ce fichier n’existe plus. Rechargez la médiathèque.';
        case 'folder':
          return 'Ce dossier n’existe plus. Rechargez la médiathèque.';
        default:
          return null;
      }
    case 'permission_denied':
      return 'Vous n’avez pas le droit de faire cela.';
    // Offrir une case que le serveur refuse ne devrait pas arriver : la liste est bornée par le
    // même prédicat. Le texte couvre une liste devenue périmée entre l'ouverture et l'envoi.
    case 'undelegatable_grants':
      return 'Vous ne pouvez pas accorder une de ces portées. Rechargez la page puis réessayez.';
    case 'unknown_scopes':
      return 'Une de ces portées n’existe plus. Rechargez la page puis réessayez.';
    default:
      return null;
  }
}

const TOO_MANY_ATTEMPTS = 'Trop de tentatives. Patientez quelques minutes avant de réessayer.';

/**
 * Le message d'une réponse d'erreur, dans l'ordre : la limitation de débit, la faute connue de ce
 * catalogue, puis le texte de l'appelant.
 */
export function errorMessage(error: { status: unknown; value: unknown }, fallback: string): string {
  if (error.status === 429) return TOO_MANY_ATTEMPTS;
  const fault = faultOf(error);
  return (fault ? faultText(fault) : null) ?? fallback;
}
