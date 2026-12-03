# @echoppe/api

## 0.10.1

### Patch Changes

- 7586be9: Le service et les schémas de l'identité du site (site, entité légale, pays) viennent désormais du
  paquet partagé `@repo/identity`, le gestionnaire d'erreurs de `@repo/http`, et la lecture publique
  des pages avec la substitution des variables de `@repo/pages`. Aucun changement de comportement ni
  de contrat : l'exigence de facturation et les réglages restent ceux d'Échoppe.

## 0.10.0

### Minor Changes

- 5c288b1: La limitation de débit s'applique sans Redis : les compteurs vivent en mémoire, et dans Redis si
  `REDIS_URL` est renseignée.

  **À faire si l'API est derrière un proxy** : régler `TRUSTED_PROXY_HOPS` (`1` pour un seul proxy).
  Sans cela, tous les visiteurs partagent les mêmes limites. L'adresse enregistrée par le journal
  d'audit et les sessions suit désormais ce même réglage.

## 0.9.5

### Patch Changes

- 14f893f: L'installation se déroule sans piège : les étapes affichées attendent que l'API soit saine
  (`up -d --wait`) et suivent le gestionnaire de paquets utilisé ; le gabarit s'installe sous pnpm le
  jour d'une publication. `admin:create` annonce la longueur minimale, redemande au lieu d'abandonner,
  et dit quand les migrations ne sont pas finies.

## 0.9.4

### Patch Changes

- e7361f9: Le conteneur redevient `healthy`. En 0.9.3, le contrôle de santé appelait `wget`, absent de la
  nouvelle base Debian : l'API répondait mais restait `unhealthy`, ce qui bloquait `docker compose up
