# ADR-0068 — Une nature se déclare, un dossier se mérite

Statut : accepté · 2026-08-26 · précise [ADR-0060](./ADR-0060-natures-de-la-documentation.md)
Portée : socle
Type : Méthode

Précise [ADR-0060](./ADR-0060-natures-de-la-documentation.md) — qui a nommé cinq natures et leur a
donné cinq lieux — en disant ce qu'il n'a pas dit : **ce qui décide du support d'une nature**, où va
ce qui n'entre dans aucune des cinq, et sous quels noms tout cela se range. Il arbitre au passage une
contradiction interne d'ADR-0060, restée sans réponse : un ADR peut-il être corrigé pour réparer un
lien.

*Ce fichier inaugure le champ `Type` qu'il décide en §9.*

## Contexte

ADR-0060 a corrigé un déséquilibre de **structure** : trop de journal, pas assez d'état courant. Le
même mécanisme s'est rejoué depuis sur trois objets qu'il n'avait pas vus, et un quatrième constat
dit comment ne pas le corriger.

### Un nom plus étroit que sa nature

`runbook/` porte trois fichiers, 221 lignes, et **trois natures** : une description de mécanique
(`pipeline-release.md`, qui n'est pas une procédure), une procédure (`sauvegarde.md`, plus
l'invariant de release), et un récit daté (le post-mortem 0.4.0 et le plan de tests qui l'aurait
attrapé). Le mot « runbook » ne nomme que la deuxième. La question qui mène à ce dossier, dans
`AGENTS.md` comme dans ADR-0060, était déjà plus large : « comment on publie et **exploite** ».

### Un angle mort dans le test de rangement

Le test d'ADR-0060 §5 est binaire : ce qui change quand on **renomme ou déplace un paquet** est de
l'architecture ; ce qui change quand on **modifie une signature** vit dans le README du paquet ou
dans le contrat généré. Une règle métier ne tombe dans aucune des deux branches : « le contrat de
faute est une union discriminée plate sur `code` », « l'Administrateur est défini par soustraction »,
« l'espace des ressources est ouvert sous le préfixe `entity:` » survivent à tout renommage et à
toute signature.

Faute de branche, ces règles se sont écrites dans les ADR — c'est-à-dire au passé daté, dans des
documents qui n'ont pas le droit de se corriger :
[ADR-0050](./ADR-0050-exception-jamais-reponse-http.md) §5,
[ADR-0047](./ADR-0047-autorite-principal.md), [ADR-0038](./ADR-0038-ressources-ouvertes-delegation.md).

Le symptôme est daté et vérifiable : `backlog/prisme.md` cite un `ADR-0050-contrat-de-faute.md` qui
n'a jamais existé. Quelqu'un a cherché une page absente, et lui a donné son nom avant de l'écrire.

### Un journal logé dans une référence

Le post-mortem 0.4.0 vit dans `release-runbook.md`. Ce n'est pas de l'exploitation : personne ne
l'exécute. C'est le récit d'un événement subi, rangé dans un document qu'on ouvre pour agir — la
même faute de rangement que les deux précédentes, sur un troisième objet.

### Et le risque symétrique

De ces trois constats, la conclusion facile serait « trois natures de plus, donc trois dossiers de
plus ». Le corpus est tenu par une personne : une centaine de fichiers de documentation, six
dossiers. **Un dossier à un fichier ne range rien — il annonce un ensemble qui n'existe pas.** C'est
le défaut qu'ADR-0060 avait déjà écarté en refusant arc42 et C4 appliqués à la lettre (« douze
fichiers dont huit vides »), et qu'il faut refuser une seconde fois, cette fois contre soi-même.

## Décision

### 1. Nature et support sont deux questions distinctes

| Question | Ce qu'on y répond | Coût de l'erreur |
|---|---|---|
| **Nature** | quelle autorité ce texte a-t-il ? | un document prend l'autorité de son voisin — un récit devient une référence, une règle devient une décision |
| **Support** | où le poser physiquement ? | un dossier à un fichier fait croire à un ensemble ; l'étalement d'un corpus tenu par une personne |

