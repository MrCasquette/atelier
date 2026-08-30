# ADR-0072 — Un vocabulaire se ferme à la fabrique, pas à l'appel

Statut : accepté · 2026-08-27 · précise [ADR-0070](./ADR-0070-un-produit-compose-son-vocabulaire-de-fautes.md)
Portée : socle
Type : Convention

Ferme le point qu'[ADR-0070](./ADR-0070-un-produit-compose-son-vocabulaire-de-fautes.md) avait
nommément laissé ouvert — la fabrique de constructeurs — et que l'arrivée d'un second produit rendait
exigible. La décision qu'il porte dépasse les fautes : elle vaut pour tout paquet du socle qui offre
à un produit de fermer un vocabulaire.

## Contexte

### La seconde occurrence est arrivée

ADR-0070 a réglé le contenu du contrat de faute : le socle porte la forme, le produit compose son
vocabulaire. Il a laissé de côté les **constructeurs**, en notant que la question devenait seulement
plus simple.

Elle devient surtout exigible. Prisme doit se doter de son contrat, et vingt-sept constructeurs
l'attendent dans `@echoppe/core`. Aucun ne nomme quoi que ce soit du commerce : ils bâtissent la
forme du socle, et rien d'autre.

Les recopier ne recopierait pas cent quatre-vingts lignes de code. Il recopierait le **raisonnement**
qu'elles portent — pourquoi `permission_denied` garde une ressource ouverte, pourquoi
`redirect_url_rejected` tait sa raison, pourquoi `rank_reserved` nomme un seuil et non un rang. Ces
arbitrages sont du contrat, pas du produit ; deux exemplaires, c'est deux endroits où ils peuvent
diverger sans que rien ne le voie.

C'est exactement la seconde occurrence dont la philosophie du dépôt fait le déclencheur de la
factorisation : une duplication **observée**, pas anticipée.

### Une fonction libre générique ne ferme rien

L'alternative évidente à une fabrique était d'exporter les constructeurs en fonctions génériques
libres. Elle est fausse, et pas de peu.

Un paramètre de type qui apparaît dans un argument s'**infère depuis cet argument**. Mesuré le
2026-08-27 : `notFound<R>(resource: R)` accepte `notFound('nawak')` sans broncher, et `R` vaut
`'nawak'`. La fermeture du vocabulaire — une faute de frappe refusée à la compilation — est
précisément ce que ces constructeurs achètent, et une fonction libre la perd tout entière.

La rattraper demanderait d'écrire le paramètre à chaque appel. Mesuré : **258 sites d'appel** dans
Échoppe seule.

### Le dépôt avait déjà tranché ailleurs

`createPrincipalRegistry<Identity>()` dans `@repo/auth` : aucun argument à l'exécution, un paramètre
de type explicite, un objet instancié rendu, et un produit qui le fixe une fois —
`createPrincipalRegistry<EchoppeIdentity>()`. Le geste existait, sous ce nom, pour le même besoin.

## Décision

### 1. Le socle fabrique ce qu'il connaît, le produit y joint le sien

Les vingt-sept constructeurs de la forme descendent au socle, dans une fabrique. Le produit
l'instancie sur son vocabulaire et **étale** l'objet rendu pour y joindre les constructeurs de ses
propres codes — le même geste de composition qu'ADR-0070 §1 impose aux codes eux-mêmes.

La fabrique ne produit **que** ce que le socle connaît. Elle ne prend aucun paramètre pour les codes
d'un produit : ce serait refaire porter au socle le fait qu'il existe des codes qu'il ignore.

### 2. Un vocabulaire fermé se fixe à la fabrique, jamais à l'appel

C'est la règle générale, et elle vaut au-delà des fautes : dès qu'un paquet du socle offre à un
produit de fermer un vocabulaire, l'API est une **fabrique instanciée une fois**, pas une fonction
générique appelée n fois.

Le critère est mécanique : si le paramètre de type apparaît dans un argument, il s'infère et la
fermeture n'existe plus. Une fonction libre ne ferme un vocabulaire que si l'appelant écrit le
paramètre — c'est-à-dire jamais, à l'échelle d'un dépôt.

### 3. Elle vit dans `@repo/shared`, avec la forme qu'elle construit

Pas dans `@repo/http` : son propre README borne son périmètre à ce qu'ADR-0050 laisse à la frontière
**une fois retirée la faute**, qui reste du produit. Un constructeur de faute n'est pas une enveloppe
HTTP, et l'y mettre imposerait Elysia à tout paquet de domaine qui refuse quelque chose.

Pas dans un paquet dédié : la fabrique n'a aucune dépendance et ne parle que de la forme déclarée
deux fichiers plus loin. Un paquet pour vingt-sept fonctions pures serait la couche que le filtre de
la philosophie refuse.

`@repo/shared` garde donc sa frontière intacte — **aucune dépendance, rien que des fonctions pures
sur des primitives** — parce qu'une fabrique de littéraux la respecte exactement. La propriété que ce
paquet protège est son absence de dépendances, pas une absence de code exécutable : il en porte déjà.

### 4. Les constructeurs rendent le membre précis, et le type nommable se dérive

Chaque constructeur rend le membre qu'il bâtit, jamais l'union entière : un retour large obligerait
son lecteur à re-discriminer sur `code` ce que l'appel vient de décider.

Le type nommable des constructeurs est **dérivé** de la fabrique, jamais déclaré en parallèle. Une
interface écrite à la main serait un second endroit où la liste peut diverger — le défaut même que
la fabrique retire. `createPrincipalRegistry` déclare la sienne ; à quatre membres le compromis
penche dans l'autre sens, à vingt-sept il s'inverse.

## Ce que cela ne décide pas

**Le vocabulaire de Prisme.** Quelles ressources un CMS nomme, et quels paquets partagés il
recompose, reste à trancher — `@prisme/core` ne déclare aujourd'hui ni `@repo/communication` ni
`@repo/adapters`, là où Échoppe compose huit paquets.

**Le verrou d'exhaustivité.** Il reste **dans le produit**, et la fabrique ne l'en dispense pas :
chaque produit garde son échantillon par code. C'est le prix assumé du retour précis — le socle ne
peut pas vérifier qu'un catalogue couvre des codes dont une partie lui est inconnue.

## Ce qui a été mesuré

Deux oracles indépendants, comme [ADR-0069](./ADR-0069-une-route-partagee-recoit-une-decision.md) §4
l'impose depuis qu'un contrat identique s'est révélé compatible avec un typage détruit :

- **le contrat publié** est resté identique — types figés du SDK inchangés, 46 routes, 27 schémas ;
- **la fermeture tient**, vérifiée par un témoin et non par un vert : une ressource hors vocabulaire
  introduite sans directive fait échouer `tsc`, nommément.

Vingt-deux workspaces au type-check, dix-sept suites de tests, `lint` sans erreur.

## Détail

→ [conventions.md](../conventions.md)
