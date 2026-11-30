---
'@echoppe/api': patch
'@echoppe/admin': patch
---

Le socle commun aux deux produits rejoint les paquets partagés : administration des pages,
frontière HTTP, contrat de faute, amorçage du propriétaire, journal d'audit et clés d'API.
Le comportement et le contrat d'API d'une boutique ne changent pas.

L'image est construite sur une base Debian épinglée sur son digest.
