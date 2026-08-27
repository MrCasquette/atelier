

// Le corps qu'une route rend quand elle refuse (ADR-0050).
//
// Le STATUT reste écrit à la main par la route : `status(404, faultBody(faults.notFound('page')))`.
// Le déduire du code de faute serait plus court et coûterait le contrat — Elysia type la réponse sur
// le littéral, donc un statut calculé rendrait la map de réponses inexploitable et ferait disparaître
// le code de l'OpenAPI comme du client Eden. La faute dit de quoi il s'agit, la route dit comment ça
// se transporte : c'est la même séparation qu'entre le domaine et sa frontière.
//
// Le corps ne porte que la faute. `message` était rempli ici, à un seul endroit — ce qui a permis de
// le retirer d'un seul geste, les routes ne l'ayant jamais composé. Chaque surface tient désormais
// son catalogue (ADR-0050 §6), et le serveur n'écrit plus de français.
//
// Paramétré par LA FAUTE, et non par le vocabulaire dont elle est faite.
//
// `Fault<R, K>` serait le réflexe, et il est faux ici : un produit COMPOSE son type de faute — le
// socle plus ce que son domaine ajoute (ADR-0058) —, donc son union est plus large que celle du
// socle et ne s'y range pas. Mesuré : ce paramétrage-là fait échouer les quarante et un sites
// d'appel dès qu'un produit ajoute un code.
//
// La frontière n'a de toute façon aucun besoin de savoir de quoi la faute est faite : elle la met
// dans une enveloppe. Ce qu'elle doit préserver, c'est le type EXACT qu'on lui donne, pour que ce
// qui lit en aval puisse encore énumérer.
export function faultBody<F extends { code: string }>(fault: F): { fault: F; incident?: string } {
  return { fault };
}
