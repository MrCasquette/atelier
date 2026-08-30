# ADR-0073 — Un mouvement de stock porte son motif, et la garde vaut sur tous les chemins

Statut : accepté · 2026-08-31 · précise [ADR-0005](./ADR-0005-panier-stock.md)
Portée : échoppe
Type : Produit

## Contexte

[ADR-0005](./ADR-0005-panier-stock.md) a corrigé la survente par un décrément atomique gardé
— `UPDATE … WHERE quantity >= qty`, puis contrôle du nombre de lignes. Elle l'a fait sur le chemin
du paiement.

**Elle n'a couvert qu'un chemin sur deux.** Quand un administrateur passe une commande de `pending`
à `confirmed`, `order/admin.ts` décrémente sans transaction, sans clause de garde et sans contrôle :
c'est mot pour mot le code que le § Contexte d'ADR-0005 décrit comme la cause de la survente. Le
stock peut passer négatif en silence, et un administrateur qui confirme pendant qu'un webhook
capture recrée exactement la course que la décision visait.

Trois autres faits, relevés sur le code le 2026-08-31 :

- **`POST /stock` existe** et crée déjà un mouvement manuel — type, quantité signée, note, dans une
  transaction. La brique n'est pas à construire.
- **Le motif d'un mouvement est un texte libre.** `stockMove.note` ne se filtre pas, ne s'agrège pas,
  et ne garantit pas l'orthographe : « marché », « Marché », « marche » sont trois motifs distincts.
- **Deux valeurs de `stock_move_type` ne sont jamais écrites** : `adjustment`, et `reservation` —
  cette dernière étant le résidu de l'échafaudage `reserved` qu'ADR-0005 a précisément retiré.

Le besoin qui a fait surgir tout cela : une boutique vend hors ligne. Sur un marché, en dépôt-vente,
au salon, à l'atelier. Le stock sort sans commande dans le système, et l'inverse arrive aussi — une
commande à confirmer dont la marchandise est déjà partie.

## Options envisagées

- **Trois branches de forçage** — annuler, forcer en négatif, confirmer sans mouvement. Traite le
  symptôme : chaque cas hors ligne devient une exception au lieu d'un fait.
- **Élargir `stock_move_type`** avec `market`, `external_order`, `manual_order`… Fait entrer le
  vocabulaire d'une boutique dans un enum du framework, et il ne finira jamais de grandir.
- **Un motif en texte libre** — c'est l'état actuel, et il ne se filtre pas.
- **Un registre de motifs**, déclaré par la boutique, à côté d'un type qui reste fermé.

## Décision

### 1. La garde vaut sur tout chemin qui décrémente

Aucun chemin ne décrémente sans `WHERE quantity >= qty` dans une transaction, et sans traiter le cas
où la ligne n'est pas prise. Le chemin d'administration rejoint celui du paiement ; la règle cesse
d'être une propriété d'un module pour devenir une propriété du stock.

### 2. Refuser est le défaut ; passer outre se déclare

L'API refuse par `insufficient_stock`, qui porte déjà `variant`, `available` et `requested` — de quoi
dire à l'administrateur ce qui manque, et de combien. Passer outre est un **paramètre explicite de
la requête**, jamais une décision du front : une administration qui déciderait seule serait
contournée par le premier appel direct.

L'écran d'administration pose alors la seule question qui compte — **pourquoi le stock ne suffit-il
pas ?** — au lieu de demander comment forcer.

### 3. Le type appartient au framework, le motif appartient à la boutique

> Le critère n'est pas « est-ce que ça pourrait grandir », c'est **« qui décide de cette liste »**
> ([conventions § Un registre, pas une union fermée](../conventions.md)).

| | Qui décide | Forme |
|---|---|---|
| `type` — la mécanique : sortie, retour, réapprovisionnement, correction | le framework | union fermée |
| `reason` — pourquoi ce mouvement a eu lieu | la boutique | **registre** |
| `note` — le cas particulier que rien ne modélise | personne | texte libre, conservé |

Une boutique déclare ses motifs et les référence par clé. « Vente sur marché » et « dépôt-vente »
n'ont rien à faire dans le vocabulaire d'un framework qui sert aussi un CMS ; « sortie de stock »,
si.

C'est la structure d'[ADR-0032](./ADR-0032-cibles-referencables.md) appliquée au stock : la grammaire
au socle, le vocabulaire au produit.

### 4. `reservation` sort de l'enum

ADR-0005 a retiré ce que cette valeur nommait. Elle n'a jamais été écrite. `adjustment` reste : c'est
le type mécanique qu'un mouvement manuel emploie.

## Conséquences

- **Le forçage cesse d'être une exception.** « Confirmer sans décrémenter » devient un mouvement de
  motif *déjà servi hors ligne* — aussi ordinaire qu'une vente, et aussi traçable.
- **Un stock négatif reste possible et reste visible.** C'est un signal au prochain inventaire, pas
  une corruption : ce qu'on refuse, c'est qu'il arrive sans que personne l'ait voulu.
- **Rupture de contrat.** `type` est exposé par le SDK ; retirer `reservation` demande une migration
  et un bump qui le dit.
- **Une administration qui n'a déclaré aucun motif doit rester utilisable** — le registre naît vide,
  et un mouvement sans motif reste valide.

## Détail

→ [architecture/entites.md](../architecture/entites.md) pour la forme d'un registre.