--wait` et les proxys qui écartent un conteneur non sain.

## 0.9.3

### Patch Changes

- 1866156: Dépendances mises à jour, avec des correctifs de sécurité. L'image tourne sur Bun 1.4.5.
- 5b48a43: Envoi SMTP : `nodemailer` passe en 10, ce qui corrige des vulnérabilités de déni de service et de
  détournement de destinataire. Un nom d'expéditeur contenant des guillemets ou des chevrons ne casse
  plus l'en-tête `From`.
- ecf1141: Le socle commun aux deux produits rejoint les paquets partagés : administration des pages,
  frontière HTTP, contrat de faute, amorçage du propriétaire, journal d'audit et clés d'API.
  Le comportement et le contrat d'API d'une boutique ne changent pas.

  L'image est construite sur une base Debian épinglée sur son digest.

## 0.9.2

## 0.9.1

### Patch Changes

- 75cc566: Les commandes du dépôt nomment leur produit (ADR-0066). Chaque produit possède sa pile Compose —
  `infra/echoppe/compose.yaml`, `infra/prisme/compose.yaml` —, le `compose.yaml` racine disparaît avec
  le `.env` racine, et le profil `release` est retiré : il pointait la base du poste, pas une base
  vierge, alors que `test:image` en fait la preuve complète depuis un Postgres éphémère.

  Rien ne change dans l'image publiée ni dans ce qu'elle lit : ces noms sont ceux du dépôt, un contrat
  avec le contributeur seul. Une boutique installée garde son `compose.yaml`, scaffoldé par
  `create-echoppe`, et ses variables.

## 0.9.0

### Minor Changes

- 312be61: Un champ de texte riche s'édite enfin comme de la prose.

  L'administration affiche la source, son aperçu, ce qui ne va pas, et une barre qui insère les
  directives du noyau au curseur. Un `richText` était jusqu'ici un `<textarea>` nu : la syntaxe
  `:::warning` s'y tapait de mémoire, et rien ne disait si elle avait pris.

  Un seul parse sert les trois : l'aperçu est le rendu de production, et les constats viennent avec
  lui. Rien n'est refusé pour autant — un brouillon reste enregistrable, la correction se propose
  (ADR-0064).

## 0.8.1

### Patch Changes

- 6bb465b: Reconstruit l'image du runtime depuis `main`. La `0.8.0` publiée sur GHCR ne correspond pas au code
  de la version `0.8.0` : elle a été construite le 2026-08-18 depuis un commit `Version Packages` de
  branche de PR, qu'aucune branche ne contient, à cause d'un tag posé sur `HEAD` après que l'action
  changesets l'eut déplacé.

  **Le numéro `0.8.0` est brûlé côté image.** Elle ne contient ni le renommage des paquets npm, ni ce
  qui a été fusionné depuis le 18 août. Elle n'est pas réécrite — un artefact publié ne se réécrit pas —
  mais elle ne doit pas être déployée. `0.8.1` est la première image du runtime qui corresponde à son
  numéro, et `latest` la suivra.

  Les paquets npm de `0.8.0`, eux, sont corrects : ils ont été publiés depuis `main`.

## 0.8.0

### Minor Changes

- c736fc2: Le pays d'une facture n'est plus `[object Object]`.

  L'adresse de facturation est stockée en `jsonb`. Trois endroits en décrivaient la forme, et aucun
  ne s'accordait : le checkout écrit `country` comme un objet `{ code, name }`, le seed comme une
  chaîne, et la facture l'affirmait `string` à la lecture. Une facture émise plaçait donc l'objet
  entier dans son champ pays.

  La colonne porte désormais son type (`$type<BillingAddress>()`), déclaré d'après ce que le checkout
  écrit — le seul chemin réel. Les trois autres divergences que l'affirmation masquait sont corrigées
  au passage : `company` et `street2` sont nullables et non optionnels, `phone` existe.

  Aucune migration : le typage `jsonb` est déclaratif. Les commandes déjà enregistrées avec un pays en
  chaîne — jeux de démonstration uniquement — doivent être régénérées par `db:seed`.

- abde6e2: La liste des fournisseurs d'e-mail annonce enfin lesquels.

  `GET /communications/providers` rendait `id: string` alors que `POST /communications/test` exige
  `resend | brevo | smtp`. Le dashboard réaffirmait donc le fournisseur entre les deux appels, pour
  recoller un vocabulaire que le contrat connaissait mais ne disait pas. Les deux routes partagent
  maintenant la même déclaration.

  Le SDK est régénéré : le champ passe de `string` à l'union. C'est une restriction du type, sans
  changement des valeurs rendues.

- 667537d: Le cœur cesse de prêter sa surface aux paquets partagés.

  `@echoppe/core` réexportait 54 symboles empruntés à sept paquets `@repo/*`. Chacun est retourné à
  son paquet d'origine, et l'API déclare enfin les quatre dépendances qu'elle consommait sans les
  nommer. Le manifeste de migration vit désormais dans un fichier hors des `exports` du paquet, donc
  inatteignable par un import : le raccourci devient impossible plutôt qu'interdit.

  Aucun changement de comportement ni de contrat HTTP — c'est une réorganisation interne. L'image est
  reconstruite parce que 65 fichiers du runtime ont bougé, pas parce qu'elle fait autre chose.

- 5ff77c7: L'envoi d'e-mails devient un acteur composé au démarrage.

  `sendEmail` résolvait son adapter par un singleton de module aux fabriques câblées en dur, et lisait
  la base directement pour l'identité du site, le journal et la disponibilité des providers. Aucune
  couture ne permettait de substituer un faux : seule l'absence de provider configuré dans la base de
  test empêchait un envoi réel depuis une suite.

  `CommunicationService` reçoit désormais ses quatre dépendances, que le produit branche dans sa
  racine de composition et qu'un test remplace. Le chemin d'envoi est couvert pour la première fois —
  sans base, sans réseau. `@repo/identity` sort au passage des dépendances de `@repo/communication`.

  Aucun changement de contrat HTTP ni de comportement observable.

- b3bd334: Rembourser un paiement par virement ou par chèque répond une faute, plus une erreur serveur.

  La colonne `payment.provider` accepte quatre valeurs — `stripe`, `paypal`, `bank_transfer`,
  `check` — mais seules les deux premières ont un adapter. La route de remboursement affirmait que
  toute valeur lue en base était un provider outillé, ce qui envoyait les deux autres dans
  `getPaymentAdapter`, où elles levaient « Unknown provider » : une 500 avec incident, là où c'est un
  refus métier parfaitement clair. Un virement se rembourse hors ligne, et l'API le dit désormais.

  Le jeton de session est également vérifié avant usage : Elysia expose les valeurs de cookies en
  `unknown` — c'est une frontière — et onze endroits affirmaient y trouver une chaîne.

- 2e81b07: Le vocabulaire des événements de paiement se ferme, et le test d'e-mail passe par le journal.

  `payment_event.type` était un `varchar` libre dont le commentaire annonçait cinq valeurs, dont deux
  n'ont jamais été écrites — tandis qu'une sixième l'était sans être annoncée. Surtout, un
  remboursement s'inscrivait `refund` à un endroit et `refunded` à un autre : deux valeurs pour un
  même événement, qu'une colonne libre acceptait sans broncher. La colonne devient un enum
  PostgreSQL, et la correspondance statut → événement une table exhaustive.

  Le test de configuration d'un provider écrivait sa propre ligne dans `communication_log`, en
  dupliquant jusqu'à la traduction du statut ; il passe désormais par le service, comme tout envoi.

  **Migration incluse.** Elle convertit `payment_event.type` en enum. Les lignes portant une valeur
  hors du nouvel ensemble feraient échouer la conversion — aucune installation n'est concernée à ce
  stade.

### Patch Changes

- 3e23f1e: Les tests de l'API sont vérifiés par le compilateur.

  Leur `tsconfig` n'incluait que `src/**` : ni les suites, ni les scripts n'étaient type-checkés. Les
  types locaux y avaient donc dérivé sans que rien ne le signale, et les assertions s'y étaient
  multipliées — puisque rien ne pouvait les contredire.

  Les corps de réponse se lisent désormais par des fonctions qui vérifient et disent ce qu'elles ont
  reçu. Une route qui change de forme fait échouer le test à l'endroit où la réponse arrive, avec son
  contenu, au lieu d'un `undefined` plusieurs lignes plus bas.

  Aucun changement de comportement : c'est de l'outillage de test.

## 0.7.0

### Minor Changes

- 7d0f246: **Cassant pour un déploiement existant** — le runtime change de surface, de port, de racine de
  données et de mode d'amorçage. Aucune boutique n'étant déployée, il n'y a pas de compatibilité
  ascendante à tenir ; la version reste `0.x` parce que le développement est actif, pas parce que la
  rupture serait petite.

  **Une seule image, une seule surface** (ADR-0052). Le dashboard est servi par l'API sous `/-/admin`
  au lieu d'être une image à lui. Les surfaces d'exploitation quittent l'espace des ressources et se
  regroupent sous `/-/` : `/-/health`, `/-/docs`, `/-/docs/json`. `VITE_API_URL` disparaît — le
  dashboard lit l'origine qui le sert, au lieu de la figer à la compilation.

  **Le port interne vaut `8100`** (ADR-0054), partout et dans toutes les piles. `7532` ne survit
  nulle part. Le mapping publié appartient à l'instance : `API_PORT` reste la variable de l'exploitant
  et ne déplace jamais le port interne.

  **Les données vivent sous `/data`** (ADR-0056), hors du répertoire que l'image possède.
  `UPLOAD_DIR` vaut `/data/uploads`. Le volume se monte sur `/data` : une nature de données ajoutée
  plus tard devient un sous-dossier, sans volume à déclarer chez l'exploitant.

  ```diff
   volumes:
  -  - echoppe-uploads:/app/uploads
  +  - echoppe-uploads:/data
  ```

  **Le compte administrateur ne se configure plus** (ADR-0057). `ADMIN_EMAIL` et `ADMIN_PASSWORD`
  sont supprimées : le propriétaire se crée après le démarrage, au terminal, sans qu'aucun mot de
  passe ne transite par un fichier.

  ```bash
  docker compose exec -it api ./api admin:create
  ```

  **Les commandes d'exploitation passent par le binaire.** L'image ne contient ni sources ni
  `package.json` : `bun run api-key:create` n'y a jamais existé, malgré la documentation. C'est
  désormais `./api api-key:create --name front --scopes write:schema`.

## 0.6.0

### Minor Changes

- 4e5a8b4: expose l'id de la variante par defaut sur les cartes produit (products/, related, categories, collections)
