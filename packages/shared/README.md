# `@repo/shared` — le contrat de faute, et des utilitaires purs

Le contrat de faute d'[ADR-0050](../../docs-internal/decisions/ADR-0050-exception-jamais-reponse-http.md)
— sa forme et ses constructeurs —, plus deux utilitaires sans état : le chiffrement symétrique des
secrets et la fabrique de slugs.

## Frontière

Ce paquet est le plus bas du dépôt avec `@repo/db` : **aucune dépendance**, pas même `drizzle-orm`.
Il ne connaît ni base, ni HTTP, ni schéma. Tout ce qui entre ici doit rester une fonction pure ou une
opération sur des primitives — un utilitaire qui aurait besoin d'un contexte n'a pas sa place.

C'est cette absence de dépendances, et non une absence de code exécutable, qui est la propriété
protégée : le contrat de faute vit ici précisément parce que **tout paquet qui refuse quelque chose
doit pouvoir le dire**, y compris ceux qui ne servent jamais de HTTP.

## `fault` — ce qu'un domaine répond quand il refuse

Une union discriminée plate sur `code`, paramétrée par le vocabulaire de ressources d'un produit et
par son échelle de rangs. **Le socle porte la forme, le produit compose son vocabulaire**
([ADR-0070](../../docs-internal/decisions/ADR-0070-un-produit-compose-son-vocabulaire-de-fautes.md)) :
aucun code qui nommerait une chose qu'un autre produit n'a pas — une variante, une personnalisation
marchande — n'a sa place ici.

`createFaults<Ressource, Rang>()` rend les constructeurs des vingt-sept codes du socle, fermés sur le
vocabulaire du produit qui l'instancie. Une **fabrique**, et non des fonctions génériques libres :
un paramètre de type qui apparaît dans un argument s'infère depuis cet argument, donc ne ferme rien
([ADR-0072](../../docs-internal/decisions/ADR-0072-un-vocabulaire-se-ferme-a-la-fabrique.md)). Un
produit qui a des codes propres étale l'objet rendu et y joint les siens ; le verrou d'exhaustivité
reste chez lui.

Aucun texte n'est produit ici. Chaque surface tient son catalogue `code → message`.

## `crypto` — chiffrement des credentials

Protège les credentials des providers de paiement, de livraison et de communication : trois paquets
en dépendent.

**La disposition des octets est un contrat de compatibilité**, pas un détail d'implémentation :
`iv (12) + authTag (16) + ciphertext`, en base64. `decrypt` la suppose, et tout credential déjà
stocké l'a adoptée — la changer rend illisible ce qui est en base. Un test la verrouille.

AES-256-GCM et non CBC pour l'**authentification** : un chiffré altéré est refusé au déchiffrement
plutôt que déchiffré de travers. C'est la propriété qui compte ici, et elle est testée.

La clé est lue à **chaque appel**, jamais au chargement du module. `ENCRYPTION_KEY`, 32 octets en
base64 — `openssl rand -base64 32`, ou `generateEncryptionKey()`.

## `slugify` — URL publiques

Quatre modules de l'API en dérivent des adresses servies et indexées. Une régression y change des URL
existantes : les cas sont fixés par des tests, pas par convention orale.

**Limite connue et assumée** : le filtre ne conserve que `[A-Za-z0-9_]` après dépliage des accents.
Un alphabet non latin ne survit pas et produit un slug vide — donc des collisions d'URL pour une
boutique qui nommerait ses produits en grec ou en japonais. Le cas n'est pas géré ; un test le rend
visible plutôt que de le laisser découvrir en production.

## Dépendances

Aucune. `node:crypto` seulement.
