# Méthode de documentation

Avant d'écrire dans `docs-internal/`. Les entrées, selon ce qu'on ignore :

- **est-ce que ça s'écrit, et où ?** → §2
- **quelle nature répond à ma question ?** → §1
- **je sais où, pas comment ?** → §3, puis §4 pour ce qui vaut partout
- **est-ce que ça doit disparaître ?** → §5
- **c'est du code que j'écris, pas de la documentation ?** →
  [conventions de code](./conventions.md)

**Pour écrire, on ouvre le support qui porte la règle — jamais une décision.** Le journal explique
d'où une règle vient et ce qu'elle a écarté ; il ne la dicte pas, et il ne dit pas l'état courant du
système. On ne l'ouvre que pour comprendre, ou pour remettre une règle en cause.

**[G]** marque ce que `bun run docs-guard` refuse ; le reste relève de la relecture.

Le vocabulaire employé ici a un sens fermé. Un **verrou** est un mécanisme exécutable qui fait échouer quelque
chose : test, garde, vérification de types, contrainte de base. Un support **de référence** décrit le
présent et se réécrit, par opposition au **journal**, qui ne se réécrit pas. Une affirmation
**dérivable** est celle dont la négation se détecte sans jugement.

## 1. Les natures, et la question de chacune

| Nature | Répond à | Support | Se réécrit |
|---|---|---|---|
| **décisions** | **pourquoi** un choix a été fait | [`decisions/`](./decisions/README.md) | jamais |
| **architecture** | comment le système est fait **aujourd'hui** | [`architecture/`](./architecture/overview.md) | oui, en entier |
| **specifications** | ce que le système **garantit** | *déclarée, sans support* | oui |
| **operations** | ce qu'on fait sur une **instance qui tourne** | [`operations/`](./operations/release.md) | oui |
| **incidents** | ce qui s'est **produit**, et pourquoi | *déclarée, sans support* | jamais |
| **conventions de code** | comment on **écrit du code** ici | [`conventions.md`](./conventions.md) | oui |
| **méthode** | comment on **écrit de la documentation** ici | ce fichier | oui |
| **glossaire** | ce qu'un **mot** veut dire | [`glossaire.md`](./glossaire.md) | oui |

Trois supports ne sont pas des natures documentaires mais reçoivent de l'écriture :

| Support | Répond à | Où |
|---|---|---|
| **backlog** | ce qu'il reste à faire **avant la V1** | [`BACKLOG.md`](../BACKLOG.md) → un fichier par périmètre |
| **roadmap** | ce qui vient **après la V1** | [`ROADMAP.md`](../ROADMAP.md) → un fichier par produit |
| **charte** | ce qu'un paquet ou une application livre, et ce qu'il refuse | son `README.md` |

Le reste de ce qui s'écrit dans le dépôt ne relève d'**aucune** nature, et ne se lit pas comme de la
documentation :

| Support | Ce qu'il porte |
|---|---|
| [`AGENTS.md`](../AGENTS.md) | le manuel de l'agent. Il **route, il ne répond pas** : chaque règle vit dans sa nature, et `CLAUDE.md` n'est qu'un pointeur vers lui |
| [`README.md`](../README.md) racine | ce que voit un arrivant : les produits, le démarrage, les commandes, la structure. Aucun raisonnement — il renvoie à la nature qui le porte |
| `CHANGELOG.md`, [`.changeset/`](../.changeset/README.md) | l'historique des versions. **Écrits par l'outil**, à l'exception du résumé d'un changeset |
| une note de chantier, un relevé, un audit | **rien de tout cela ne vit ici.** Un artefact de travail n'a aucune autorité, ne se cite jamais par un lien — qui en ferait une cible qu'on n'ose plus supprimer — et ne survit pas à la tâche qui l'a produit. Ce qu'il apprend de durable se consolide dans la nature concernée **avant** qu'il disparaisse (§5) |
| [`docs/`](../docs/index.md) | la documentation consommateur (VitePress). **Hors de cette méthode** : sa tenue, et sa frontière avec la roadmap interne, sont un [chantier ouvert](./backlog/shared.md) |

## 2. Où va ce que je viens d'apprendre ?

**Étape 1 — est-ce que ça s'écrit ?**