**Une nature se déclare dès qu'elle est comprise** : ça coûte une ligne, et ça empêche le rangement
par défaut. **Un support se mérite.** Les deux questions ne se répondent pas ensemble.

Ce n'est pas neuf : ADR-0060 §8 a déjà gardé `conventions.md` et `glossaire.md` **à plat** — deux
natures pleines, deux fichiers, zéro dossier.

### 2. L'échelle des supports, et on ne saute pas d'étage

> **section → fichier → dossier.** Le passage à l'étage suivant se paie par un besoin de
> **navigation**, jamais par une envie de rangement.

Corollaire de nommage, lu dans l'arbre existant plutôt qu'inventé :

- une nature portée par **un document unique** se nomme par son fichier — `conventions.md`,
  `glossaire.md` ;
- une nature portée par **plusieurs documents nommés par leur sujet** demande un dossier, qui porte
  alors la nature que les noms de fichiers ne disent pas — `adr/`, `architecture/`, `backlog/`.

Un seul sujet ne demande donc pas un dossier : il demande un **foyer**.

### 3. Les quatre questions, et les deux critères qui les rendent opposables

1. Cette information mérite-t-elle d'être conservée ?
2. A-t-elle déjà un **foyer naturel** ?
3. Sinon, forme-t-elle un **ensemble** ?
4. Alors seulement : un support propre, au plus petit étage qui la porte.

Sans critère, les questions 2 et 3 se répondent au ressenti. Donc :

> **Un foyer est naturel quand le lecteur qui a besoin de l'information passe déjà par là.** « On
> peut toujours le mettre là » n'est pas un foyer, c'est une cachette.

> **Un ensemble existe quand ses membres se ressemblent plus entre eux qu'avec leur voisin actuel**,
> au point qu'on veuille lire la série plutôt qu'un document.

### 4. `runbook/` devient `operations/`, à plat

La nature était déjà plus large que le nom (cf. Contexte). Le dossier accueille la mécanique de
publication, les procédures, la topologie d'exploitation et, plus tard, le diagnostic.

`pipeline-release.md` et `release-runbook.md` fusionnent en un `release.md` : deux documents qui
s'ouvrent en se renvoyant l'un à l'autre décrivent le même geste, et divergeaient déjà — le premier
listait cinq unités de release, le second trois.

**La frontière, sans quoi `operations/` deviendra le dossier de « ce qui touche au déploiement »,
c'est-à-dire un `utils/`** au sens de [conventions § Où vit un fichier](../conventions.md) :

> `architecture/` dit **comment le système est fait**. `operations/` dit **ce qu'on fait sur une
> instance qui tourne** — publier, sauvegarder, restaurer, diagnostiquer.

En conséquence, `distribution.md` (quel artefact part par quel canal, et pourquoi) et `ports.md`
(qui possède un port) restent dans `architecture/` : ce sont des questions d'appartenance, pas
d'exploitation.

**À plat, et le sous-dossier prévisible n'est pas celui qu'on croit.** Un `runbooks/` n'accueillerait
que trois à cinq procédures stables, et laisserait les deux autres natures du dossier sans nom. La
seule catégorie dont la cardinalité croît par construction est celle des récits — un par incident —
et elle est traitée en §5.

### 5. Deux natures déclarées, zéro dossier créé

**`specifications` — ce que le système garantit.** Invariants, règles métier, machines à états,
contrats de faute : ce qui reste vrai quel que soit l'appelant.

> Une spec décrit ce qui est **implémenté** et tenu par un **verrou nommé**. Ce qui est décidé sans
> être implémenté reste dans l'ADR ; ce qui reste à faire est au backlog.

La clause du verrou reprend une leçon déjà acquise — un invariant énoncé sans verrou exécutable est
une intention, pas une garantie. La clause de l'implémenté ferme le seul vrai risque du mot
« specification », qui est d'aimanter le futur : [ADR-0031](./ADR-0031-i18n-champs-localises.md)
décide une i18n **non implémentée**, et une spec qui la décrirait serait fausse.

