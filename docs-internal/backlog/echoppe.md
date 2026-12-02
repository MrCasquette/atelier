# Backlog — Échoppe

Travail propre au framework e-commerce, **cible V1**. Les briques communes et le CMS Prisme ont
leurs [backlogs dédiés](../../BACKLOG.md) ; ce qui vient après la V1 vit dans la
[roadmap Échoppe](../roadmap/echoppe.md).

## Finition V1

### Catalogue storefront

- [ ] 🟠 **Facettes catalogue** : `minPrice`/`maxPrice`/`inStock` sont livrés sur la liste globale
  (`catalog/product/shared.ts`), et **volontairement absents des listes scopées** — `productSubListQuery`
  les exclut. Restent leur exposition sur les listes scopées, puis les facettes par option →
  [détail](../backlog/facettes-catalogue.md).
- [ ] 🟡 **Signal low-stock public** : exposer `isLowStock`, jamais le seuil →
  [détail](../backlog/signal-low-stock.md), [ADR-0006](../decisions/ADR-0006-visibilite-catalogue.md).

### Compte et checkout

- [ ] 🔴 **Checkout invité** : trancher puis implémenter l'achat sans compte.
- [ ] 🟠 **RGPD self-service** : export et protocole de suppression avec rétention légale.
- [ ] 🟡 **Double opt-in** à l'inscription.
- [ ] ⚪ **Suivi de commande invité**, dépendant du checkout invité.

### Sécurité et durcissement

- [ ] 🟠 **La médiathèque accepte n'importe quel fichier, sous le type que le client annonce.** Un
  HTML ou un SVG téléversé par qui a `media:create` est servi par `/assets/:id` avec ce type, depuis
  le domaine de l'API ; les dimensions des images ne sont jamais calculées (`null`) ; l'extension
  disque vient du nom envoyé. Prisme a corrigé les trois dans `@repo/assets`
  ([README](../../packages/assets/README.md)). Adopter ce code ici demande de décider **ce qu'Échoppe
  admet** — ses factures sont des médias, ce que l'[ADR-0056](../decisions/ADR-0056-racine-de-donnees.md)
  laisse ouvert → [conservation des factures](../backlog/conservation-factures.md) — et que
  `order/admin.ts` cesse d'importer le dossier d'envoi.
- [ ] 🟡 **Les champs image et lien des pages ne sont contrôlés que dans leur forme.** Prisme vérifie
  qu'ils désignent une image de la médiathèque ou une entité existante ; Échoppe ne fournit pas encore
  `knownImages` ni `knownReferences` à `@repo/pages` ([README](../../packages/pages/README.md)).
  `knownReferences` se branche tout de suite (`existingIds` de `@repo/references`) ; `knownImages`
  avec l'adoption de `@repo/assets`, puisque la fonction en vient. Prisme d'abord, Échoppe ensuite (décidé le 2026-12-02).
- Timing du login → consolidé dans le [backlog socle](./shared.md) § Sécurité, avec l'oracle
  explicite du même code : `authenticate` vit dans `@repo/auth`, et les deux se corrigent ensemble.
- [ ] 🔴 **La garde anti-survente ne couvre qu'un chemin.** `order/admin.ts` décrémente sans
  transaction ni clause `quantity >= qty` quand un administrateur confirme une commande — le code
  exact qu'[ADR-0005](../decisions/ADR-0005-panier-stock.md) décrit comme la cause de la survente.
  Le stock passe négatif en silence. Ce qu'il faut écrire est tranché par
  [ADR-0073](../decisions/ADR-0073-un-mouvement-de-stock-porte-son-motif.md) : la garde sur tous les
  chemins, le refus par défaut, le forçage déclaré dans la requête, et un registre de motifs à côté
  du type. `POST /stock` existe déjà et fait l'essentiel ; `reservation` sort de l'enum, ce qui est
  une rupture de contrat.

- [ ] 🟠 **Éprouver le paiement de bout en bout avec la CLI Stripe.** ADR-0005 l'annonçait en
  juillet 2026 — « e2e Stripe CLI à prévoir avant prod » — et rien dans le dépôt ne déclenche
  `stripe listen` ou `stripe trigger`. La capture manuelle, l'annulation d'autorisation et
  l'idempotence du webhook ne sont vérifiées par aucun test contre Stripe réel.

- [ ] 🟠 **Upload média** : whitelist MIME/extension, taille maximale, nom serveur et
  `Content-Disposition` sûr.
- [ ] 🟠 **Hasher les tokens de session** stockés en base.
- [ ] ⚪ **Vérifier ce qu'on tient pour acquis.** Un audit avait relevé, comme déjà tenu :
  décrément de stock atomique et idempotent — **vérifié le 2026-08-31 : vrai sur le paiement,
  faux sur l'administration**, cf. la tâche 🔴 ci-dessus —, anti-énumération sur `/password/forgot`, token de
  reset à usage unique, révocation des sessions au changement de mot de passe, cookies `httpOnly`
  et `sameSite=strict`, CSP stricte hors `/docs`, clés d'API hashées et non auto-escaladables,
  signature vérifiée sur les webhooks. Rien ne dit lesquelles un test tient : « à préserver » est
  une intention tant qu'aucun verrou ne l'exprime. À reprendre une par une, sans urgence.

