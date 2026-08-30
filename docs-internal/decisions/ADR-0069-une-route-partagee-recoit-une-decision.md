# ADR-0069 — Une route partagée reçoit une décision, pas un plugin

Statut : accepté · 2026-08-26 · précise [ADR-0050](./ADR-0050-exception-jamais-reponse-http.md), [ADR-0058](./ADR-0058-fraternite-des-produits.md) · corrigé par [ADR-0070](./ADR-0070-un-produit-compose-son-vocabulaire-de-fautes.md)
Portée : socle
Type : Architecture

Applique [ADR-0058](./ADR-0058-fraternite-des-produits.md) — qui dit qu'une capacité ne parlant que
de contenu appartient aux paquets partagés — à ce qu'il n'avait pas eu à traiter : la **surface
HTTP**. Et il précise [ADR-0050](./ADR-0050-exception-jamais-reponse-http.md) en disant comment un
paquet qui refuse emprunte le vocabulaire de fautes d'un produit qu'il ne connaît pas.

## Contexte

### La surface HTTP du CMS vit dans le produit e-commerce

Mesuré le 2026-08-26 sur l'API d'Échoppe : **23 fichiers de contenu, 92 routes** — pages, entités,
définitions, menus, médias, références. Aucun paquet partagé ne porte de route ; chacun s'arrête à
son schéma et à ses services.

Ce n'est pas un choix : c'est l'ordre d'écriture du dépôt. ADR-0058 l'a déjà nommé, et a nommé le
piège qui en découle — la charge de la preuve inversée, où tout reste dans Échoppe *jusqu'à ce qu'on
démontre qu'il faut l'extraire*, quand la question correcte est de savoir si la capacité a jamais
parlé de commerce.

La mesure répond pour ces routes. Sur les 14 imports du cœur d'Échoppe qu'on trouve dans les modules
de contenu, **13 sont `faults`** — le contrat de faute, qui appartient légitimement au produit. Un
seul est du commerce : le registre de cibles référençables, qui cite `category`, `collection` et
`product`. Le reste ne dit pas un mot de marchandise.

Ce n'est donc **pas une factorisation** — la règle des deux occurrences n'a pas à être invoquée.
C'est une correction de placement, la quatrième du même mouvement après le page-builder, les champs
et l'envoi d'e-mail.

### Ce qu'une route emporte avec elle

Une route ne se déplace pas seule. Mesurée sur la plus petite brique complète — l'administration des
pages, six routes —, elle réclame quatre choses au produit :

1. ses **fautes**, fermées sur le vocabulaire du produit ;
2. son **garde de droits**, puisque traduire un refus en code HTTP est du produit et que les
   principaux diffèrent d'un produit à l'autre ;
3. le **schéma de son corps d'erreur**, sans quoi l'OpenAPI recopierait l'union entière des fautes
   dans chaque réponse au lieu d'y mettre une référence unique ;
4. des **enveloppes** — socles de codes d'erreur, forme de succès, pagination — qui ne portent aucun
   vocabulaire mais qui vivaient jusqu'ici dans l'application.

Les trois premières sont du produit par décision antérieure. La quatrième ne l'est par rien : elle
est dans l'application par héritage, comme les routes elles-mêmes.

### Trois formes d'injection, deux qui échouent en silence

La question « comment le produit passe-t-il ce qui est à lui » n'avait pas de réponse évidente. Trois
formes ont été écrites et mesurées le 2026-08-26, sur Elysia 1.4.29 :

| Forme | Ce qui se passe |
|---|---|
| Le produit passe un **plugin**, typé `AnyElysia` | Ce type est `Elysia<any, …>` ; le `any` se propage par la composition, **l'arbre de routes disparaît du type de l'instance rendue** |
| Le produit passe un **plugin** derrière un paramètre générique | Le compilateur diffère la résolution des métadonnées du plugin, et **les handlers perdent leur contexte** — corps, paramètres et fonction de statut retombent à `any` |
| Le produit passe une **fonction de décision**, le paquet gardant son macro | Les types restent concrets de bout en bout |

La première mérite d'être retenue nommément, parce qu'elle **ne se voit pas là où on regarde
d'abord** : la vérification de types de l'API reste verte. Ce sont les consommateurs du client Eden
qui tombent — trente-six sites d'appel dans l'administration, et pas seulement ceux des pages : la
dégradation s'étend aux entités et aux cibles référençables, qui n'avaient pas été touchées.

Le terrain était connu et documenté hors du dépôt : la perte d'inférence d'Eden en présence d'un
plugin monté dans un module, celle des plugins `derive`, celle des propriétés décorées à l'intérieur
d'un `resolve` de macro. La documentation d'Elysia recommande par ailleurs, pour un plugin
paramétré, de rendre une **nouvelle instance** plutôt que d'accepter une instance existante — ce qui
est la troisième forme.

### Le contrat ne suffit pas à prouver qu'on n'a rien cassé

Le dépôt disposait d'un garde de contrat, et il aurait rendu un verdict vert sur la première forme :
mesuré en la reconstituant, l'OpenAPI complet est **identique octet pour octet** à la référence,
pendant que trente-six sites d'appel ne compilent plus.

C'est logique après coup — un contrat décrit ce que le validateur émet à l'exécution, jamais ce que
le compilateur déduit — mais ce n'était écrit nulle part, et la conclusion inverse était la
tentation naturelle.

## Décision

### 1. La surface HTTP d'une capacité partagée appartient à son paquet

