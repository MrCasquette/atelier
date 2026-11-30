# ADR-0074 — Une relation s'écrit des deux côtés

Statut : accepté · 2026-09-01 · précise [ADR-0071](./ADR-0071-une-decision-peut-en-corriger-une-autre.md)
Portée : socle
Type : Méthode

Précise [ADR-0071](./ADR-0071-une-decision-peut-en-corriger-une-autre.md), qui a fermé le vocabulaire
des relations et soldé les termes flottants. La fermeture tient entièrement. Elle a rendu correct ce
qui était écrit ; elle ne dit rien de ce qui ne l'est pas — et c'est là que le corpus a continué de
dériver, sans qu'aucune garde puisse s'en apercevoir.

## Contexte

### Une union close ferme un alphabet, pas une grammaire

La vérification 6 de `docs-guard` lit l'union dans le tableau de [la méthode de
documentation](../README.md) et vérifie que **chaque segment écrit** lui appartient. C'est ce
qu'ADR-0071 §2 lui a demandé, et elle le fait.

Un segment absent n'est pas un segment fautif. `accepté · 2026-08-04` est un statut valide sous
toutes les coutures : la garde n'a aucun moyen de savoir qu'il manque `corrige [ADR-0034]`. La
fermeture d'un vocabulaire garantit que ce qu'on lit est du vocabulaire ; elle ne garantit pas qu'on
lise tout.

### Ce que le solde d'ADR-0071 ne pouvait pas voir

Le solde du 2026-08-27 cherchait des **mots faux** — `amendé`, `complété`, `affiné`, `appliqué` — et
les a tous ramenés à la forme fermée. Il n'a jamais cherché de mot **absent**, ce qui n'était pas une
négligence : rien ne lui en donnait la liste, parce que la liste ne se lit pas dans une décision. Elle
ne se lit que dans la mise en regard de deux décisions.

Mesuré le 2026-09-01, sur les 73 décisions : **37 relations déclarées, dont 10 écrites d'un seul
côté.**

| Relation | Écrite dans | Absente de |
|---|---|---|
| ADR-0033 `précise` ADR-0011 | ADR-0011 | ADR-0033 |
| ADR-0037 `précise` ADR-0008 | ADR-0008 | ADR-0037 |
| ADR-0037 `précise` ADR-0013 | ADR-0013 | ADR-0037 |
| ADR-0038 `précise` ADR-0008 | ADR-0008 | ADR-0038 |
| ADR-0038 `précise` ADR-0013 | ADR-0013 | ADR-0038 |
| ADR-0040 `corrige` ADR-0034 | ADR-0034 | ADR-0040 |
| ADR-0047 `précise` ADR-0038 | ADR-0038 | ADR-0047 |
| ADR-0063 `précise` ADR-0059 | ADR-0059 | ADR-0063 |
| ADR-0066 `précise` ADR-0065 | ADR-0066 | ADR-0065 |
| ADR-0068 `précise` ADR-0060 | ADR-0068 | ADR-0060 |

Neuf `précise`, une `corrige`. Toutes antérieures au solde : les deux seules décisions écrites depuis
— ADR-0072 et ADR-0073 — déclarent leur relation des deux côtés. La dérive n'est donc pas *démontrée*
récidivante ; rien ne l'empêche non plus.

### Le côté qui manque est presque toujours le même

Huit fois sur dix, c'est le côté **actif** qui manque : la décision qui agit a bien été annoncée dans
la décision visée, et a oublié de le dire chez elle. Le geste s'explique tout seul — on écrit son
en-tête d'abord, on découvre la relation en rédigeant, on va l'inscrire dans la décision d'en face, et
on ne revient pas en arrière.

ADR-0063 le montre en un seul en-tête : il déclare `corrige [ADR-0062]`, la relation qui l'a fait
naître, et tait `précise [ADR-0059]`, que le fichier d'en face porte pourtant. Ce n'est pas un
vocabulaire mal appris, c'est un pointeur écrit une fois au lieu de deux.

### Pourquoi cela coûte

Une relation absente d'un côté rend une décision **fausse par silence**. ADR-0040 se lit comme une
décision autonome sur l'identité du site ; rien en elle ne dit qu'elle invalide une affirmation
d'ADR-0034. Le lecteur qui l'ouvre en premier — et l'ordre de lecture n'est pas le nôtre — ne saura
jamais qu'il tient une correction.

C'est exactement le défaut qu'ADR-0071 §2 a interdit sous une autre forme : un statut sans pointeur
« annonce une suite que personne ne peut retrouver ». Ici, la suite est retrouvable, mais dans un seul
sens. Le journal se parcourt en aval et pas en amont.

