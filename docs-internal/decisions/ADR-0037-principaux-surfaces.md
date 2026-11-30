# ADR-0037 — Principaux, surfaces et sessions : un registre plutôt qu'une union fermée

Statut : accepté · 2026-08-02 · amendé en place le 2026-08-04 · précise [ADR-0008](./ADR-0008-auth-sessions.md), [ADR-0013](./ADR-0013-modele-rbac.md)
Portée : auth
Type : Architecture

> Amende [ADR-0008](./ADR-0008-auth-sessions.md), dont le mécanisme — sessions Postgres, cookie
> HTTP-only, pas de JWT — est **inchangé**. Seule change la façon dont les principaux sont déclarés.

## Contexte

`rbac.ts` définit `RbacAuthContext` comme une **union fermée de quatre principaux** : admin, client,
clé d'API, public (l. 29-51). Prisme n'aura jamais de clients — il traînerait une branche morte.

Deux piles d'authentification coexistent, et les mesures montrent qu'elles sont **structurellement
identiques** :

```
session          { id, token, user     → FK user,     ipAddress, userAgent, expiresAt, createdAt }
customer_session { id, token, customer → FK customer, ipAddress, userAgent, expiresAt, createdAt }
```

Mêmes colonnes, mêmes index. Seule la cible de la clé étrangère change. Et `rbac.ts` ne consulte le
principal `customer` qu'à trois endroits (l. 30, 223, 277).

**Trois axes étaient confondus** sous « rôle » et « scope » :

| Axe | Répond à | Valeurs |
|---|---|---|
| **Principal** | comment tu es authentifié | session admin, session client, clé d'API, anonyme |
| **Rôle** | ce que tu as le droit de faire | Owner, Admin, Editor, Client, Public |
| **Surface** | dans quelle application le rôle a un sens | `admin`, `public` |

La surface publique contient **deux** principaux — le client authentifié et l'anonyme. Surface et
principal ne sont donc pas la même chose.

## Options envisagées

- **Une seule table de session à sujet polymorphe** — `session { token, subject_type, subject_id }`.
- **Duplication par produit** — Prisme recopie la pile admin.
- **Un registre de principaux.**

## Décision

### Un registre de principaux

Le package `auth` définit le **contrat** d'un principal — un type, un identifiant de sujet, une carte
de permissions, la façon d'identifier le « soi ». Chaque produit **enregistre** les siens : quel
cookie lire, quelle table de sujet interroger, quel rôle en dériver.

Prisme enregistre `admin`, `apikey`, `public`. Échoppe enregistre les mêmes plus `customer`. Aucun
des deux ne traîne les branches de l'autre.

C'est le même motif que les cibles référençables ([ADR-0032](./ADR-0032-cibles-referencables.md)) :
**un registre à la place d'une union fermée**. Deux fois la même leçon dans la même base de code.

### Une table de session par sujet

Le sujet polymorphe est **écarté** : un `subject_id` qui référence conditionnellement deux tables
**ne peut pas porter de clé étrangère**. On perdrait la cascade à la suppression d'un compte, et
l'intégrité serait à tenir applicativement — exactement ce que
[ADR-0027](./ADR-0027-entites-tables-reelles.md) refuse par ailleurs. Or les sessions sont
précisément ce qui doit disparaître proprement quand un compte est supprimé.

Chaque produit garde donc **sa** table de session, avec sa vraie clé étrangère. Ce qui est partagé,
c'est le **mécanisme** — génération et vérification du jeton, expiration, pose du cookie, résolution
des permissions — exposé en fonctions, pas en union figée.

### La surface remplace le « scope »

`roleScopeEnum = ['admin', 'store']` devient **`['admin', 'public']`**.

`store` n'était pas un concept commerce : c'était **le nom Échoppe de la surface publique**. Prisme a
exactement la même — un visiteur non connecté lit les pages et les entités publiées. Le mot du
commerce disparaît de la base, et la valeur générique vaut pour les deux produits sans modification.

| Rôle | Surface | Principal |
|---|---|---|
| Owner, Admin, Editor | `admin` | session admin |
| Client | `public` | session client *(Échoppe seul)* |
| Public | `public` | aucun — anonyme |

**Public n'est pas un cas particulier** : c'est le rôle de la surface publique en l'absence de
principal authentifié, commun aux deux produits.

## Conséquences

- `rbac.ts:277` identifie aujourd'hui le « soi » du filtrage `selfOnly` par un `if` sur le type de
  principal. Ça devient une **propriété du principal enregistré** — « voici comment on identifie le
  sujet » — au lieu d'une branche par type.
- ~~`roleScopeEnum` sort de `enums.ts` : la valeur est validée contre le registre, pas contre un
  `pgEnum`. Petit gain sur le découpage d'`enums.ts`.~~ **Amendé — voir ci-dessous.**
- Trois mots désignaient la même chose — le scope `store`, le principal `customer`, le rôle système
  `Client`. Le registre impose d'en garder **un** : `customer`, celui du code.
- Le mécanisme d'ADR-0008 est intact : sessions Postgres, cookie HTTP-only, pas de JWT, jeton opaque
  indexé.


## Amendement du 2026-08-04 — la surface reste une union fermée

**Ce qui était faux.** La conséquence « `roleScopeEnum` sort de `enums.ts` : la valeur est validée
contre le registre » étendait le motif du registre à un endroit où son critère ne s'applique pas.
`conventions.md` pose la question **« qui décide de cette liste »** : si c'est le produit, registre ;
si c'est le socle, union fermée. Or une surface, c'est « dans quelle application ce rôle a un sens »,
et c'est le socle qui décide qu'il existe une administration et une surface publique. Échoppe et
Prisme ont exactement les deux mêmes. Le motif est bon, la liste ne lui appartenait pas.

Le seul gain avancé — « petit gain sur le découpage d'`enums.ts` » — a d'ailleurs disparu entre-temps :
la tâche `#2` a dissous `enums.ts`, chaque `pgEnum` ayant rejoint le fichier de sa table.
`roleScopeEnum` vit désormais dans `packages/core/src/db/schema/auth.ts`, à côté de `role`.

**Ce qui reste vrai**, et qui était l'essentiel : `store` n'était pas un concept de commerce, c'était
le nom Échoppe de la surface publique. La valeur devient `public`, générique pour les deux produits.
Migration `0012` : `ALTER TYPE "role_scope" RENAME VALUE 'store' TO 'public'` — renommer la valeur,
pas recréer le type, sinon le transtypage échoue sur les lignes portant encore `'store'`.

**Ce qui remplace la comparaison par nom.** `role` gagne une colonne `key` (`varchar(50)`, nullable,
unique) : l'identifiant stable des rôles que le **code** doit retrouver seul. `rbac.ts` cherchait
`role.name === 'Client'` et `=== 'Public'` — renommer « Client » depuis l'administration cassait
silencieusement l'authentification de tout le storefront. Les quatre rôles système reçoivent
`owner`, `admin`, `customer`, `public` ; tout rôle créé depuis l'administration a `key = NULL`, et
c'est très bien : le code ne le cherche jamais. La clé n'est ni dans le corps de création ni
modifiable — elle est exposée en lecture seule.

C'est aussi ce qui tranche le « trois mots pour la même chose » de la décision initiale : le scope
`store` disparaît, le rôle garde son nom affiché français « Client », et le code n'écrit plus que
`customer`.
