---
'@echoppe/api': patch
---

Le service et les schémas de l'identité du site (site, entité légale, pays) viennent désormais du
paquet partagé `@repo/identity`, le gestionnaire d'erreurs de `@repo/http`, et la lecture publique
des pages avec la substitution des variables de `@repo/pages`. Aucun changement de comportement ni
de contrat : l'exigence de facturation et les réglages restent ceux d'Échoppe.