- Si le choix **ferme une alternative** — quelqu'un de raisonnable prendrait-il l'autre chemin ? —
  c'est une **décision**. Elle va au journal, et les filtres ci-dessous ne s'y appliquent pas : une
  décision porte un *pourquoi*, pas une garantie.
- Sinon, une page de référence n'existe que si **aucun fichier ne porte la chose à lui seul**. S'il
  en existe un, ce fichier *est* la documentation ; une page n'en serait qu'une copie qui diverge.
- Une **spécification** exige en plus un **verrou nommé**, cité dans la page
  ([ADR-0068](./decisions/ADR-0068-une-nature-se-declare-un-dossier-se-merite.md) §5). Sans verrou,
  c'est une intention, donc une décision ou une ligne de backlog.

Deux refus valables partout :

- **on ne documente pas ce que le code dit.** Le lecteur principal est un agent, et il lit très bien
  le code ; ce qu'il ne peut pas reconstituer, c'est le *pourquoi*, les alternatives écartées et les
  mesures ;
- mais **un chemin de navigation n'est pas une duplication** : une page qui n'apporte aucun fait et
  route vers ceux qui existent est légitime.

**Étape 2 — convention ou spécification ?** Une spécification parle du **système**, une convention
parle de **celui qui écrit**.

| | Convention | Spécification |
|---|---|---|
| S'adresse à | qui **écrit** du code | qui doit savoir **ce qui tient** |
| Se dément par | un **diff** | un **bug** |
| Survit à une réécriture dans un autre langage | non | oui |

« Où placer un code de faute » est une convention ; « quels codes le contrat contient » est une
spécification. Les deux coexistent sans se périmer.

**Le verrou n'est exigé que de la spécification.** Une convention sans verrou reste légitime : elle
existe pour rendre le code propre, et une vérification qui arrive plus tard condamne le code produit,
jamais la règle. Ce qu'une convention non vérifiée ne peut pas, c'est se présenter comme une
garantie.

**Étape 3 — quel support ?** L'échelle est **section → fichier → dossier**, et on ne monte d'un cran
que quand la navigation le réclame. Un dossier à un fichier ne range rien. Une nature peut être
nommée sans avoir de support — c'est le cas de `specifications` et `incidents`.

Une règle réutilisable va dans [`conventions.md`](./conventions.md) si elle régit le **code**, dans
ce fichier si elle régit la **documentation**. Aucune ne va dans [`AGENTS.md`](../AGENTS.md) : il
route vers celle qui la porte, il ne la porte jamais.

## 3. Comment s'écrit chaque nature

### Une décision