*Support* : aucun aujourd'hui. Sa première page échouera à la question 2 — le contrat de faute n'a
pas de foyer, ni dans `architecture/` qui parle de structure, ni dans une charte de paquet puisqu'il
traverse le socle, l'API, l'administration et la CLI. Comme ses pages sont nommées par leur sujet et
trop longues pour se concaténer, elle naîtra directement dans `specifications/`. **Pas avant.**

**`incidents` — ce qui s'est produit, et pourquoi.** Deux journaux symétriques, qui ne diffèrent que
par leur sujet : l'ADR enregistre ce qu'on a **voulu**, le récit d'incident ce qu'on a **subi**. Ni
l'un ni l'autre ne se réécrit.

Ce qui le sépare d'un audit, et qui explique pourquoi l'un est permanent quand l'autre est à solder :

| | audit | incident |
|---|---|---|
| Décrit | un **état** à une date | un **événement** qui a eu lieu |
| Devient faux | oui — l'état change, il faut redécouvrir | jamais |

Deux clauses, sans lesquelles la nature dérive vers ce qu'`audits/` est devenu :

- **On n'y range que ce qui a eu lieu** — jamais une inquiétude sur ce qui pourrait arriver.
- **La leçon quitte le récit ; l'histoire y reste.** Une règle part dans `conventions.md`, un verrou
  devient une garde ou un test, un état courant part en spec. Le dépôt en a déjà la preuve :
  l'incident 0.4.0 a produit le gate T2–T5 et `drift-guard`, et c'est là que la leçon agit.

*Support* : aucun. Le post-mortem 0.4.0 **a** un foyer naturel — celui qui s'apprête à publier ouvre
le document de release, et y lire pourquoi le gate existe arrive au bon moment. L'échelle, avec ses
déclencheurs :

| Quand | Support |
|---|---|
| un seul récit, qui porte sur la release | section de `operations/release.md` |
| un deuxième, surtout s'il ne porte pas sur la release | `docs-internal/incidents.md`, entrées antéchronologiques |
| quand ce fichier cesse de se lire d'un trait | `docs-internal/incidents/` |

C'est le voisinage qui décide, pas le compteur : deux récits de release restent ensemble dans
`release.md`. Un récit se nomme par sa date et son objet — son identité est temporelle, pas
séquentielle : aucun compteur façon ADR.

### 6. La frontière avec la documentation consommateur

`docs/` porte une sixième nature, jamais nommée jusqu'ici parce que le mot « publique » a cessé
d'être vrai quand le dépôt est passé en privé.

| | interne — `specifications/` | consommateur — `docs/` |
|---|---|---|
| Répond à | ce que le système **garantit** | ce qu'on **peut en faire** |
| Point de vue | du système | de celui qui agit |
| Autorité | le code et les tests ; la page cite son verrou | dérive de l'interne |

> **Le test : si la phrase reste vraie alors que personne n'utilise le produit, elle est interne.**

« Le stock se décrémente atomiquement à la capture » reste vraie sans utilisateur. « Pour rembourser
une commande, ouvrez la commande puis cliquez sur Rembourser » n'existe que pour un humain.

La relation est une **dérivation, pas un remplacement** — le dépôt l'applique déjà aux roadmaps
([ROADMAP.md](../../ROADMAP.md) : « la seconde dérive de la première, elle ne la remplace pas »). Et
la non-duplication en découle : une page consommateur énonce l'effet en une phrase et renvoie ; elle
ne redémontre jamais la règle. C'est ce qui a manqué à `docs/admin/`, qui a divergé jusqu'à
enseigner un geste qu'un ADR interdit.

`docs/` est gelée jusqu'à la V1. La frontière est posée maintenant pour que sa reprise **dérive d'une
source** au lieu d'être réécrite d'intuition — c'est cette réécriture qui la périme en huit mois.

### 7. Les dossiers sont en anglais, les fichiers en français

La règle de langue d'`AGENTS.md` dit « tout est en français », et excepte le code — « identifiants,
API, **noms de fichiers** ». Un dossier de documentation nomme une **nature** : c'est une convention,
au même titre qu'un identifiant. Un fichier porte du texte.

