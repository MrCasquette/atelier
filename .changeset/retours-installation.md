---
'create-echoppe': patch
'@echoppe/api': patch
'@echoppe/admin': patch
---

L'installation se déroule sans piège : les étapes affichées attendent que l'API soit saine
(`up -d --wait`) et suivent le gestionnaire de paquets utilisé ; le gabarit s'installe sous pnpm le
jour d'une publication. `admin:create` annonce la longueur minimale, redemande au lieu d'abandonner,
et dit quand les migrations ne sont pas finies.