**Où** `decisions/ADR-NNNN-<titre-en-français>.md`, plus une ligne dans
[l'index](./decisions/README.md). Le compteur est **unique et jamais renuméroté** ; le préfixe `ADR-`
est un **identifiant historique**, pas une restriction de sujet.
**Contient** le contexte qui l'a rendue nécessaire, les options envisagées, la décision, ses
conséquences. Les mesures qui l'ont tranchée, datées.
**Forme**

```
# ADR-000X — <titre>
Statut : accepté | proposé   ·   Date   [· <relation> ADR-00YY]
Portée : socle | <package> | échoppe | prisme          où vit le code concerné
Type   : Architecture | Produit | Exploitation | Convention | Méthode | Vocabulaire
                                                       quelle nature porte l'état courant
## Contexte            le problème / la contrainte
## Options envisagées
## Décision
## Conséquences        impacts, dette, suivis
## Détail (optionnel)  → lien vers le fichier détaillé
```

`Portée` et `Type` ne se confondent pas : l'une localise du code, l'autre nomme une destination
documentaire.

| `Type` | L'état courant de cette décision vit dans |
|---|---|
| `Architecture` | [`architecture/`](./architecture/overview.md) |
| `Produit` | *aucun support : la nature naît à sa première page (§1)* |
| `Exploitation` | [`operations/`](./operations/release.md) |
| `Convention` | [`conventions.md`](./conventions.md) |
| `Méthode` | ce fichier |
| `Vocabulaire` | [`glossaire.md`](./glossaire.md) |

Le champ est obligatoire. **Le support qui porte l'état courant se nomme dans le fichier**, sous
`## Détail` — `→ [<fichier>](<chemin>)` — et son absence dit qu'aucun ne le porte encore.

**Le fichier est la seule source de ces champs. La ligne d'index n'en est qu'une vue** : elle se
range dans la section de la `Portée`, reprend le `Type` et le `Statut` sans les dates, et ne
redit ni le support ni la portée, que le fichier porte seul :

```
| [NNNN](./ADR-NNNN-<titre>.md) | <titre> | <Type> | <Statut sans les dates> |
```

Un index qui ajoute au fichier devient une seconde source, et deux sources divergent — c'est
arrivé sur 66 lignes sur 72 avant qu'on ne les refonde.

**Écrit au passé daté.** Elle peut montrer une arborescence ou un chemin si c'est la photographie
qui rend la décision compréhensible, jamais comme l'état courant.
**Ne se réécrit pas** : une coquille et un lien mort se corrigent, une décision qui change s'écrit
dans une **nouvelle** décision. Un journal est immuable dans ses affirmations, pas dans ses
pointeurs.
**Le champ `Statut` a un vocabulaire clos** [G], et ce tableau en est la **seule source** : la garde
le lit ici, elle n'en tient aucune copie. Ajouter une forme, c'est ajouter une ligne — et rien
d'autre. Les segments se séparent par `·` ; `<cible>` est une référence à une autre décision,
`<date>` une date ISO, et une parenthèse peut préciser la portée d'une relation.

Le `⇄` déclare une **réciprocité** : à gauche la forme que porte la décision visée, à droite celle
que porte la décision qui agit. Une relation s'écrit des deux côtés, et dans les deux cellules
d'index correspondantes — c'est un seul fait, recopié là où on peut le lire
([ADR-0074](./decisions/ADR-0074-une-relation-s-ecrit-des-deux-cotes.md)). `déprécié` n'a pas de
réciproque : il ne nomme aucune décision d'en face.

| Segment | Ce qu'il dit |
|---|---|
| `accepté` | la décision vaut |
| `proposé` | elle est écrite, pas tranchée |
| `<date>` | quand elle l'a été ; `<date> → <date>` si l'instruction a duré |
| `**V2**` | l'horizon visé, quand ce n'est pas la V1 |
| `amendé en place le <date>` | le fichier s'est corrigé lui-même, avant qu'ADR-0060 ne l'interdise. Aucun nouveau ne s'écrit |
| `précisé par <cible>` ⇄ `précise <cible>` | la décision tient, sa portée s'étend |
| `corrigé par <cible>` ⇄ `corrige <cible>` | elle tient, **sauf** sur le point que la suivante rectifie |
| `remplacé par <cible>` ⇄ `remplace <cible>` | elle est morte |
| `déprécié` | elle n'a plus d'objet, et rien ne la remplace |

Le partage entre `précisé` et `corrigé` tient à une question : **une affirmation antérieure
devient-elle fausse ?** Non → `précisé`. Oui, mais la décision survit → `corrigé`. Oui, et elle ne
survit pas → `remplacé` ([ADR-0071](./decisions/ADR-0071-une-decision-peut-en-corriger-une-autre.md)).
**Une estimation d'effort n'est pas la décision.** Si une décision chiffre le travail qu'elle
demande — « à une ligne », « une demi-journée » —, ce chiffre se vérifie ou se donne pour ce qu'il
est. Non vérifié, il se lit au même rang que la décision et la fait paraître acquise : ADR-0003 a
annoncé un palier « à une ligne » qui en demandait trois et cassait le build ; sept semaines et
treize releases ont passé sans qu'il soit pris, alors que la décision, elle, était juste.

**Indésirable** : de la référence écrite là faute d'un autre endroit ; un état courant ; une
décision qu'on amende en place.

### Une page d'architecture

**Où** `architecture/<sujet>.md`
**Répond à** où une chose vit et pourquoi. Si l'information change quand on **renomme ou déplace un
paquet**, elle est ici ; si elle change quand on **modifie une signature**, elle est dans le README
du paquet ou dans le contrat généré.
**Contient** la structure et les frontières, avec un renvoi vers la décision qui a tranché — jamais
sa justification en double.
**Se remplace en entier**, jamais ne s'amende : git porte son historique.
**Gardé** [G], trois vérifications propres à cette nature : un chemin **enraciné** cité existe (un
fragment comme `model.ts` ne désigne rien sans jugement, il n'est pas vérifié) · la liste des paquets
correspond aux paquets découverts, dans les deux sens · une dépendance annoncée absente l'est
vraiment.
**Indésirable** : une doc de module tenue loin de son module — elle diverge ; un récit ; un compte
que rien ne vérifie.

### Une page d'operations

**Où** `operations/<geste>.md`
**Répond à** ce qu'on fait sur une instance qui tourne. **Destinée à qui exploite, pas au
contributeur** — l'en-tête le dit.
**Contient** la procédure, ses préalables, ce qui casse si on l'omet, et la commande exacte.
**Indésirable** : le raisonnement d'architecture, qui vit ailleurs.

### Une spécification

**Où** nulle part : la nature est déclarée, sans support
**Répond à** ce que le système garantit, quel que soit l'appelant : invariants, règles métier,
machines à états.
**S'écrit depuis le code et ses verrous**, jamais par copie d'une section de journal, et sur **deux
instanciations** au moins — sur une seule, elle promeut un particulier au rang de garantie, et reste
donc une décision jusque-là.
**Décrit ce qui est implémenté.** Ce qui est décidé sans être implémenté reste dans la décision.
**Naîtra à sa première page** ; d'ici là, la nature est nommée et rien n'affirme qu'un dossier
existe.

### Un récit d'incident

**Où** nulle part : la nature est déclarée, sans support
**Répond à** ce qui s'est produit, et pourquoi. Symétrique de la décision : l'une enregistre ce
qu'on a **voulu**, l'autre ce qu'on a **subi**.
**Ne se réécrit pas.** Le seul récit existant est une section de
[`operations/release.md`](./operations/release.md) ; un deuxième ouvre le support.

### Une ligne de backlog

**Où** `backlog/<périmètre>.md`
**Répond à** ce qu'il reste à faire avant la V1, et **rien d'autre** : ce qui vient après va en
roadmap, ce qu'on ne sait pas encore trancher va dans [sujets à
discussion](./backlog/sujets-a-discussion.md).
**Contient** *quoi* et *pourquoi*, en quelques lignes. Au-delà, le détail sort du fichier — décision
pour un *pourquoi*, règle réutilisable pour une convention ou pour la méthode, note supprimable pour un relevé.
**Forme** `- [ ] 🔴/🟠/🟡/⚪ **Titre.**` puis le corps. Le classement par périmètre et la légende
sont dans [BACKLOG.md](../BACKLOG.md).
**Une tâche n'est jamais dupliquée** entre les listes : un autre périmètre la cite comme dépendance.
**Indésirable** : un détail qui gonfle, une idée post-V1. Le sort d'une tâche finie est en §5.

### Une ligne de roadmap

**Où** `roadmap/<produit>.md`
**Répond à** ce qui vient après la V1. Ne porte **rien d'actionnable** : une tâche actionnable est
un backlog.
**Se destine à devenir publique** : ce qui y est écrit doit pouvoir être lu par un client.

### Une entrée de glossaire

**Où** `glossaire.md`
**Ferme un mot.** Un mot qui désigne deux choses entre dans « les mots surchargés » et ne s'emploie
plus jamais seul.
**S'ajoute quand une collision a coûté un aller-retour**, pas par exhaustivité.

### Une charte de paquet ou d'application

**Où** le `README.md` du paquet ou de l'application
**Répond à** ce que cette unité livre, et ce qu'elle refuse de faire. C'est la charte : ce qui change
quand une signature change vit ici, pas dans `architecture/`.
**Indésirable** : son arborescence, et le compte de ce qu'elle contient. Le code les dit, et ils
deviennent faux au premier fichier déplacé.

## 4. Ce qui vaut pour tout support

**Le temps de la phrase suit l'état de la chose.**

| État | Temps | Où |
|---|---|---|
| Construit | présent | le support de sa nature |
| Acté, pas construit | **futur déclaré**, avec le lien qui l'acte | idem, ou le backlog |
| Ni acté ni construit | — | rien ne s'écrit |
| Historique | passé daté | le journal seul |

Une phrase qui affirme au présent qu'une chose existe est vraie ou fausse ; l'intention ne la sauve
pas.

**Aucune affirmation datée dans un support de référence.** La mesure, le récit et l'état
d'avancement appartiennent au journal, ou au backlog qui les porte et les emporte avec la tâche.
Symptôme : une phrase dont personne ne saura, dans six mois, s'il faut la mettre à jour ou la
supprimer — « migration terminée », « mesuré à N erreurs ».

**La documentation nomme, elle ne dénombre pas.** Elle explique — une décision, un geste
d'exploitation —, elle décrit — une architecture —, elle liste — des surfaces, des valeurs permises.
Une liste sert le lecteur : il peut s'en servir. « Sept gardes », « cinq vérifications » ne lui sert
à rien, vieillit sans que rien ne le signale, et ce que le nombre prétendait garantir —
l'exhaustivité — est le travail d'une garde, donc du code. Un compte n'est admis que lorsqu'il est
**l'information elle-même**, ses membres nommés dans la même phrase.

**Un document figé porte sa date** — une décision, un récit, un audit, une note de chantier. Git
dit quand un fichier a bougé, jamais quand on a **arrêté** de l'écrire : cette date-là ne se déduit
de rien.

**Un support vivant ne se date pas.** Ce qu'une date à la main y donne est une **borne
inférieure** — « au moins le 20, peut-être après » — qui ne répond pas à la question qu'on se pose
en lisant : est-ce que je peux y croire ? Elle échoue en outre du mauvais côté, une page relue hier
mais datée du mois dernier se faisant ignorer.

**Une affirmation que la garde ne sait pas lire change de forme** — pas la garde. Si elle exige de
lire une négation ou de peser une intention : une liste plutôt qu'une phrase, l'exception à côté de
la liste plutôt que dedans.

**Gardé partout** [G] : tout lien pointe vers un fichier existant — journaux compris — et toute
commande `bun run …` citée hors du journal existe dans un `package.json` du dépôt. Les **ancres**, en
revanche, ne sont pas gardées : elles se vérifient à la relecture.

**Forme.** Un titre nomme, il n'ordonne pas. Un titre de section est un **point d'ancrage** : le
déplacer ou le reformuler casse les liens qui le citent — vérifier avant, réparer après. Une phrase,
une règle : trois règles empilées ne se citent pas en revue. Le libellé d'un lien nomme sa cible.

**Langue.** Français, y compris les titres et les messages de commit. Les identifiants de code, les
noms de fichiers et les noms de dossiers restent anglais.

## 5. Quand ça meurt

| Ce qui meurt | Quand | Comment |
|---|---|---|
| Une tâche de backlog | à sa clôture | supprimée, jamais cochée |
| Une note de chantier, un audit, un plan | avec la tâche qui la cite | supprimée |
| Une page dont le sujet a disparu | à la disparition | supprimée |
| Une spécification devenue fausse | quand un verrou tombe ou change | **corrigée depuis le code**, ou supprimée si la garantie n'existe plus |
| Une page d'architecture | quand la structure change | **remplacée**, jamais amendée |
| Une décision, un récit d'incident | jamais | une nouvelle décision corrige ou remplace |

Le `[x]` ne sert que de marqueur transitoire **à l'intérieur d'un chantier ouvert** ; à la clôture,
le bloc entier disparaît, cases comprises. **Avant toute suppression, consolider ce que le chantier
a produit de durable** — une règle, une décision. Après, la formulation n'existe plus.

## Avant de livrer

- [ ] aucun fait écrit ici n'est déjà porté en entier par un fichier ;
- [ ] une spécification cite son verrou et s'appuie sur deux instanciations ;
- [ ] chaque affirmation est au temps de son état ;
- [ ] aucune date, aucun compte, aucune mesure dans un support de référence ;
- [ ] les liens et les ancres résolvent, et `bun run docs-guard` passe ;
- [ ] ce que le chantier a produit de durable est consolidé, et ses notes supprimées ;
- [ ] la correction éditoriale se livre **en diff**, jamais en rapport.

## Ce qui est gardé

`bun run docs-guard` refuse ce qui est marqué **[G]**. Son périmètre est **clos** par
[ADR-0060 §4](./decisions/ADR-0060-natures-de-la-documentation.md), augmenté par
[ADR-0071](./decisions/ADR-0071-une-decision-peut-en-corriger-une-autre.md) : une affirmation n'est
gardée que si elle est **dérivable et volatile**. L'élargir demande une décision — gardée sans
frontière, une affirmation non dérivable produit du faux positif jusqu'à ce qu'on coupe la garde.