Le critère est celui d'ADR-0058, inchangé : le **vocabulaire du code**, jamais son lieu de naissance.
Une route qui ne parle que de contenu suit son schéma et ses services dans le paquet qui les porte ;
une route qui parle de commerce reste au cœur d'Échoppe.

Le paquet possède alors ce qui **est** le contrat : les chemins, les verbes, les schémas d'entrée et
de sortie, les codes de statut, et l'ordre dans lequel les gardes s'appliquent.

Un paquet qui porte des routes devient une application Elysia, et c'est assumé. La question de sortir
Elysia des paquets partagés reste ouverte et n'est **pas** tranchée ici : elle relève de la gestion
de dépendances, et son déclencheur est le premier consommateur qui n'est pas une API Elysia.

### 2. Le produit injecte une décision, jamais un plugin

Ce qu'il passe est une **fonction** qui rend un verdict — la faute qui refuse, ou rien. Le paquet
construit lui-même son macro et garde des types concrets.

La règle n'est pas esthétique, elle est la conclusion des deux mesures ci-dessus : un plugin injecté
ne peut être typé que d'une façon qui efface l'arbre de routes, ou d'une façon qui vide le contexte
des handlers. Cette phrase existe pour que personne ne retente l'une des deux en croyant à une
maladresse d'écriture.

Un paquet qui porte des routes nomme ses instances Elysia. Sans nom, un plugin est ré-exécuté à
chaque montage au lieu d'être dédupliqué.

### 3. Le schéma de faute traverse la frontière avec son type

Le produit injecte le schéma de son corps d'erreur, et le paquet l'enregistre sous le nom que le
socle impose. Ce schéma doit **porter son type statique** : un schéma anonyme ne permet plus rien de
déduire, et le corps d'erreur se réduit à un type vide dès la première route.

C'est le motif déjà employé pour la faute elle-même et pour l'identité d'un principal : le socle
déclare la forme paramétrée, le produit l'instancie sur son vocabulaire. Aucune flèche entre
produits, et aucune connaissance du commerce dans un paquet.

**Conséquence d'ordre, à retenir avant de planifier :** le schéma injecté décrit l'union *complète*
des fautes du produit. Un produit ne peut donc monter **aucune** route partagée avant d'avoir son
contrat de faute. Ce n'est pas une contrainte de forme, c'est une dépendance de chantier.

### 4. Deux oracles, indépendants, et aucun ne remplace l'autre

Vérifier qu'un déplacement de route n'a rien changé exige **les deux**, et le savoir évite de se
croire couvert :

| Oracle | Ce qu'il voit | Ce qu'il ne voit pas |
|---|---|---|
| Le contrat OpenAPI, comparé à la référence | ce que le validateur émet | toute dégradation de types |
| La vérification de types des consommateurs du client Eden | l'inférence de bout en bout | ce qu'aucun consommateur n'appelle |

Un troisième relevé s'impose là où la couverture de tests est absente : **le comportement**, en
requêtes réelles, sur une action que l'anonyme ne détient pas. Une lecture ouverte au public rend le
même code des deux côtés d'une régression — elle ne prouve rien.

### 5. `@repo/http` est le domicile des enveloppes

Les enveloppes de réponse — socles de codes d'erreur, forme de succès, corps de faute, pagination —
sont partagées par les deux produits et par tout paquet qui porte des routes. Elles vont dans un
paquet dédié.

Elles ne peuvent pas rejoindre le paquet le plus général du socle : celui-ci n'a **aucune
dépendance**, et cette propriété vaut mieux que l'économie d'un paquet. `@repo/http` dépend du socle
et d'Elysia, ce qui est exactement sa raison d'être.

## Ce qui reste ouvert, et qui est renvoyé à la mesure

**La fermeture du registre de modèles sur le vocabulaire d'un produit.** Aujourd'hui une route peut
désigner sa réponse par un nom de modèle plutôt que par un schéma, ce qui produit une référence
unique dans l'OpenAPI donc un type nommé côté client — cent trente-neuf usages, dont soixante-trois
sur des modèles propres au produit. Ces noms sont vérifiés à la compilation contre l'union du
registre du produit, que par construction aucun paquet partagé ne peut connaître.

La forme pressentie est un enrobage court, laissé au produit, qui rétrécit le type d'entrée sans
réimplémenter les socles d'erreur — le même geste d'instanciation qu'aux décisions 2 et 3. Elle
**n'est pas mesurée**, et la réserve est nommée : le dépôt a déjà constaté qu'un littéral peut
s'élargir en chaîne quelconque en traversant une composition, et qu'Elysia cesse alors d'y voir un
nom de modèle.

Cette sous-question est donc renvoyée à la mesure, avec son oracle : le contrat OpenAPI doit rester
identique. La renvoyer est une décision, pas un trou — figer une forme non mesurée le lendemain du
jour où deux autres ont été démolies par la mesure serait incohérent.

**Le placement des routes d'identité** — utilisateurs, rôles, clés d'API — n'est pas tranché ici. La
mesure a montré que leurs handlers portent de la logique de rang, et que le rang est une donnée du
produit posée dans une forme commune : la difficulté est donc de frontière, pas de typage.

## Ce qui ressemble à une exception, et n'en est pas

| Cas | La règle qui le produit |
|---|---|
| Un paquet partagé finit par dépendre d'Elysia | §1 — il porte des routes ; l'alternative serait de ne pas en porter |
| Le paquet enregistre un nom de modèle qu'il ne définit pas | §3 — le socle impose le nom, le produit fournit la forme |
| Une brique dont les handlers n'utilisent rien du garde ne prouve pas le cas général | §4 — un oracle ne vaut que pour ce qu'il exerce ; la brique mesurée était la plus favorable |