Ce n'est pas une exception à la règle de langue, c'en est la **portée**, et l'arbre l'applique déjà
sans l'avoir écrit : aucun dossier n'a de nom français (`adr`, `architecture`, `audits`, `backlog`,
`roadmap`, `runbook`), aucun fichier de contenu n'a de nom anglais. On l'écrit pour ne pas le
rediscuter à chaque dossier — c'est ce débat, tenu deux fois, qui a produit cette ligne.

### 8. L'autorité migre par renvoi, jamais par campagne

- **Les ADR existants restent l'historique** et gardent l'autorité sur le *pourquoi*. Aucun n'est
  réécrit, aucun n'est retiré du corpus.
- **Ce qui est de la référence part quand un chantier le traverse**, une page à la fois. Le geste
  était déjà autorisé par ADR-0060 (« l'ADR garde sa décision et un renvoi ») : ce qui manquait
  n'était pas la règle, c'était la destination.
- **Une page de spec s'écrit depuis le code et les tests, jamais par copie d'une section d'ADR.**
  Copier importerait dans l'état courant une assertion peut-être déjà périmée — le défaut
  d'[ADR-0011](./ADR-0011-adapters-providers.md), qui décrivait un dossier disparu trois semaines
  plus tôt. Le renvoi se pose **après** vérification, pas avant.
- **Aucune passe de corpus.** Le critère n'est pas la taille d'un ADR mais l'usage : *quelqu'un
  ouvre-t-il celui-ci pour agir aujourd'hui ?* Trois qualifient, chacun sur preuve — ADR-0050
  (`conventions.md` renvoie déjà à son §7, et un lien mort réclame son §5), ADR-0047 et ADR-0038. Les
  autres sont gros parce qu'ils décidaient de choses grosses ; on ne les touche pas.

### 9. Le journal s'appelle `decisions/`, ses fichiers gardent `ADR-`

Un audit des 67 fichiers a mesuré ce que le dossier contient vraiment : **37 décisions
d'architecture, 30 qui n'en sont pas** — 16 de produit, 6 d'exploitation, 4 de convention, 3 de
méthode, 1 de vocabulaire. Le nom du dossier affirmait donc quelque chose de faux à 45 %, et §7 pose
qu'un dossier nomme une **nature** : celle-ci est « les décisions », pas « les décisions
d'architecture ».

**Le dossier est renommé** (173 références, 39 fichiers : ce sont des chemins, donc des pointeurs).
**Les fichiers ne le sont pas** : la forme `ADR-NNNN` apparaît **1 780 fois dans 327 fichiers** —
446 pointeurs, mais **1 334 citations** en prose ou en commentaire, où elle nomme une décision : une
affirmation, pas un pointeur. Elle est de surcroît sortie du dépôt — **138 occurrences dans la source
de trois paquets publiés**, propagées jusqu'à l'OpenAPI servie et au SDK figé — et **136 messages de
commit** la citent sans pouvoir être réécrits. Le préfixe est un
**identifiant**, du même statut que « RFC » à l'IETF, qui numérote des standards, des documents
informationnels et des plaisanteries sans jamais changer de sigle. Le glossaire ferme le mot ; deux
préfixes sur un compteur unique sont exclus.

**Un champ `Type`, en tête, à côté de `Portée`.** Union fermée — la liste est décidée ici, donc elle
ne s'ouvre pas ([conventions § Un registre, pas une union fermée](../conventions.md)) :

| `Type` | Quelle nature porte l'état courant de cette décision |
|---|---|
| `Architecture` | `architecture/` |
| `Produit` | `specifications/` |
| `Exploitation` | `operations/` |
| `Convention` | `conventions.md` |
| `Méthode` | `AGENTS.md` |
| `Vocabulaire` | `glossaire.md` |

> **`Type` dit quelle nature porte l'état courant. `Portée` dit où vit le code concerné.** Une
> destination documentaire et une localisation dans le dépôt : deux axes, jamais le même.

Le critère qui a fermé cette liste est celui du résidu : **une valeur qui n'a pas de destination
unique n'est pas un type, c'est un `misc/`**. Une première rédaction proposait `Gouvernance` ; elle
recouvrait une politique de publication, une grammaire d'outillage et le système documentaire —
trois objets sous un mot, exactement le défaut que `conventions.md` apprend à reconnaître. Elle a été
dissoute en `Exploitation` et `Méthode`, qui ont chacune une destination.

Le champ est donc **auto-vérifiant** : un `Type` sans destination signale une nature manquante ou un
champ mal rempli, et la liste des dégonflages restants se lit par `grep` au lieu de se re-auditer.

*Sur les trois décisions de `Type: Méthode`, `Portée : socle` est un défaut faute de code concerné,
pas une affirmation sur le socle.*

**Application** : le champ est obligatoire à partir de cet ADR. Les 67 antérieurs ne sont pas touchés
— l'index porte la colonne (il est édité de toute façon), et le champ se rétro-remplit quand un
fichier est ouvert pour une autre raison. C'est §8 appliqué à la métadonnée.

## Ce qui ressemble à une exception, et n'en est pas

Trois cas où les règles ci-dessus donnent une réponse inattendue. Chacun est une **application** du
critère, pas une dérogation — et les distinguer compte, parce qu'une dérogation qu'on ne nomme pas se
réplique par imitation.

| Cas | La règle qui le produit |
|---|---|
| `conventions.md` et `glossaire.md` n'ont pas de dossier | §2 — une nature portée par un document unique se nomme par son fichier |
| `specifications/` naîtra dossier dès sa première page, `incidents` non | §3 — même test, entrées différentes : la spec échoue à la question 2, le récit d'incident y réussit |
| Le post-mortem 0.4.0 reste dans un document d'exploitation | §3 — le foyer naturel prime sur la parenté de nature tant qu'aucun ensemble n'existe |

Le deuxième cas est le plus instructif : deux natures déclarées le même jour reçoivent deux réponses
opposées. C'est ce qui distingue un critère d'une préférence.

## Ce qu'un journal interdit, et ce qu'il n'interdit pas

Cet ADR a d'abord été écrit avec une exception : les journaux seraient exemptés de la garde de
liens, puisqu'ils ne se réécrivent pas. La vérification l'a démentie, et ADR-0060 se contredisait
sur ce point sans que personne l'ait arbitré.

- Son §2 range « coquille, **lien mort**, formulation » parmi les modifications **autorisées**.
- Sa section Conséquences dit l'inverse : « les ADR gardent leur lien… un journal ne se réécrit pas
  pour réparer un chemin ».

**La pratique avait tranché pour le §2, en silence** : le commit qui a implémenté ADR-0060 a réparé
**17 ADR**, une ligne chacun (`../reference/…` → `../architecture/…`, `../release/…` →
`../operations/…`). Le corpus ne porte aujourd'hui **aucun lien mort**, sur 52 liens sortants et 255
liens internes.

### La ligne, et elle passe à l'intérieur du fichier

> **Un journal est immuable dans ses affirmations, pas dans ses pointeurs.**
>
> Un lien est une aide à la navigation : le réparer ne change rien à ce qui a été décidé ce jour-là.
> Un chemin cité **en prose** est une affirmation datée : il ne se répare jamais.

Il n'y a donc **aucune exemption** de journal, et deux vérifications distinctes là où j'en voyais
une :

| Vérification | `architecture/` · `conventions` · `glossaire` · index | `decisions/` · récits d'incident |
|---|---|---|
| Les **liens** résolvent | oui | **oui** — ils sont réparables (ADR-0060 §2) |
| Les **chemins cités en prose** existent | oui (ADR-0060 §4 le prescrit) | **jamais** — ce sont des photographies datées (ADR-0060 §3) |

La règle sous-jacente reste celle que je croyais appliquer — *on ne garde que ce qu'on a le droit de
corriger* — mais son domaine n'est pas le fichier : c'est la **phrase**. Un journal donne le droit de
corriger ses pointeurs, jamais ses affirmations.

### Ce qui menace vraiment la navigabilité

Deux vecteurs, qu'une exemption aurait masqués tous les deux.

**Le libellé survit à la cible.** La réparation de 2026-08-20 en a laissé la trace telle quelle :
`[api-keys.md](../architecture/cles-api.md)`, `[lexique-prisme.md](../glossaire.md)`. Le lien
fonctionne, le nom affiché désigne un fichier disparu. C'est mécaniquement vérifiable — *un libellé
qui a la forme d'un nom de fichier correspond au basename de sa cible* — donc gardable au sens
d'ADR-0060 §4.

**La suppression ne se répare pas.** Réparer suppose une cible. **Huit liens du journal pointent vers
`audits/`**, dossier destiné à être soldé. D'où la clause, qui est une règle de suppression et non
une exception de garde :

> **Un document cité par un journal ne se supprime pas sans laisser, à l'endroit qui le cite, une
> annotation datée disant où son contenu a survécu — ou qu'il n'a pas survécu.**

Le dépôt possède déjà le geste : ADR-0011 porte, ajoutée le 2026-08-20, une parenthèse datée qui dit
que le chemin décrit n'existe plus, **sans toucher au texte d'origine**. L'aide vit au point exact où
le lecteur se perd — comme le garde-fou vit au point exact où la faute se commettrait
([ADR-0053](./ADR-0053-commentaire-passe-agissant.md)). C'est ce qui a fait écarter une carte de
redirections tenue à part : personne ne la lit au moment où il est perdu.

## Ce qui a été écarté

**Élargir `architecture/` au comportement.** Son test — « où vit une chose et pourquoi » — perdrait
son tranchant, et c'est lui qui rend le dossier utilisable. Deux natures voisines valent mieux
qu'une nature floue.

**Laisser le comportement dans les ADR et l'assumer.** Un journal ne se corrige pas : l'état courant
y ment silencieusement. C'est précisément le défaut qu'ADR-0060 avait diagnostiqué, et qui s'est
rejoué sur un autre objet faute de destination.

**Un dossier par nature reconnue.** Huit dossiers pour une centaine de fichiers, dont deux à un
fichier. Le corpus est tenu par une personne : l'étalement coûte plus que le rangement ne rapporte.

**Un sous-dossier `runbooks/` dans `operations/`.** Il n'accueillerait que trois à cinq procédures
stables et laisserait les deux autres natures du dossier sans nom. Le découpage aurait déplacé la
question sans la traiter.

**Une campagne de migration du corpus vers les nouvelles natures.** Elle produirait des pages écrites
depuis des ADR plutôt que depuis le code, c'est-à-dire des affirmations recopiées sans être
vérifiées — cf. §8.

**`exploitation/` plutôt qu'`operations/`.** Le français est la langue des natures dans ce dépôt
(« comment on publie et exploite »), mais un nom de dossier est une convention et non de la prose —
§7.

**Des sous-dossiers par type dans `decisions/`.** Une décision porte souvent deux types — ADR-0050
est architecture, convention et spécification à la fois : un dossier force un choix qui n'existe
pas. Et un type se requalifie (celui-ci vient d'un audit, pas d'une révélation) : dans un dossier,
requalifier déplace le fichier et casse des pointeurs vers un journal ; dans un champ, c'est une
ligne. S'y ajoute que le compteur unique suppose une liste plate, et que personne ne parcourt « toutes
les décisions d'exploitation » — on parcourt par portée, ce que l'index fait déjà.

**Renommer les 68 fichiers en `DR-NNNN`.** 1 780 occurrences dans 327 fichiers, dont 1 334 citations
— c'est réécrire des affirmations, ce que §« Ce qu'un journal interdit » exclut, et le dépôt vient de
trancher le même cas en sens inverse : au renommage de `@mrcasquette/content`, le journal a **gardé**
l'ancien nom, jusque dans le titre d'ADR-0012, quand les documents vivants prenaient le nouveau.

S'y ajoutent deux coûts qui sortent du corpus. L'identifiant a **fui dans les artefacts** — 138
occurrences dans la source de `atelier-content`, `atelier-prose` et `echoppe-client`, propagées à
l'OpenAPI servie et au SDK généré : les toucher réveille `release-coverage` et coûte trois versions
npm pour un changement de commentaire. Et **136 messages de commit** citent la forme `ADR-NNNN` sans
pouvoir être réécrits : la couture existerait de toute façon, hors du corpus.

**Renommer tout sauf la prose du journal.** La forme la moins contradictoire, et pourtant écartée :
elle donnerait **deux identités permanentes à une même décision** — le fichier `DR-0050` et les 410
citations `ADR-0050` que le journal conserverait. Un sigle historique explicitement défini coûte
moins qu'un doublon d'identité entretenu par une note d'alias.

**Adopter `DR-` pour les seuls fichiers à venir.** Le plus tentant, et le plus trompeur : **la couture
daterait un changement qui n'a pas eu lieu.** Elle laisserait croire qu'avant cet ADR le corpus était
architectural — or 30 des 67 antérieurs ne le sont pas. Elle encoderait l'erreur au lieu de la
corriger, et laisserait `grep 'ADR-0069'` sans réponse pour une décision qui existe.

**Une carte de redirections tenue à part** (`deplacements.md`). Elle duplique ce que git sait, demande
son propre entretien, et n'est pas lue au moment où quelqu'un se perd — cf. § Ce qu'un journal
interdit.

## Conséquences

- **La passe minimale ne crée aucun dossier.** Elle en renomme **deux, dans le même geste** :
  `runbook/` → `operations/` (22 références) et `adr/` → `decisions/` (173 références, 39 fichiers,
  dont 14 README de paquets et `scripts/reserved-space.ts`). Séparer les deux chantiers paierait deux
  fois la même perturbation. S'y ajoutent la fusion des deux documents de release et la mise à jour
  d'`AGENTS.md`, `README.md`, `BACKLOG.md`, `ROADMAP.md`, `conventions.md`, `architecture/`, les
  backlogs, un workflow et deux fichiers de test de l'API.
- La table des natures d'`AGENTS.md` passe de cinq à **sept** lignes, dont **deux sans dossier**. Le
  nombre de dossiers ne bouge pas, et baissera d'un quand `audits/` sera soldé.
- L'index gagne une colonne `Type` pour les 67, perd sa phrase d'ouverture — il s'annonçait
  « référence unique et centrale » là où ADR-0060 dit **journal**, et c'est cette phrase, bien plus
  que le sigle, qui envoyait chercher l'état courant dans le corpus.
- Le glossaire ferme `ADR` : un préfixe de numérotation, dont la portée dépasse l'architecture.
- La garde documentaire d'ADR-0060 §4 devient écrivable. Elle s'écrit **après** les renommages —
  sinon elle naît rouge — et vérifie les liens **partout**, y compris dans le journal, mais n'y
  vérifie jamais les chemins cités en prose.
- Le solde d'`audits/` est conditionné : huit liens du journal le citent, et rien ne se supprime sans
  l'annotation datée exigée plus haut.
- `audits/` reste inchangé et transitoire : ce n'est pas une nature, c'est une dette à solde nul.
  `incidents` ne le remplace pas ; la première clause de §5 l'en empêche explicitement.
- Le dégonflage d'ADR-0050 cesse d'être bloqué : son §7 a un foyer (`conventions.md`, qui pointe déjà
  vers lui), son §5 en aura un le jour où la première spec s'écrit. Ses notes d'implémentation datées
  restent — c'est du journal, à sa place.

## Critère de réouverture

Deux signaux, opposés, qui appellent des réponses opposées :

- **Un dossier à un fichier qui le reste.** La nature n'en était pas une, ou son foyer existait. Le
  support redescend d'un cran ; on ne le laisse pas en place « au cas où ».
- **Un document qu'on ne sait pas ranger, deux fois de suite, sur le même genre de contenu.** C'est
  qu'une nature manque — pas qu'il faut l'écraser dans la plus proche.
