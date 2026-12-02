const HOME = '/';

/**
 * Où aller après la connexion : l'adresse que la personne visait, si c'est un chemin DE CE
 * dashboard, sinon l'accueil.
 *
 * Le paramètre `redirect` vient de l'adresse, donc de n'importe qui. `//evil.example` ou
 * `https://evil.example` en ferait un tremplin vers un site tiers juste après la saisie du mot de
 * passe : seul un chemin absolu qui reste sur l'origine est accepté.
 */
export function safeRedirect(value: unknown): string {
  if (typeof value !== 'string') return HOME;
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return HOME;
  return value;
}
