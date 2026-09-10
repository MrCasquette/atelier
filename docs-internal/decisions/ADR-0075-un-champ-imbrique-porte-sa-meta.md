# ADR-0075 — Un champ imbriqué porte sa méta au site d'usage

Statut : accepté · 2026-09-10 · précise [ADR-0012](./ADR-0012-module-contenu.md)
Portée : content
Type : Architecture

## Contexte

### Une capacité orpheline, des deux bouts de la chaîne

Un component s'imbrique en écrivant la définition **nue** : `cta: link`. C'est la forme d'origine du
paquet, et elle est agréable — le champ *est* le type.

Elle ne peut rien porter d'autre. `Definition` déclare `kind`, `role`, `name`, `label`, `icon`,
`fields`, et rien qui parle de l'endroit où on l'imbrique. `RequiredKeys`, qui compte les clés
requises en cherchant `{ required: true }` parmi les champs, ne pouvait donc jamais en trouver un
sur un component imbriqué : **structurellement facultatif**, sans qu'aucune décision ne l'ait voulu.

Le reste de la chaîne, lui, l'avait prévu. Relevé le 2026-09-10 :

- le registre déclare le membre au complet — `{ kind: 'component'; of: string; label?; hint?;
  required? }` (`packages/content/src/types.ts`) ;
- le modèle de `@repo/fields` le valide au push : `fieldMeta` porte `required` et s'étale sur le
  membre `component` comme sur les dix autres (`model.ts`) ;
- le validateur l'**applique** : `shape[field.name] = field.required ? schema : t.Optional(schema)`
  ne fait aucune exception de `kind` (`compile.ts`), et un test l'exerçait déjà nommément sur un
  component (`issues.test.ts`) ;
- l'admin le **rend** : `DynamicForm.vue` passe `:required="field.required"` à l'étiquette de tout
  champ.

Quatre maillons savaient faire une chose que le cinquième ne savait pas dire. La sérialisation
écrivait `{ name, kind: 'component', of }` — trois clés, jamais les autres — non par choix, mais
faute d'une source d'où les tirer.

### Le signalement venait du dehors

Un consommateur du paquet publié l'a nommé en propres termes : « un composant imbriqué ne peut
jamais être `required` ; `Definition` ne porte pas ce champ, donc `RequiredKeys` ne peut pas le
compter ». C'est un lecteur de la surface, sans accès au reste du dépôt — il a vu l'impossibilité
sans voir qu'elle était locale.

## Options envisagées

**`Definition` gagne `required?: boolean`.** Une ligne, et `RequiredKeys` fonctionne aussitôt.
Écartée pour deux raisons distinctes, et la seconde suffirait seule :

- `Definition` sert aussi aux **sections**, où `required` n'a aucun sens : rien n'imbrique une
  section, elle est insérée dans une page ou elle ne l'est pas ;
- surtout, `required` n'est pas une propriété du **type** mais de son **emploi**. Une même
  définition s'imbrique à plusieurs endroits — `link` l'est déjà dans `card` et dans `hero`. La
  poser sur la définition rendrait le lien obligatoire *partout où il apparaît*, ce que personne ne
  demande, et qu'aucun de ces sites ne pourrait contredire.

**Un objet enveloppe à la main** — `cta: { of: link, required: true }`. Écartée : c'est le
descripteur qu'on décide ici, écrit sans son builder, donc sans les `const` type params qui
préservent les littéraux pour l'inférence.

## Décision

### 1. `f.component(of, méta)` déclare un component imbriqué

Un onzième builder, à côté de `f.list(of, méta)` dont il partage la forme et la mécanique :
référence par objet — l'auto-collecte et l'inférence en dépendent —, méta en second argument,
`const` type params.

Il porte `label`, `hint` et `required`, et rien de plus : `min`/`max` répètent, et un component
imbriqué ne se répète pas — c'est ce qui le distingue de `list`.

### 2. La définition nue reste valide, et ne devient pas seconde

`cta: link` continue de s'écrire, produit la même donnée et le même type inféré. Ce n'est pas une
forme dépréciée : c'est la forme **courte**, correcte partout où aucune méta n'est nécessaire, et
elle reste la plus lisible dans ce cas.

La sérialisation les fait converger vers le même `kind: 'component'`. Une déclaration nue pousse
donc **exactement le JSON qu'elle poussait avant** — clés méta absentes, pas présentes à
`undefined` —, faute de quoi `content:check` se dirait désynchronisé chez tout dépôt existant sans
qu'un seul fichier ait changé. C'est la contrainte qu'[ADR-0046](./ADR-0046-entites-referencables.md)
avait rencontrée sur `link` et tranchée de la même façon.

### 3. La méta d'imbrication appartient au site d'usage

C'est la règle générale, et elle vaut au-delà de ce champ : ce qui décrit **comment un type est
employé ici** se déclare à l'endroit de l'emploi, jamais sur le type employé. Le critère est le
test de la seconde imbrication — si la même définition apparaît deux fois et que les deux sites
peuvent légitimement diverger, la propriété n'est pas du type.

### 4. L'union des champs s'exporte

`FieldNode` (les onze descripteurs) et `FieldValue` (un descripteur **ou** une définition nue)
rejoignent la surface publique. Elles n'y étaient pas, alors que les onze membres et `Fields`
l'étaient : un consommateur qui voulait l'union la dérivait de `Fields[string]`, ce qui la reconstruit
correctement mais ne devrait pas être son travail.

Le nom `Field` reste **pris** par `typeof field`, l'objet de fabriques — un consommateur qui écrit
`Field` en croyant tenir l'union tombe sur le builder. Le renommer romprait la surface publiée ;
`FieldNode` est le nom qui décrit ce que la chose est, et il est exporté sous ce nom.

## Conséquences

Aucune rupture : un ajout de builder, deux ajouts de types, aucun retrait. Le paquet passe en
**mineure**.

Le registre gagne des clés qu'il déclarait déjà : un dépôt qui adopte `f.component(x, { required:
true })` change son JSON poussé — c'est le propos —, un dépôt qui n'y touche pas ne bouge pas.

**Ce que cela ne décide pas** : le sort des autres méta absentes de la forme nue. `label` et `hint`
suivent `required` parce qu'ils vivent dans le même `FieldMeta` ; s'il faut un jour une méta
d'imbrication qui n'existe pour aucun autre champ, elle se décidera pour elle-même.

## Ce qui a été mesuré

Le témoin, et non un vert : un `@ts-expect-error` sur l'omission d'un component déclaré `required:
true` (`packages/content/src/component.test.ts`). Il échoue au type-check le jour où `RequiredKeys`
cesse de compter un component — c'est-à-dire le jour où la décision est défaite.

La non-régression du JSON est vérifiée à part, sur la forme nue : trois clés, pas cinq.

`lint` sans erreur, `type-check` sur tous les workspaces, `test` sur tous.

## Détail

→ [architecture/contenu.md](../architecture/contenu.md)