### RBAC et observabilité

- [ ] 🟡 **Nettoyer la matrice RBAC par surface** : ressources admin/public, gardes PATCH explicites.

### Stock et paiement

Détail : [ADR-0005](../decisions/ADR-0005-panier-stock.md).

- [ ] 🔴 **Prérequis production** : tester capture manuelle, échecs et idempotence avec Stripe en
  mode test. Vérifier qu'une autorisation ne reste jamais indéfiniment non capturée.
- [ ] 🟠 **Page de retour checkout pilotée par le statut réel** de la commande.
- [ ] 🟡 **SEPA/BNPL** : n'activer que les moyens compatibles avec la stratégie de capture.

### Qualité et exploitation

- [ ] 🟡 Centraliser `productListSchema` et `defaultVariantSchema`.
- [ ] 🟡 Ajouter un logger structuré et une corrélation de requête.
- [ ] 🟡 **Fermer PostgreSQL et Redis au shutdown.** Le handler gracieux existe déjà
  (`apps/echoppe-api/src/index.ts`, `dispose()` sur SIGTERM/SIGINT) mais ne ferme que le timer de
  cleanup et `app.stop()` : ni le client Postgres, ni Redis. Il reste à leur donner leur fermeture.
- [ ] 🟡 Refactors ciblés : génération de facture et réordonnancement des variantes.
- [ ] 🔴 **Requalifier ~34 statuts HTTP — dernière rupture connue du contrat HTTP, donc frontière
  de `1.0.0` ([ADR-0023](../decisions/ADR-0023-versioning-tags.md), amendement).** Chantier SÉPARÉ, qui n'a jamais fait partie
  d'[ADR-0050](../decisions/ADR-0050-exception-jamais-reponse-http.md) — celle-ci a fixé la forme des
  CORPS, celui-ci change le comportement observable des clients, donc jamais mêlé au précédent.
  Recensé lors du classement des 400, **remesuré le 2026-08-22** : `configuration_missing` → 503
  (13 réponses — 10 sites directs et 3 usages de la constante hissée `ENCRYPTION_MISSING`, que tout
  comptage naïf rate), `invalid_state` / `already_exists` / `in_use` → 409 (11 = 8 + 2 + 1),
  `insufficient_stock` → 409 (4), `not_found` déguisé en 400 → 404 (6). Soit **34**, pas 32. Les
  deux `invalid_state` rendus en 403 par `auth/admin.ts` sont hors périmètre : ils appartiennent à
  la fermeture de l'oracle d'énumération, et leur commentaire le dit. Trois cas sont déjà résolus au passage : `shipping` rend 422 depuis que son schéma
  exige `provider`, la validation de RÉPONSE d'Elysia rend 500 au lieu de 422, et le webhook rend
  500 sur une panne au lieu de 400.
- [ ] 🟡 **`undelegatable_grants` porte deux granularités** : `not_held` nomme `ressource:action`,
  `rank_bound` nomme la ressource seule. Les deux sont exacts, mais un consommateur qui découpe sur
  `:` obtient deux formes. À trancher si le besoin apparaît — ce n'est pas une fuite.
- [ ] 🟡 Inférer `Invoice` depuis le contrat dans l'admin.

### Documentation et expérience

- [ ] 🟠 Guides providers : paiements, livraison et e-mail.
- [ ] 🟠 Guide de déploiement production, sauvegardes et troubleshooting.
- [ ] 🟡 Documentation SDK avec exemples compilés en CI et captures de l'admin.
- [ ] 🟡 Loading states, toasts, alignements et responsive mobile.

## Publication

Avant tout bump : migration committée, SDK régénéré, gate d'image vert (base vierge et upgrade) et versions alignées.
Voir [publication](../operations/release.md).

- [ ] 🟡 **Un vrai wizard pour `create-echoppe`.** La CLI génère, puis livre la suite en un bloc à
  recopier. Elle doit accompagner : démarrer le backend, créer le propriétaire, installer le front,
  chaque étape refusable, avec les commandes restantes en cas de refus ou d'échec. `--yes` n'exécute
  rien. À prévoir : Docker absent, accès au registre refusé, port occupé.

- [ ] 🟠 **Rendre l'image publique.** Elle reste privée tant que la version n'est pas stable, alors que
  `create-echoppe` est public sur npm et génère une boutique qui la tire. Critère d'ouverture, sans
  attendre la `1.0.0` : une installation neuve sur `x86` sans contournement, en Bun **et** en pnpm ; une
  mise à niveau depuis la version précédente vérifiée ; la documentation d'installation, de mise à
  jour et de sauvegarde suivie telle quelle au moins une fois. D'ici là, `create-echoppe` doit annoncer
  que l'accès à l'image est restreint. Le registre d'ouverture reste à choisir : GHCR rendu public, ou un
  retour à Docker Hub — qui déplacerait l'`IMAGE_PREFIX`, le `compose.yaml` du gabarit et la
  documentation.
