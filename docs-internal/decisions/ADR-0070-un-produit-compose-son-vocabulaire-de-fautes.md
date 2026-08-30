# ADR-0070 — Un produit compose son vocabulaire de fautes

Statut : accepté · 2026-08-27 · précise [ADR-0050](./ADR-0050-exception-jamais-reponse-http.md), [ADR-0058](./ADR-0058-fraternite-des-produits.md) · corrige [ADR-0069](./ADR-0069-une-route-partagee-recoit-une-decision.md) · précisé par [ADR-0072](./ADR-0072-un-vocabulaire-se-ferme-a-la-fabrique.md)
Portée : socle
Type : Convention

Applique [ADR-0058](./ADR-0058-fraternite-des-produits.md) au contenu du contrat de faute, là où
[ADR-0050](./ADR-0050-exception-jamais-reponse-http.md) n'avait eu à décider que de sa forme. Et il
corrige un défaut de paramétrage qu'[ADR-0069](./ADR-0069-une-route-partagee-recoit-une-decision.md)
a introduit la veille sans que rien ne puisse le révéler.

## Contexte

### Deux codes de commerce vivaient dans le socle

ADR-0050 a posé une union discriminée plate, paramétrée par le vocabulaire de ressources d'un produit
et par son échelle de rangs. Le paramétrage a été soigné : le socle refuse de connaître `product` ou
`order`, et son propre commentaire le dit.

Deux membres de l'union y échappaient pourtant. L'un porte un identifiant de variante et deux
quantités ; l'autre, le refus d'une valeur de personnalisation. Ni la variante ni la personnalisation
n'existent dans un CMS.

Mesuré le 2026-08-27 : ces deux codes ne sont émis que par le panier et le tunnel de paiement, deux
modules de commerce pur. Aucune surface de contenu ne les produit.

Tant qu'un seul produit instanciait le socle, le défaut ne coûtait rien. Il cesse d'être gratuit dès
le second, et pas en théorie : la garde de compilation du schéma exige que le schéma décrive
**exactement** la faute émise, donc un CMS aurait **annoncé dans son contrat publié** deux codes
qu'il n'émettra jamais. Un gestionnaire de contenu déclarant pouvoir manquer de stock.

C'est le mouvement déjà fait trois fois — page-builder, grammaire des champs, envoi de message : du
vocabulaire de commerce installé dans le socle par ordre d'écriture, et non par appartenance.

### Le paramétrage de la frontière était sur le mauvais axe

ADR-0069 a fait entrer dans les paquets partagés une frontière HTTP qui emprunte les fautes du
produit. Elle a été écrite paramétrée par le **vocabulaire** de la faute — ses ressources et ses
rangs — parce que c'est ainsi que le socle déclare sa forme, et que l'imitation semblait juste.

Elle ne l'est pas, et la mesure du 2026-08-27 l'a rendu visible d'un coup : à la seconde où un
produit **compose** son type de faute, son union devient plus large que celle du socle et ne s'y
range plus. **Quatre cent quatre erreurs**, sur les quarante et un sites d'appel du corps de faute.

Rien ne pouvait le révéler la veille : aucun produit ne composait encore. Le défaut n'était pas une
inattention, c'était une hypothèse invisible — *le vocabulaire d'un produit est celui du socle
instancié* — vraie tant qu'un seul produit existait.

## Décision

### 1. Le socle porte la forme, le produit compose son vocabulaire

Un produit dont le domaine a des fautes propres les déclare chez lui et les **unit** à celles du
socle. Le socle ne connaît que ce qui vaut pour tous.

Par union, et **jamais par un paramètre supplémentaire** qui restreindrait l'ensemble des codes : un
tel paramètre ferait porter au socle le fait qu'il existe des codes qu'il ne connaît pas, c'est-à-dire
exactement ce qu'on lui retire. La forme reste paramétrée par le vocabulaire de ressources et
l'échelle de rangs ; le jeu de codes, lui, s'étend par composition.

Le verrou d'exhaustivité des constructeurs suit le même déplacement : il se ferme sur les codes **du
produit**, sans quoi il cesserait de couvrir précisément ce que le produit a ajouté.

### 2. Une frontière se paramètre sur la faute, jamais sur le vocabulaire dont elle est faite

C'est la règle que ce document existe pour fixer, parce qu'elle est **contre-intuitive** : l'axe
naturel est celui du socle, et il est faux.

Une frontière — corps d'erreur, dépendances d'un paquet de routes, schéma injecté — n'a aucun besoin
de savoir de quoi une faute est faite. Elle en réclame quelques-unes, les met dans une enveloppe, et
doit préserver le **type exact** qu'on lui donne pour que ce qui lit en aval puisse encore énumérer.

Le rendre générique sur la faute est donc à la fois plus juste et plus simple : la contrainte se
réduit à « ceci porte un code », et tout produit la satisfait, qu'il compose ou non.

### 3. Ce déplacement ne se voit pas du dehors, et c'est la condition

Les codes déplacés restent dans le contrat publié du produit qui les émet : ils changent de
provenance, pas d'existence. L'oracle est nommé et il a été tenu — le contrat complet est resté
identique octet pour octet, et le SDK figé à jour.

Une composition qui modifierait le contrat publié ne serait pas ce déplacement-ci : ce serait une
rupture, et elle relèverait d'une autre décision.

## Ce que cela ne décide pas

**La fabrique de constructeurs.** Un produit qui compose doit aujourd'hui écrire ses constructeurs,
et la question de les faire dériver d'une fabrique du socle reste ouverte — elle devient seulement
plus simple, le socle n'ayant à produire que ce qu'il connaît.

**La page de spécification du contrat de faute.** [ADR-0068](./ADR-0068-une-nature-se-declare-un-dossier-se-merite.md)
§5 la désigne comme la première de sa nature, et ce chantier vient de traverser son sujet. Elle
s'écrira depuis le code et ses verrous, jamais par copie d'une section de journal — donc pas ici.

## Détail

→ [conventions.md](../conventions.md)
