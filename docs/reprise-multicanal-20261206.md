# Reprise du chantier multicanal

Cette branche réunit l’aperçu déjà déployé (2084dd5e1bd0) et le dernier brouillon Codex (1548b5107e7d). Elle conserve leurs changements et les résolutions multicanales de la PR #6, notamment les canaux de devis, commande et partenariat, le courrier simulé, les actualités, les témoignages et les étoiles jaunes. Les correctifs de l’aperçu (estimation/devis, pagination de l’annuaire et libellés des contacts) sont maintenus.

- La recette typographique vérifie la graisse de la police dans la plage prévue, tout en conservant la vérification Geist, des boutons et de la lisibilité.
- La recette de récupération MFA choisit des codes distincts selon l’intervalle courant. Aucun changement dans la politique MFA côté serveur.
- Le formulaire de témoignage ne montre plus une confirmation sur une réponse HTTP incomplète. Il conserve la saisie si l’enregistrement n’est pas confirmé.
- Cette branche n’a pas vocation à être fusionnée avec les anciens brouillons #4/#6 en plus de cette intégration : garder une seule ligne de livraison.

Aucun déploiement dans ce lot. Avant une livraison : recette verte sur ce commit, migration 010 et sauvegarde à valider avec le propriétaire, configuration du courrier et décisions commerciales distinctes. Les tests utilisent une base et une messagerie fictives. Ni collecte, ni indexation, ni courrier réel ne doivent être activés pendant les essais.
