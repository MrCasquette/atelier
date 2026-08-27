// Le vocabulaire RBAC de Prisme : ce qu'une garde sait protéger (ADR-0038).
//
// DISTINCT du vocabulaire de fautes (`fault-resources.ts`), et ce n'est pas un oubli : les deux
// répondent à deux questions. Le RBAC dit « qu'est-ce que je protège » et reste volontairement
// grossier — `content` couvre les pages ET les menus, `media` couvre les dossiers. Une faute dit
// « de quoi je parle à l'utilisateur » et doit distinguer « Page introuvable » de « Menu
// introuvable ». Les fusionner coupleraient la granularité des messages à celle des droits.
//
// Composé par le produit, comme les fautes : `@repo/auth` ne nomme que `schema`, pour une raison
// qui lui est propre, et ne connaît aucune des ressources ci-dessous.

/**
 * Ressources protégées par le RBAC de Prisme. Chacune porte ses permissions CRUD.
 *
 * Onze entrées là où Échoppe en a vingt-cinq, et l'écart est entièrement marchand : ni catalogue,
 * ni commande, ni panier, ni client, ni stock, ni transporteur, ni configuration de paiement.
 */
export const RESOURCES = {
  // Médias — les opérations sur les dossiers sont couvertes par la même permission.
  MEDIA: 'media',

  // Contenu : pages, sections, menus. Une seule ressource, délibérément grossière.
  CONTENT: 'content',

  /**
   * Structure : pousser un registre de définitions, dériver la table d'une entité.
   *
   * Éditer du contenu et redéfinir ce qu'EST un contenu sont deux actes distincts — le second peut
   * invalider des données existantes. Cette ressource tient au RANG (ADR-0038) : elle s'accorde au
   * premier rang, et `undelegatableGrants` refuse de la transmettre.
   */
  SCHEMA: 'schema',

  // Référentiel et identité du site.
  COUNTRY: 'country',
  IDENTITY: 'identity',

  // Administration.
  USER: 'user',
  ROLE: 'role',
  PERMISSION: 'permission',
  AUDIT_LOG: 'audit_log',
  COMMUNICATION_CONFIG: 'communication_config',

  // Clés d'API machine (CLI, CI).
  API_KEY: 'api_key',
} as const;

export type Resource = (typeof RESOURCES)[keyof typeof RESOURCES];

/**
 * Ce qu'une garde sait protéger : le vocabulaire du framework, **plus** les entités déclarées.
 *
 * `RESOURCES` reste fermé — une faute de frappe sur `content` se voit à la compilation. Mais une
 * entité est inconnue du framework par nature : c'est le développeur qui la déclare, après la
 * compilation. L'espace `entity:` est ce qui permet de la nommer sans rouvrir tout le reste.
 *
 * La ressource d'une entité est DÉRIVÉE du registre, jamais matérialisée : la source de vérité, ce
 * sont les fichiers du développeur, et l'écrire ailleurs créerait une seconde source à tenir
 * d'accord.
 */
export type ProtectedResource = Resource | `entity:${string}`;

/** Les ressources, pour itération. */
export const RESOURCE_LIST = Object.values(RESOURCES);
