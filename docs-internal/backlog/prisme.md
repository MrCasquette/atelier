# Backlog — Prisme

Travail propre au CMS Prisme. La [roadmap produit](../roadmap/prisme.md) décrit les jalons ;
ce fichier ne contient que les actions V1 encore ouvertes, et l'après vit dans la même
roadmap, § V2. Les packages réutilisables vivent dans le
[backlog shared](./shared.md).

## V1 — prouver le produit headless

**Le vertical slice vient tôt**, juste après les quatre chantiers de forme du
[backlog socle](./shared.md#lordre-du-moment). Deux raisons, dans l'ordre de force :

1. **Il débloque l'identité.** [ADR-0051](../decisions/ADR-0051-garde-credentials.md) conditionne
   explicitement le choix du mode — garde locale, OIDC, service géré — à l'existence de **deux
   usages réels**. Prisme est ce second usage : sans lui, la décision ne s'instruit pas, quel que
   soit le temps qu'on y passe.
2. **Les décisions suspendues au second consommateur attendent avec elle** : l'injection DB, la
   fusion des petits paquets, la réorganisation des domaines internes.

Il ne conditionne en revanche **pas** la V1 stable d'Échoppe, qui ne promet que ses surfaces
publiées ([ADR-0023](../decisions/ADR-0023-versioning-tags.md), amendement). Prisme prouve l'architecture,
pas le contrat.


### L'ordre du moment (décidé le 2026-12-03)

Les tranches 1 (socle) et 2 (médias) sont faites. Avant la tranche 3, dans cet ordre :

1. **Remettre ce backlog à jour** — fait le 2026-12-03.
2. **Fignoler les restes des tranches 1 et 2** :
   - le rendu des directives du texte enrichi (dessin de l'aperçu, directives du noyau sans rendu ;
     la piste « composants au cas par cas » touche la prose partagée avec Échoppe) ;
   - refuser de supprimer un média ou une page qu'une autre page emploie — fait le 2026-12-03,
     l'outil de remplacement est au backlog ;
   - brancher chez Échoppe la vérification des liens — fait le 2026-12-03.
     **Pas** l'adoption de la médiathèque commune par Échoppe : elle demande de décider ce qu'Échoppe
     admet (ses factures sont des médias), elle reste après Prisme ;
   - la page d'accueil de l'administration — faite le 2026-12-03 : salutation, adresse du site (ou
     « à remplir »), et le compte des pages, des médias, des blocs et des composants réutilisables,
     chacun menant à son écran (`GET /dashboard`). Les autres cartes viendront, dont le
     référencement une fois retravaillé côté pages.
3. **Trancher Storybook ou Histoire**, renseignement fait : l'activité d'Histoire n'avait pas été
   vérifiée, seulement supposée. Critères : maintenance réelle en 2026, Vue 3 et Vite, accessibilité
   (axe), la matrice des six thèmes, et le statut `mvp/fait/atelier` qui reste dans le composant
   (un script le lit, pas de liste recopiée). Mérite un ADR (ADR-0078 s'y prolonge).
4. **Finir `@repo/ui`** avec cet outil : les composants existants y entrent, la garde des contrastes
   sur les six combinaisons, la commande qui liste les composants encore `mvp`, l'audit de la police,
   et le passage de `mvp` à `fait`. Borné aux composants qu'un écran emploie : on n'en crée pas
   d'avance ([ADR-0078](../decisions/ADR-0078-un-paquet-d-interface-commun-des-accents-au-choix.md)).
5. **Alors seulement, la tranche 3** : entités et menus (les réglages du site sont faits).

- [ ] 🔴 **Poursuivre le vertical slice.** Le squelette boote (2026-08-24) : `prisme-core` possède
  ses migrations — dix-sept tables, aucune du commerce —, `prisme-api` sert `/`, `/-/health` et
  `/-/docs` sur le rang 1, applique ses migrations au boot et refuse de démarrer sans
  `DATABASE_URL`. `product-isolation` garde enfin une vraie frontière.

  **Le contrat de faute est fait** (2026-08-28) : `@prisme/core` compose `PrismeResource` — les vingt
  ressources des huit paquets partagés, aucune de commerce —, `PrismeRank`, et instancie la fabrique
  du socle ([ADR-0072](../decisions/ADR-0072-un-vocabulaire-se-ferme-a-la-fabrique.md)).
  `apps/prisme-api` le décrit en TypeBox sous quatre gardes de compilation et le publie comme modèle
  nommé. Prisme peut donc monter une route partagée
  ([ADR-0069](../decisions/ADR-0069-une-route-partagee-recoit-une-decision.md) §3).

  Une seule anticipation y est assumée et attend sa mesure : `PrismeRank` déclare `first_rank` alors
  qu'aucune clé de rôle de premier rang n'existe encore côté Prisme — c'est l'auth admin qui le
  vérifiera.

  **L'auth d'administration est faite** (2026-08-28), sur la garde locale existante : `@prisme/core`
  compose son vocabulaire RBAC — onze ressources, aucune marchande —, `prisme-api` enregistre ses
  principaux (`admin`, plus le repli `public`), expose `/auth/login`, `/auth/me`, `/auth/logout`, et
  amorce son propriétaire par `admin:create` (ADR-0057). Les connexions et déconnexions sont
  journalisées. Quatre extractions de deuxième occurrence l'ont accompagnée plutôt que des copies :
  les en-têtes de sécurité et les aides cookie vers `@repo/http`, le déroulé d'amorçage et le
  journal d'audit vers `@repo/auth`. Un test de bout en bout ouvre, lit et ferme une session sur un
  vrai serveur, et vérifie que le journal l'a retenu.

  **Les clés d'API suivent** (2026-08-28) : un CMS headless n'a pas d'autre façon de laisser un
  front ou une CI lire et écrire sans session humaine. Le service descend dans `@repo/auth`, avec la
  table qui y vivait déjà — trois lignes sur cent trente appartenaient à Échoppe. Prisme préfixe ses
  clés `prk_`, enregistre son résolveur en tête d'ordre d'essai, et expose la liste, la création et
  la révocation. Un test prouve que la clé résout vraiment un principal, par le `lastUsedAt` que
  seul le résolveur écrit.

  **Ce qui lui manque, sciemment**, et qui n'est pas dans les routes par oubli :
  - **inviter un second administrateur** (ADR-0048). Ce n'est pas « pas encore de parcours » : c'est
    une fonctionnalité que Prisme doit avoir et qui manque. Elle traîne les **routes utilisateur**,
    que Prisme n'a pas du tout — inviter se fait dans `POST /users`, au sein d'un module de six cent
    vingt-huit lignes côté Échoppe. Le service d'invitation, lui, accepte déjà un repli sans
    courriel : quand l'envoi est absent ou échoue, il rend le lien à celui qui invite. Aucun
    fournisseur d'envoi n'est donc requis pour l'avoir.

  **Le gestionnaire d'erreurs et les routes de contenu sont faits** (2026-12-02). Le gestionnaire
  descend dans `@repo/http` (`createErrorHandler`) à sa deuxième occurrence : Échoppe et Prisme le
  montent avec leur seule faute de validation. Prisme monte `/content/registry` (lecture, poussée) et
  l'administration des pages de `@repo/pages/http`, sous `content` et `schema`, avec un registre de
  cibles qui n'inscrit que `page`. Un test de bout en bout les traverse sur un vrai serveur.

  L'écran **Blocs** (lecture seule, `GET /content/registry`) est fait côté interface : blocs et
  composants, champs et types en français, `Disclosure` dans `@repo/ui`. L'écran **Pages** a sa
  liste, sa création (adresse proposée d'après le titre) et sa suppression confirmée ; l'**éditeur** a
  ses réglages — titre, adresse, statut, référencement, sur `/pages/:id` ; les **sections**
  s'éditent par un formulaire généré depuis les définitions (texte, nombre, date, oui/non, choix,
  composant, liste, groupe répétable ; ajout, ordre, retrait ; refus du serveur rangés par champ).
  Le **texte enrichi** s'édite : la source Markdown, son aperçu (le rendu de production) et les
  constats, avec une barre qui insère une directive au curseur
  ([ADR-0030](../decisions/ADR-0030-texte-riche-markdown.md),
  [ADR-0061](../decisions/ADR-0061-prose-directives-declarees.md)). Les champs **image** et **lien** ont
  suivi avec les médias (voir plus bas). **À reprendre, reporté** : le dessin de l'aperçu des directives n'est pas satisfaisant, et
  certaines directives du noyau n'ont pas de rendu codé. La piste évoquée — traiter les directives
  par des composants, au cas par cas, et réserver la directive à ce qui infléchit le fil du texte —
  n'est pas tranchée. Elle toucherait la prose partagée avec Échoppe : un ADR d'abord.
  L'insertion de directive (`lib/prose-insert.ts`) est écrite une seconde fois
  : Échoppe a la sienne, elle se factorisera avec l'interface commune.

  **L'identité du site est faite côté API** (2026-12-02), ouverte avant la lecture publique parce
  que celle-ci en dépend (elle substitue `{{ legal.name }}` à la lecture). Le service (lire, écrire,
  lister les pays) et les schémas de champs passent dans `@repo/identity` (`/service`, `/http`) à leur
  deuxième occurrence ; Échoppe n'y garde que son exigence de facturation et ses réglages, Prisme
  n'impose rien — une entité légale partielle est acceptée. Le contrat d'Échoppe est inchangé.
  `GET /identity` est public, comme chez Échoppe : les mentions légales s'affichent à tout visiteur.
  L'écran **Réglages du site** (`/reglages`) est fait : le site, le contact public, les mentions
  du site, et l'entité légale — facultative, la décocher puis enregistrer la supprime, ce que
  l'écran dit avant. Le logo se choisit dans la médiathèque (voir plus bas). La **lecture publique des pages**
  est faite (2026-12-02) : `GET /pages` et `/pages/by-slug/:slug`, sans connexion, un brouillon est
  un 404, et `{{ legal.name }}` est substitué à la lecture depuis l'identité. Le code est partagé
  avec Échoppe — le jeu de variables dans `@repo/identity/variables`, le parcours des sections et la
  route dans `@repo/pages` — et le contrat d'Échoppe est inchangé. Le **socle de la tranche 1
  est complet**, API et écrans.

  **La médiathèque est faite côté API** (tranche 2, 2026-12-02) : `/media` (fichiers, dossiers,
  déplacement et suppression par lot) et `/assets/:id` (livraison publique), dans `@repo/assets`
  (`/service`, `/http`). Un téléversement est examiné par son **contenu**, pas par le nom ou le type
  annoncé : images JPEG, PNG, GIF, WebP, AVIF et PDF, **SVG refusé**, dix mégaoctets, un lot accepté en
  entier ou refusé en entier. Les dimensions des images sont lues dans l'en-tête. **L'écran de la
  médiathèque est fait** (2026-12-02) : dossiers en arbre, recherche dans toute la médiathèque, filtre
  par type, tri, envoi par bouton ou par dépôt, refus nommés fichier par fichier, détail et
  métadonnées, déplacement et suppression par lot. **Le champ image des blocs s'édite**
  (2026-12-02) : on choisit parmi les images de toute la médiathèque, ou on en envoie une sans
  quitter la page ; une image supprimée depuis est signalée et se retire. Le logo du site se choisit de la même façon dans les réglages ; la base garantit qu'il existe (clé étrangère, remise à vide si le média est supprimé).
  **Le serveur vérifie qu'un champ image ou le logo désigne bien une image** de la médiathèque
  (2026-12-02), pour qui écrit par l'API sans l'écran : refus `not_allowed` au chemin du champ.
  **Dans une entité, une image placée dans un groupe n'est pas vérifiée** : un champ image direct
  devient une colonne liée à la médiathèque, mais un composant, une liste ou un groupe répétable est
  rangé en `jsonb`, sans lien. Ni l'existence ni le type n'y sont contrôlés — et un lien placé dans un groupe
  n'a pas davantage de clé étrangère. `collectLinks` (`@repo/fields`) trouve ces images et ces liens ;
  il reste à le brancher à l'écriture d'une entrée, comme pour les pages.

  **Le champ lien des blocs, côté API** (2026-12-03) : Prisme sert les routes du sélecteur
  (`/content/reference-targets` : les cibles, une recherche, le libellé d'identifiants enregistrés),
  désormais communes dans `@repo/references/http` ; Échoppe y est passée, contrat inchangé. Seule
  cible : `page`. **L'éditeur du champ est fait** : on cherche la page, on la choisit, et un lien
  dont la cible a été supprimée est signalé. Tous les types de champ des blocs s'éditent désormais. **Le serveur vérifie qu'un champ lien
  désigne une entité existante de sa cible**, comme pour les images.
  **Ce qu'un bloc emploie ne se supprime pas** (2026-12-03) : un média qu'une page affiche, une page
  vers laquelle une autre renvoie — refus `in_use`, et la suppression par lot garde ces médias en
  supprimant le reste. Le logo n'est pas compté : sa clé étrangère le vide, tant que son rôle n'est
  pas tranché.
- [ ] 🟠 **Remplacer un média ou une page partout où il sert.** Le refus de suppression est simple :
  il ne dit pas quelles pages emploient l'élément, et la seule issue est de le retirer à la main. Il
  faut un outil actionnable depuis le refus : la liste des pages et des champs concernés, le choix d'un
  remplaçant (ou du vide, si le champ l'admet), puis la suppression. La faute `in_use` ne porte pas
  la liste aujourd'hui : l'y ajouter change le contrat des deux produits. Restent hors du compte des
  usages : les menus et les champs lien des entités (dont la clé `restrict` d'un champ obligatoire
  ferait échouer la suppression d'une page en erreur serveur, plutôt qu'en refus nommé).
- [ ] 🔴 **Prisme complet, administration comprise** (décidé le 2026-12-01). Pas de version « API
  seule » : l'interface d'administration commence dès la première tranche, parce qu'elle rend les
  défauts de l'API visibles. Ce qui sert aux deux produits passe dans un paquet commun, jamais
  recopié ; **l'interface aussi** : un paquet commun d'interface, chaque produit gardant ses appels
  à sa propre API. Décidé par [ADR-0078](../decisions/ADR-0078-un-paquet-d-interface-commun-des-accents-au-choix.md).

  Ordre : (1) socle — connexion, gestionnaire d'erreurs, définitions de blocs, pages, lecture
  publique, avec leurs écrans ; (2) médias ; (3) entités, menus, réglages du site ; (4) utilisateurs,
  rôles, invitations, e-mails ; (5) le reste de l'administration ; (6) image Docker et
  `create-prisme`. Chaque tranche se teste sur une instance locale (`bun run dev prisme`). Ce que
  Prisme a aujourd'hui : connexion, clés d'API, audit. Rien sur le contenu, et `create-prisme` est
  une coquille vide.

  **Banc d'essai de l'interface, avant les pages** : `prisme-admin` s'élève en trois étapes, chacune
  visible en local. Les trois sont faits : la connexion, le gabarit (barre latérale repliable,
  menu utilisateur avec réglages d'apparence et d'accent, `/layout.html` dans le catalogue), et l'écran
  des clés d'API (liste, création en fenêtre, secret montré une fois, révocation confirmée,
  notifications). Il a demandé une route, `GET /api-keys/scopes`, qui offre les portées que la personne
  peut déléguer : la seule liste, entités déclarées comprises. Les composants sont nés avec ces écrans :
  fenêtre, confirmation, tableau, en-tête de page, liste vide, notifications. Les composants naissent avec ces écrans.

  **Design** : l'administration d'Échoppe était un prototype, sans design system. Les jetons sont
  ceux du design system Atelier : trois accents, deux apparences. Prochaine action : lister les
  composants que la première tranche exige strictement, en lisant ceux d'`echoppe-admin`, puis les
  construire en `mvp` dans `@repo/ui`. Restent à faire : la garde des contrastes sur les six
  combinaisons, la commande qui liste les composants encore `mvp`, et l'audit de la police une fois
  les composants créés.

  Deux défauts d'Échoppe se corrigent en passant dans le code partagé : l'envoi de fichiers sans
  contrôle (tranche 2) et la connexion qui permet de deviner les comptes (tranche 4).
- [ ] 🟠 **Sortir `elysia` des paquets partagés** — cinq paquets le déclarent
  (`fields`, `entities`, `menus`, `pages`, `pages-registry`) et sept fichiers l'importent. Un paquet
  partagé qui exige Elysia ne peut pas servir un produit qui n'est pas une API Elysia : c'est une
  exigence de forme, et c'est Prisme qui la porte.

  **Rattaché au client Prisme, et non au slice** — corrigé le 2026-08-24, à la lecture du terrain.
  L'arbitrage précédent (« pendant le slice ») reposait sur l'idée que le second consommateur
  exercerait la contrainte. Il ne l'exercera pas : `prisme-api` EST une API Elysia, donc un paquet
  partagé qui exige Elysia ne le gêne en rien. Ce qui l'exercera vraiment, c'est le premier
  consommateur qui n'est pas une API Elysia — le **client Prisme**. C'est donc là que la tâche vit.

  Ce n'est pas une migration : `@sinclair/typebox` s'importe directement, aucune route n'est touchée.
  La vraie réserve est la **double version de TypeBox** — l'une venue d'Elysia, l'autre déclarée — à
  tenir par plage de version ou alias de paquet. C'est ce qu'il faut instruire avant d'agir.
- [ ] 🔴 **Définir la topologie de déploiement V1** : images, base dédiée, migrations, bootstrap et
  stratégie de mise à jour.
- [ ] 🟠 **Créer le client Prisme** après stabilisation du contrat HTTP et trancher son scope npm.
- [ ] 🟠 **Définir le cycle de déploiement config-as-code** : `check`, `push`, sauvegarde, concurrence,
  reprise après échec et compatibilité entre code et schéma.
- [ ] 🟡 **Lire le site de YAMA CMS** (demandé le 2026-12-02) en entier, comme source d'inspiration :
  sa vision d'architecture surtout. Après le dessin de l'accueil (précisé le 2026-12-03).
- [ ] 🟡 **Documenter un parcours développeur complet** : déclaration, vérification, push, édition et
  lecture depuis un front personnalisé.

## Retours d'essai et idées (2026-12-03)

- [ ] 🟠 **Personnaliser son compte** : prénom, nom, adresse e-mail, mot de passe, préférences de
  thème et d'accent. Aujourd'hui l'accueil dit « Bonjour Admin ». Le choix d'accent ne suit pas
  l'utilisateur d'un appareil à l'autre
  ([ADR-0078](../decisions/ADR-0078-un-paquet-d-interface-commun-des-accents-au-choix.md)) : le
  ranger dans son profil est à décider ici.
- [ ] 🟡 **Mieux présenter le site sur l'accueil**, à la place de la ligne « Adresse du site ». Avec un
  logo : le logo mène au site. Sans logo : un affichage en grand — à réfléchir : le nom du site et
  son lien, ou « Aller sur le site ». Touche le rôle du logo, pas encore tranché.
- [ ] 🟠 **Aider au référencement dans les pages**, à la manière de Yoast : une aide à l'édition, et un
  rappel de ses chiffres sur l'accueil. Le référencement des pages est à retravailler pour cela.
- [ ] 🟡 **Clarifier le message d'une suppression de fichiers en partie refusée** (« Un fichier est
  gardé : une page l'affiche… »), jugé peu clair à l'essai. Formulation à discuter.
- [ ] 🟡 **Une meilleure expérience qu'un simple panneau d'administration.** Réflexion à part.
- [ ] 🟢 **Des profils par activité** (restauration, artisanat…) : V2, voire V3.

## Décisions encore nécessaires

- **Le mode d'identité reste ouvert, et c'est délibéré.**
  [ADR-0051](../decisions/ADR-0051-garde-credentials.md) — *proposé*, jamais accepté — dit que le
  choix entre garde locale, OIDC et service géré « se fait sur le premier chantier qui présente
  effectivement les deux usages ». **Ce déclencheur a tiré le 2026-08-28**, et la décision a été
  déclinée sciemment : Prisme est au stade du MVP, où il prouve l'architecture et non le contrat,
  et arbitrer la garde des credentials demande des entrées qui n'existent pas encore — des
  marchands réels et une offre Cloud.

  **Ce qui rend le report peu coûteux est structurel, pas optimiste** : le mode vit derrière une
  couture qui existe déjà et sert quatre fois. `@repo/auth` expose un registre de résolveurs de
  principal ; Échoppe y enregistre `apikey`, `admin`, `customer` et un repli `public`. Un mode OIDC
  serait un **cinquième résolveur** — il ne toucherait ni le RBAC, ni les permissions, ni les
  gardes, ni les surfaces de routes.

  **Ce qui le rendrait coûteux, et qu'on ne fait donc pas** : le §8 du même ADR — scinder identité
  du site, identité humaine, authentification et RBAC. Tant que la décision dort, les frontières de
  paquets ne bougent pas.

  À rouvrir quand l'un de ces trois faits apparaît : un marchand réel, une offre Cloud instruite, ou
  un besoin de MFA.



- [ ] 🟠 Granularité de remplacement du rendu futur : par type de champ, par entité ou les deux.
- [ ] 🟠 Emplacement de la liste des langues et localisation éventuelle des statuts.
- [ ] 🟠 Mécanisme de prévisualisation des brouillons.
- [ ] 🟡 i18n de l'interface d'administration.
