# ADR-0077 — La limitation de débit vaut sans Redis

Statut : accepté · 2026-11-30 · corrige [ADR-0008](./ADR-0008-auth-sessions.md), [ADR-0011](./ADR-0011-adapters-providers.md)
Portée : socle
Type : Architecture

## Contexte

[ADR-0008](./ADR-0008-auth-sessions.md) et [ADR-0011](./ADR-0011-adapters-providers.md) tenaient
Redis pour optionnel avec une limitation qui laisse passer en son absence. Ce dernier point ne vaut
plus.

Échoppe limite le nombre d'essais sur la connexion, l'inscription, le mot de passe oublié,
l'invitation, le paiement, le formulaire de contact et les webhooks. Le compteur vit dans Redis.

État du code au 30 novembre 2026 :

- sans `REDIS_URL`, le compteur rend toujours zéro : rien n'est limité, et rien ne le dit ;
- le `compose.yaml` livré par `create-echoppe` ne déclare pas de Redis et ne transmet pas
  `REDIS_URL` au conteneur de l'API. Une boutique générée n'a donc aucune limite, même si `REDIS_URL`
  est écrite dans son `.env` ;
- l'adresse comptée est celle de la connexion réseau. Derrière un proxy, c'est celle du proxy : avec
  Redis, tous les visiteurs partagent donc un seul compteur, et dix connexions en quinze minutes
  ferment la porte à tout le monde. La lecture des en-têtes n'est qu'un repli, quand le serveur est absent ;
- le journal d'audit et les sessions lisent, eux, la première valeur de `x-forwarded-for`, que le
  visiteur écrit comme il veut ;
- Prisme ne limite pas `/auth/login`.

Aucune décision ne disait pourquoi Redis était là. Il ne sert qu'à ce compteur.

## Options envisagées

Sur le compteur :

- **Redis requis** — un seul comportement, mais un service de plus à exploiter pour chaque boutique,
  alors que le cas courant n'a qu'une instance de l'API.
- **Mémoire seule** — rien à installer, mais plusieurs instances compteraient chacune de leur côté.
- **Mémoire par défaut, Redis s'il est configuré.**

Sur l'adresse du visiteur :

- **Première valeur de `x-forwarded-for`** — falsifiable : un en-tête différent à chaque essai suffit
  à ne jamais être limité.
- **Liste des adresses des proxys de confiance** — exacte, mais les adresses d'un réseau de
  conteneurs changent.
- **Nombre d'intermédiaires de confiance, lu depuis la fin.**

Sur un Redis configuré mais injoignable :

- **Laisser passer** — la boutique reste ouverte, sans protection.
- **Refuser** — protégée, mais une panne de Redis ferme la connexion et le paiement.
- **Compter en mémoire en attendant.**

## Décision

### 1. La limitation est une garantie du produit

Elle vaut sur toute installation, sans service à ajouter. Aucune configuration ne l'éteint en
silence.

### 2. Mémoire par défaut, Redis s'il est configuré

Sans `REDIS_URL`, le compteur vit dans la mémoire de l'API. Avec, il vit dans Redis. L'API annonce
au démarrage lequel des deux est en service.

Redis est **optionnel** pour les deux produits. Le `compose.yaml` livré n'en déclare pas, et
transmet `REDIS_URL` à qui veut en brancher un.

### 3. Un Redis injoignable ramène au compteur en mémoire

La requête n'attend pas Redis au-delà d'un délai court et n'échoue pas à cause de lui. L'instance
compte en mémoire et le signale dans ses journaux.

### 4. L'adresse du visiteur se lit depuis la fin

`TRUSTED_PROXY_HOPS` dit combien d'intermédiaires de confiance précèdent l'API. Sa valeur par défaut
est `0` : l'adresse est celle de la connexion réseau, et les en-têtes sont ignorés.

À partir de `1`, l'adresse est la valeur de `x-forwarded-for` située à ce rang **en partant de la
fin**. Si l'en-tête a moins de valeurs, l'adresse de la connexion s'applique. `x-real-ip` et
`cf-connecting-ip` ne sont plus lus.

Quand `0` est en vigueur et qu'une requête porte `x-forwarded-for`, l'API le signale une fois dans
ses journaux : c'est le signe d'un proxy non déclaré.

La limitation, le journal d'audit et les sessions lisent l'adresse par la **même fonction**.

### 5. Une boutique qui relaie transmet l'adresse

Quand c'est le serveur de la boutique qui appelle l'API au nom d'un visiteur, il transmet
`x-forwarded-for`, de sorte que l'adresse du visiteur soit au rang que l'API attend.

### 6. Un paquet partagé, des limites propres à chaque produit

Le compteur, ses deux supports et la lecture de l'adresse vont dans `@repo/http` : ils ne
connaissent aucun vocabulaire de produit. Chaque produit choisit ses surfaces, ses seuils et ses
messages. Prisme limite sa connexion.

Chaque surface a son propre compteur : les essais sur l'une n'en ferment pas une autre.

## Conséquences

- Les limites vont s'appliquer là où elles ne s'appliquaient pas. **Une boutique derrière un proxy
  qui ne règle pas `TRUSTED_PROXY_HOPS` partagera un compteur entre tous ses visiteurs.** Le réglage
  doit figurer dans l'installation, et la version l'annoncer.
- Avec `TRUSTED_PROXY_HOPS` à `1` ou plus, le port de l'API ne doit pas être joignable en
  contournant le proxy, sans quoi l'en-tête redevient falsifiable.
- Le compteur en mémoire repart de zéro à chaque redémarrage et ne se partage pas entre instances.
  Sa taille est bornée : sous un très grand nombre d'adresses, les plus anciennes sont oubliées.
- Aujourd'hui l'inscription, le mot de passe oublié, sa réinitialisation et le contact partagent un
  même compteur. Ils sont à séparer.
- Le compteur Redis pose l'expiration en un second appel : interrompu entre les deux, il laisse une
  clé sans fin, donc un visiteur bloqué. L'écriture est à rendre atomique.
- La limite porte sur l'adresse seule. Des essais répartis sur beaucoup d'adresses contre un même
  compte ne sont pas arrêtés : ce n'est pas tranché ici.
- Aucun cache n'est prévu. Un besoin de cache rouvrirait la place de Redis.
- `elysia-rate-limit` reste en 4 tant qu'Elysia reste en 1
  ([ADR-0076](./ADR-0076-elysia-reste-le-framework-http.md)).
- La réalisation est au [backlog Échoppe](../backlog/echoppe.md).
