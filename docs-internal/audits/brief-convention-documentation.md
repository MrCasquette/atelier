# Brief — convention de documentation et solde du contexte agent

> **Statut (2026-08-30) — première moitié livrée, seconde ouverte.** Artefact de travail, sans autorité : il
> transmet une analyse, il ne décide rien. Ce qu'il demandait d'écrire vit désormais dans la
> [méthode de documentation](../README.md) ; reste le solde du contexte agent, destiné à une session
> dédiée. Ce document meurt avec elle.
>
> Son cahier des charges est l'entrée 🔴 « Écrire la convention de documentation, et décharger le
> contexte de l'agent » du [backlog socle](../backlog/shared.md) — les deux tests et les deux filtres
> y sont déjà rédigés. Ce brief ajoute ce que le backlog ne dit pas : d'où ça vient, ce qui est déjà
> instruit, et les trois pièges.

## Pourquoi ce chantier veut une session à part

Ce n'est pas de la parallélisation de confort. Les deux moitiés de la tâche demandent exactement ce
qu'une session de développement n'a pas :

- **l'audit du corpus** veut une lecture large et *sans* le contexte du chantier en cours ;
- **le solde des mémoires** veut un œil neuf, parce que le contexte accumulé est précisément ce qui
  est biaisé. Une session ne peut pas juger sereinement ce qui, dans sa propre mémoire, est périmé.

**Précaution matérielle :** au moment d'écrire, la session de développement porte des commits non
poussés sur `main`. Deux agents dans le même répertoire de travail se marchent dessus au niveau de
git — index partagé, commits entrelacés — même sans toucher aux mêmes fichiers. Travailler dans un
**worktree** ou sur une branche.

## D'où vient cette analyse

Elle est née d'un chantier de code, pas d'une envie de ranger : le déplacement des routes de contenu
vers leurs paquets ([ADR-0069](../decisions/ADR-0069-une-route-partagee-recoit-une-decision.md),
[ADR-0070](../decisions/ADR-0070-un-produit-compose-son-vocabulaire-de-fautes.md)). La question « où
écrit-on ce qu'on vient d'apprendre » s'est posée quatre fois en trois jours, et a reçu quatre
réponses au jugé. D'où la convention.

Le classement des lecteurs, donné par l'auteur et qui gouverne tout le reste :

1. **le LLM** — lit tout, à froid, chaque session ;
2. **l'auteur** ;
3. **d'éventuels contributeurs**.

Ce classement a une conséquence qu'on lit rarement : **le LLM lit très bien le code.** Documenter ce
que le code dit déjà est du gaspillage pour le lecteur principal. Ce qu'il ne peut pas reconstituer,
c'est le *pourquoi*, les *alternatives écartées* et les *mesures* — donc le corpus de décisions paye,
et une page de référence ne paye que quand la chose est éclatée.

Corollaire : **le risque n'est pas le volume, c'est la péremption.** Un document faux est pire
qu'absent pour un LLM, parce qu'il le croit. Le dépôt en a deux preuves — une décision décrivant un
dossier disparu trois semaines plus tôt, et une page consommateur enseignant un geste qu'une décision
interdit.

## Ce qui est déjà instruit, et n'est pas à re-trouver

**Le partage spec / convention.** Une spec parle du **système**, une convention parle de **celui qui
écrit**. Deux tests qui donnent la même réponse :

- *se dément par un bug, ou par un diff ?*
- *survivrait-elle à une réécriture dans un autre langage ?*

Exemple tranché sur le chantier : « une frontière se paramètre sur la faute » est une **convention**
(un diff la trahit, elle meurt en Rust) ; « un refus traverse HTTP en union discriminée plate sur
`code` » est une **spec** (un bug la trahit, elle survit à tout).

**Les deux filtres anti-surcharge.** Un document n'existe que si les deux tiennent :

1. il est adossé à un **verrou nommé** — clause déjà posée par
   [ADR-0068](../decisions/ADR-0068-une-nature-se-declare-un-dossier-se-merite.md) §5 ;
2. **aucun fichier ne porte la chose à lui seul** — sinon ce fichier EST la documentation, et une
   page n'en serait qu'une copie qui diverge.

Le second filtre n'est écrit nulle part et c'est probablement l'apport principal de la convention.

**La date de dernière mise à jour**, proposée par l'auteur, sur les supports remplaçables. Signal
d'attention, **jamais certificat** : une page datée d'hier peut être fausse, une page de l'an dernier
peut être exacte. Elle dit « regarde ici en priorité ». C'est un pointeur, donc réparable, donc
admissible partout — y compris là où une affirmation datée ne le serait pas.

## Les trois pièges

**1. ADR-0068 se contredit sur `specifications/`.** Son §2 pose l'échelle *section → fichier →
dossier* et refuse qu'un dossier naisse pour une page — « un dossier à un fichier ne range rien ».
Son §5 fait pourtant de `specifications/` une exception, en anticipant un ensemble qui n'existe pas.
À instruire, pas à contourner.

**2. La question est peut-être déjà tranchée ailleurs, sans qu'on l'ait vu.** L'entrée « Dégonfler
les ADR obèses » du backlog socle envoie la référence d'ADR-0050 — **1 099 lignes**, le contrat de
faute complet — vers `architecture/`. Si c'est le bon geste, la nature `specifications` n'a jamais
lieu d'être. Vérifier avant d'ajouter une couche.

**3. Ne pas confondre « important » et « urgent ».** Cette convention n'est bloquante pour rien : son
contenu est capturé au backlog, et ce qui vient ensuite produit du code, pas de la documentation
nouvelle. Elle mérite d'être bien faite, pas d'être faite vite.

## Déclencheur proposé pour la nature `specifications`

Elle ne naît que si **trois sujets au moins** passent les deux filtres. Candidats plausibles : le
contrat de faute, le modèle de droits, le cycle de vie du contenu.

Si seul le premier passe, la question devient « quelle page dans `architecture/` », et la couche
n'existe jamais.

**L'arbitrage sur le contrat de faute lui-même vient après le contrat de faute de Prisme**, en cours
au moment d'écrire : avec une seule instanciation, la page décrirait Échoppe ; avec deux, elle décrit
le système. C'est la différence entre une référence et une spec.

## Le solde du contexte agent

Trois motifs de retrait, et le troisième est le gisement principal :

- **périmé** — la chose a changé ;
- **non activable** — rien n'en découle au moment d'agir ;
- **absorbé par le dépôt** — une mémoire qui redit une décision ne sert plus : elle double une source
  qui, elle, est gardée. Le dépôt a beaucoup absorbé ces derniers jours ; c'est probablement là que
  se trouve l'essentiel.

Le critère de conservation est celui du dépôt, transposé : une mémoire garde le **pourquoi** et le
**critère** ; le **quoi** et l'**état** appartiennent au backlog et au code.

Et pour la mémoire qui portera la convention : elle la **pointe**, elle ne la recopie pas. Recopier
ferait deux sources qui divergent, et chargerait le contexte de ce qu'un lien suffit à atteindre.
