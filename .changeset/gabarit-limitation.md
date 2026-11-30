---
'create-echoppe': patch
---

La boutique générée transmet `TRUSTED_PROXY_HOPS` et `REDIS_URL` à l'API. Pour une boutique déjà
créée, ces deux lignes s'ajoutent à `api.environment` dans `compose.yaml`.
