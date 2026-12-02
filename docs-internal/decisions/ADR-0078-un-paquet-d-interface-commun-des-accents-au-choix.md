# ADR-0078 — Un paquet d'interface commun, des accents au choix de l'utilisateur

Statut : accepté · 2026-12-02 · précise [ADR-0016](./ADR-0016-conventions-front-admin.md)
Portée : socle
Type : Architecture

## Contexte

[Prisme](../backlog/prisme.md) doit livrer une administration complète, et l'administration d'Échoppe
est un prototype sans design system. Ce qui sert aux deux produits va dans un paquet partagé : c'est
vrai de l'interface comme du reste.

Le public visé est non technique : quelqu'un qui édite du contenu, pas quelqu'un qui configure un
système. L'administration est un éditeur de données structurées — listes denses, longs formulaires
générés depuis un schéma, arbres qu'on réordonne, grille de médias — pas un tableau de bord.

L'identité d'Axiome, un projet de suite d'applications locales, avait été retenue pour aller vite.
Elle est sombre par défaut, pensée pour d'autres usages, et ne plaît pas pleinement. Le design
system Atelier, fait pour ce besoin, la remplace.

## Options envisagées

Sur l'identité :

- **Reprendre Axiome** — rapide, mais une identité d'une autre famille d'applications, sans thème
  clair, dont des valeurs sont écrites en dur et calées sur le sombre.
- **Partir du besoin, dans un design system dédié.**

Sur la couleur de marque, trois candidates ont été comparées sur un même écran, en clair et en
sombre : lavande, abricot, sauge. Ardoise et beige-brun ont été écartés.

- **Une seule couleur**.
- **Les trois, au choix de l'utilisateur** — au prix de trois palettes à tenir.

Sur le découpage :

- **Un paquet de jetons et un paquet de composants** — aucun consommateur n'a besoin des jetons sans
  les composants.
- **Un seul paquet.**

Sur les composants :

- **Les dessiner d'abord** — le risque est de décider à l'aveugle de ce que ça donne en vrai.
- **Des composants basiques d'abord, retravaillés un par un à l'usage.**

Sur la police :

- **La charger depuis Google Fonts** — une dépendance externe, et un chargement que le RGPD
  encadre.
- **L'embarquer dans le paquet.**

## Décision

### 1. Un seul paquet, `@repo/ui`

Il porte les composants Vue et les jetons, en CSS (Tailwind v4, configuration par `@theme`). Aucun
composant n'appelle une API ni ne connaît un produit : propriétés en entrée, événements en sortie.
Chaque produit garde ses appels à sa propre API.

Les conventions d'[ADR-0016](./ADR-0016-conventions-front-admin.md) — atomic design, imports directs,
variants en `Record<Variant, classes>` — s'y appliquent.

### 2. Les jetons d'Atelier, et le dépôt fait foi

Les noms et les valeurs sont ceux du design system Atelier. Une fois dans `@repo/ui`, c'est le dépôt
qui fait foi : le design system n'est qu'une référence visuelle, et une valeur ne s'y corrige pas
sans l'être dans le dépôt.

Aucune couleur ne s'écrit en dur dans un composant.

### 3. Deux réglages indépendants : l'apparence et l'accent

- **Apparence** : Système (suit le navigateur ou la machine), Clair, Sombre. Système est le défaut.
- **Accent** : Lavande, Abricot, Sauge. Lavande est le défaut.

Six combinaisons, une liste fermée. Seuls `primary`, `on-primary`, `primary-soft` et `primary-ink`
changent d'un accent à l'autre ; les gris et les statuts gardent la même teinte. Un statut s'écrit
toujours avec un mot, jamais par sa couleur seule.

Le choix de l'utilisateur est mémorisé dans son navigateur.

### 4. Les contrastes se vérifient sur les six combinaisons

Une garde calculera les contrastes des paires de jetons et refusera une palette qui passe sous 4,5:1
pour du texte et 3:1 pour un contour. Elle découvre les combinaisons, elle ne les énumère pas.

Une exception est assumée : en abricot clair, `primary` face à `surface` ne fait que 2,4:1. Un aplat
`primary` n'y porte jamais seul une information.

### 5. Des composants basiques d'abord

Un composant commence en `mvp` : visuel le plus neutre possible, jetons seuls, mais comportements et
accessibilité déjà là — clavier, rôles et attributs ARIA, focus visible. Son interface est celle qu'on
garde, de sorte que le retravailler ne casse aucun écran.

Le statut est écrit dans le composant et prend trois valeurs :

- `mvp` : basique.
- `fait` : simple et clair, rien à y ajouter.
- `atelier` : composant Atelier approuvé.

### 6. La police est embarquée

Les fichiers de police sont dans le paquet, sous licence ouverte. Inter est provisoire. Le choix
définitif se fait par un audit, une fois les composants créés, sur de vrais écrans.

## Conséquences

- Les composants de l'administration d'Échoppe ne passent pas d'un coup : ils migrent vers
  `@repo/ui` à mesure qu'on les retravaille, et les deux coexistent d'ici là.
- Trois palettes à tenir. Elles dérivent de la même recette — mêmes échelles de clarté, seules la
  teinte et la saturation changent —, de sorte qu'en retirer une ne touche aucun composant.
- La première comparaison des couleurs a laissé passer deux défauts, que le calcul des contrastes a
  trouvés : le texte d'accent sur un fond de sélection clair n'atteignait que 4,0 à 4,1:1, et le gris
  discret en sombre 4,2:1 sur `surface-2`. La garde du point 4 existe pour cela.
- Le choix d'accent ne suit pas l'utilisateur d'un appareil à l'autre. Le stocker dans son profil
  serait possible plus tard, sans toucher les composants.
- Le défaut est le même pour les deux produits. Un accent par défaut propre à chacun reste
  possible.
- La réalisation est au [backlog Prisme](../backlog/prisme.md).

## Détail

→ [conventions § `packages/ui`](../conventions.md#packagesui--composants-dinterface-partagés)
