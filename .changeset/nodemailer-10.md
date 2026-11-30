---
'@echoppe/api': patch
'@echoppe/admin': patch
---

Envoi SMTP : `nodemailer` passe en 10, ce qui corrige des vulnérabilités de déni de service et de
détournement de destinataire. Un nom d'expéditeur contenant des guillemets ou des chevrons ne casse
plus l'en-tête `From`.
