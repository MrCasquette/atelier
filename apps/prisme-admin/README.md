# Dashboard Prisme

L'administration du CMS : une application Vue 3 qui consomme [`@repo/ui`](../../packages/ui/README.md)
et parle à `prisme-api`.

`bun run dev prisme` le sert sur `:3210`, en proxifiant `/api` vers l'API. En production il est servi par
l'API sous `/-/admin` ([ADR-0052](../../docs-internal/decisions/ADR-0052-surfaces-exploitation-image-unique.md)).

## Frontière

| Ici | Dans `@repo/ui` |
|---|---|
| Les écrans, et leurs appels à l'API | Les composants, sans aucun appel |
| Le catalogue de textes des fautes (`src/lib/fault.ts`) | Les jetons, l'apparence et l'accent |
| Le routeur, et la garde de session | Le focus, le clavier et l'ARIA |

Le client est typé par l'application de l'API (`treaty<App>`) : aucune interface d'API ne s'écrit ici
à la main.
