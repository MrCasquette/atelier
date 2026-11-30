# ADR-0071 — Une décision peut en corriger une autre

Statut : accepté · 2026-08-27 · corrige [ADR-0060](./ADR-0060-natures-de-la-documentation.md) · précisé par [ADR-0074](./ADR-0074-une-relation-s-ecrit-des-deux-cotes.md)
Portée : socle
Type : Méthode

Corrige [ADR-0060](./ADR-0060-natures-de-la-documentation.md), qui avait fermé le vocabulaire des
relations à trois valeurs. La fermeture était juste sur cinq des six termes qu'elle visait ; il en
manquait un, et le corpus l'a produit tout seul.

## Contexte

### Une fermeture jamais appliquée

ADR-0060 a clos trois statuts — `précisé par`, `remplacé par`, `déprécié` — en supprimant nommément
le vocabulaire flottant qui les précédait, « amendé » et « partiellement » en tête.

La décision n'a jamais été exécutée. Mesuré le 2026-08-27 : **six valeurs** circulent — `amendé`,
`complété`, `affiné`, `appliqué`, `corrigé`, `précisé` —, réparties sur **cinq en-têtes** de
décisions et une trentaine de cellules de l'index. Aucune dans le corps des décisions : la dérive
est entièrement dans les pointeurs, donc entièrement réparable.

Sur les cinq termes de trop, quatre sont des synonymes paresseux : `amendé`, `complété`, `affiné` et
`appliqué` disent tous « la décision tient, sa portée s'étend », c'est-à-dire `précisé par`. La
fermeture d'ADR-0060 avait raison contre eux.

### Le cas que trois valeurs ne savent pas dire

Le cinquième n'est pas un synonyme. [ADR-0070](./ADR-0070-un-produit-compose-son-vocabulaire-de-fautes.md)
a établi que l'axe de paramétrage retenu par [ADR-0069](./ADR-0069-une-route-partagee-recoit-une-decision.md)
la veille était faux. La décision de 0069 tient — une route partagée reçoit une décision, pas un
plugin —, mais **une de ses affirmations est invalidée**.

Ce n'est pas `précisé par` : rien ne s'étend, quelque chose est rectifié. Ce n'est pas `remplacé
par` : la décision n'est pas morte, elle est majoritairement vivante. Sans quatrième valeur, il faut
choisir entre mentir par excès et mentir par défaut.

Le symptôme était visible avant ce cas, sous une forme qu'on lisait mal : ADR-0034 et ADR-0037
portent `accepté, partiellement amendé` — un statut **sans pointeur**, qui dit qu'une décision a
bougé sans dire par quoi. Le solde du 2026-08-27 a montré que la moitié de ces cas ne sont pas des
relations du tout, mais des amendements écrits dans le fichier lui-même (§4). L'autre moitié en est
une, et n'avait que « partiellement » pour la dire.

### Pourquoi cela se répare, et de quelle façon

Un journal est immuable dans ses affirmations, pas dans ses pointeurs
([ADR-0068](./ADR-0068-une-nature-se-declare-un-dossier-se-merite.md)). Un statut de relation **est**
un pointeur : il ne dit pas ce que la décision a décidé, il dit ce qui lui est arrivé depuis. Le
solder ne réécrit donc aucune affirmation.

ADR-0060, en revanche, ne se corrige pas en place — d'où ce document, qui est sa propre première
application.

## Décision

### 1. Quatre statuts de relation, fermés

- **précisé par `NNNN`** — la décision tient, sa portée s'étend ;
- **corrigé par `NNNN`** — la décision tient, **sauf sur le point que la suivante rectifie** ;
- **remplacé par `NNNN`** — la décision est morte ;
- **déprécié** — la décision n'a plus d'objet, rien ne la remplace.

`amendé`, `complété`, `affiné` et `appliqué` sortent du vocabulaire : ils disent tous `précisé`. La
forme active suit — `précise`, `corrige`, `remplace`.

**L'union gouverne deux endroits, et deux seulement** : le champ `Statut` d'une décision et sa
cellule dans l'index. Elle ne gouverne pas le français : une prose qui écrit « cet ADR amende le
précédent » dit quelque chose de vrai, dans un texte qui ne se réécrit pas. Fermer un vocabulaire de
métadonnée n'est pas fermer une langue.

Le partage entre les deux premières valeurs se fait sur une seule question : **une affirmation
antérieure devient-elle fausse ?** Non → `précisé`. Oui, mais la décision survit → `corrigé`. Oui, et
elle ne survit pas → `remplacé`.

Quand deux relations sont vraies vers la **même** décision — elle étend une portée *et* rectifie un
point —, seule la plus forte s'écrit. `corrigé` implique que le reste tient ; l'annoncer deux fois
n'ajoute rien et fait croire à deux événements.

### 2. Un statut de relation porte toujours son pointeur

`déprécié` mis à part, un statut nomme la décision d'en face. Un état sans cible — « partiellement
amendé » — est interdit : il annonce une suite que personne ne peut retrouver, et fait vieillir
l'index sans que rien ne le signale.

Cette règle est **dérivable**, donc gardable : elle rejoint le périmètre d'ADR-0060 §4 comme
vérification supplémentaire, la seule que ce document y ajoute.

### 3. Le solde est une réécriture de pointeurs, et rien d'autre

Les cinq en-têtes et les cellules d'index concernés se ramènent au vocabulaire fermé. Aucune prose
de décision n'est touchée, aucune date n'est modifiée, aucun *pourquoi* n'est reformulé.

### 4. Un amendement en place n'est pas une relation

Quatre décisions — ADR-0023, ADR-0037, ADR-0047, ADR-0050 — portent une **section d'amendement dans
leur propre fichier**, datée, écrite avant qu'ADR-0060 ne pose qu'un journal ne se réécrit pas. C'est
ce que disait leur « partiellement amendé » : non pas un pointeur perdu, mais un document qui s'est
corrigé lui-même.

Ces amendements **restent**. Les retirer réécrirait le journal pour le rendre conforme à une règle
postérieure, ce qui est exactement l'inverse de la règle. Ils s'écrivent comme ce qu'ils sont — un
état du document, `amendé en place le <date>` —, jamais dans le vocabulaire des relations, qui
nomme toujours une **autre** décision.

Aucun nouveau ne s'écrit : depuis ADR-0060, une décision qui change s'écrit ailleurs.

## Ce que cela ne décide pas

**La garde de dérive documentaire**, dont le périmètre reste celui d'ADR-0060 §4, augmenté de la
seule vérification ci-dessus. Elle s'écrit **après** le solde : une garde qui vérifie une union
fermée contre un corpus qui dérive naît rouge, et se fait désarmer dans l'heure.

## Ce qui ressemble à une exception, et n'en est pas

| Cas | La règle qui le produit |
|---|---|
| ADR-0060 est corrigé alors qu'un journal ne se réécrit pas | §1 — il est corrigé **par un nouveau document**, et son texte n'est pas touché |
| Une décision porte deux statuts de relation à la fois | aucune règle ne l'interdit : ils pointent vers des décisions différentes |
| Le solde modifie des en-têtes de décisions acceptées | §3 — un statut de relation est un pointeur, pas une affirmation (ADR-0068) |

## Détail

→ [conventions.md](../conventions.md)