### Pourquoi cela se répare, et pourquoi cela se garde

Une relation est un **pointeur**, pas une affirmation. La réécrire ne touche à rien de ce qu'une
décision a décidé ([ADR-0068](./ADR-0068-une-nature-se-declare-un-dossier-se-merite.md)), et le solde
d'ADR-0071 §3 l'a déjà établi pour les mêmes champs.

Quant à la garde, la réciprocité passe les deux critères d'admission d'[ADR-0060
§4](./ADR-0060-natures-de-la-documentation.md) :

- **dérivable** — sa négation se détecte sans jugement, par simple mise en regard de deux en-têtes.
  Le relevé ci-dessus a été produit ainsi, et aucune de ses dix lignes ne demande d'arbitrer ;
- **volatile** — elle dérive à chaque décision qui en précise une autre, c'est-à-dire dans un cas sur
  deux.

Mais le périmètre de la garde est **clos**, et ADR-0071 §2 a dit y ajouter « la seule » vérification
qu'il rendait dérivable. L'en-tête de `docs-guard.ts` le répète : il n'y en a pas d'autre à ajouter
sans une décision qui rouvre la liste. D'où ce document — le second à devoir exister uniquement parce
qu'une règle du dépôt interdit de se corriger en place.

## Décision

### 1. Une relation apparaît aux quatre endroits, ou à aucun

Une relation entre deux décisions s'écrit **quatre fois** : la forme active dans le `Statut` de la
décision qui agit, la forme passive dans le `Statut` de la décision visée, et la cellule d'index de
chacune des deux.

Ces quatre écritures ne sont pas quatre faits. C'est **un** fait, recopié là où on peut le lire. Une
relation qui n'apparaît qu'à trois endroits est une relation dont un lecteur sur deux ignore
l'existence.

`déprécié` reste à part : il n'a pas de décision d'en face, donc pas de réciproque — ADR-0071 §2 l'a
déjà excepté pour la même raison.

### 2. La règle se lit dans les fichiers, l'index en découle

L'index [`decisions/README.md`](./README.md) se déclare lui-même comme une **vue** — « chaque champ
vit dans le fichier de la décision ». La réciprocité s'établit donc entre les `Statut` des fichiers ;
l'index doit ensuite dire la même chose, sans quoi la vue ment sur ce dont elle est la vue.

Rien n'est ajouté au vocabulaire. Les formes admises restent celles du tableau de [la méthode de
documentation](../README.md), qui demeure leur source unique.

### 3. Le périmètre de la garde passe à sept

`docs-guard` gagne une **septième** vérification, et une seule : elle reconstruit le graphe des
relations depuis les `Statut` des décisions, refuse toute arête écrite d'un seul côté, et refuse
qu'une cellule d'index porte des relations différentes de son fichier.

Elle découvre, comme les six autres : aucune liste de décisions ni de couples en dur, le graphe se
relit à chaque exécution.

**Le périmètre se referme derrière elle.** Sept vérifications, énumérées par ADR-0060 §4, ADR-0071 §2
et le présent §3. Une huitième demande une décision.

### 4. Les dix relations se soldent

Les dix arêtes du tableau ci-dessus reçoivent leur côté manquant, dans le fichier et dans la cellule
d'index. Aucune prose n'est touchée, aucune date modifiée, aucun *pourquoi* reformulé — c'est le même
geste qu'ADR-0071 §3, appliqué à ce qu'il ne cherchait pas.

## Ce que cela ne décide pas

**L'ordre de lecture du journal.** Savoir si un lecteur doit entrer par l'index, par la dernière
décision ou par une portée reste hors sujet : cette décision rend seulement le graphe parcourable
dans les deux sens, elle ne prescrit aucun sens.

**Le sort des amendements en place.** Ils ne sont pas des relations (ADR-0071 §4), n'ont pas de côté
d'en face, et la vérification 7 ne les regarde pas.

## Ce qui ressemble à une exception, et n'en est pas

| Cas | La règle qui le produit |
|---|---|
| Une décision porte deux relations vers deux décisions différentes | §1 — quatre écritures par relation, pas par décision |
| `déprécié` n'a pas de réciproque | §1 — il ne nomme aucune décision d'en face |
| Une décision précise *et* corrige la même cible, mais n'écrit que `corrige` | ADR-0071 §1 — seule la plus forte s'écrit ; c'est elle qui doit être réciproque |
| Le corps d'une décision écrit « cet ADR amende le précédent » sans relation en en-tête | ADR-0071 §1 — l'union gouverne le `Statut` et l'index, jamais la prose |

## Détail

→ [conventions.md](../conventions.md) · [méthode de documentation](../README.md)
