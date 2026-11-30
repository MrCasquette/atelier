---
'@echoppe/api': minor
'@echoppe/admin': minor
---

La limitation de débit s'applique sans Redis : les compteurs vivent en mémoire, et dans Redis si
`REDIS_URL` est renseignée.

**À faire si l'API est derrière un proxy** : régler `TRUSTED_PROXY_HOPS` (`1` pour un seul proxy).
Sans cela, tous les visiteurs partagent les mêmes limites. L'adresse enregistrée par le journal
d'audit et les sessions suit désormais ce même réglage.
