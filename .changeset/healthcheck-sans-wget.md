---
'@echoppe/api': patch
'@echoppe/admin': patch
---

Le conteneur redevient `healthy`. En 0.9.3, le contrôle de santé appelait `wget`, absent de la
nouvelle base Debian : l'API répondait mais restait `unhealthy`, ce qui bloquait `docker compose up
--wait` et les proxys qui écartent un conteneur non sain.
