# `@repo/ui` — les composants d'interface partagés

Ce que le paquet livre : **ce qu'un écran d'administration est fait de, sans rien savoir du produit qui
l'emploie**. Les composants Vue, leurs jetons de couleur et les deux réglages de l'utilisateur,
l'apparence et l'accent ([ADR-0078](../../docs-internal/decisions/ADR-0078-un-paquet-d-interface-commun-des-accents-au-choix.md)).

## Frontière

| Ici | Chez le consommateur |
|---|---|
| Le composant : propriétés en entrée, événements en sortie | L'appel à son API, et l'état qui en vient |
| Les jetons et leur liaison à Tailwind (`styles/`) | Le `@import "tailwindcss"` et le `@source` vers ce paquet |
| `bindAppearance` et `useAppearance` | L'appel de `bindAppearance` au démarrage de l'application |
| Les noms, rôles et attributs ARIA, le clavier, le focus | Le texte des libellés et des messages |

## Ce que le paquet ne fait pas

- **Aucun appel d'API, aucune connaissance d'un produit.** Un composant qui a besoin d'une donnée la
  reçoit en propriété.
- **Aucune couleur en dur.** La palette de Tailwind est retirée (`--color-*: initial`) : `bg-blue-600` ne
  produit rien. Seuls les jetons de `styles/tokens.css` existent.
- **Aucune étape de build.** Le paquet livre ses sources, `.vue` et `.ts`, que l'application compile.
- **Aucun barrel pour les composants** : on les importe directement
  (`@repo/ui/components/atoms/Button.vue`), selon [ADR-0016](../../docs-internal/decisions/ADR-0016-conventions-front-admin.md).

## Dépendances

`vue` en pair. Tailwind v4 et Vite servent à l'application consommatrice et au catalogue. La police Inter est
**embarquée** (`@fontsource-variable/inter`), jamais chargée depuis un service tiers.

## Deux points à connaître avant de modifier

**Une application consomme ce paquet ainsi** (Tailwind ignore `node_modules`, où vit le lien vers le
paquet, d'où le `@source` vers ses sources) :

```css
@import "tailwindcss";
@import "@repo/ui/styles.css";
@source "../../../packages/ui/src";
```

**Les tests tournent sous Vitest, pas sous `bun test`** : Bun ne compile pas les `.vue`. Les contrastes des
six thèmes se vérifient dans `src/styles/tokens.test.ts`, qui découvre les accents du CSS. Le catalogue
(`bun run dev` dans ce paquet) montre chaque composant dans ses états.
