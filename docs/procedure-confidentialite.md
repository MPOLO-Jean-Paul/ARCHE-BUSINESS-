# Procédure interne de confidentialité — projet à valider

Statut : brouillon opérationnel. Aucune donnée client réelle n'a servi à préparer ce document. Les responsables, bases légales, délais et prestataires doivent être validés avant ouverture. Ce document ne vaut pas attestation de conformité.

## Registre à compléter avant ouverture

| Traitement | Données strictement nécessaires | Accès | Décision à valider |
|---|---|---|---|
| Devis | coordonnées commerciales, référence, nature de la marchandise et caractéristiques nécessaires | admin, agent affecté | base juridique, conservation et exception litige |
| Partenariat | organisation, coordonnées du contact, secteur et proposition | admin | durée si accepté/refusé, suppression |
| Annuaire public | nom et fonction ou description, visuel autorisé et date pour partenaire | visiteurs, modification admin | preuve d'autorisation, retrait |
| Comptes | identifiant, empreinte mot de passe, secret TOTP chiffré, sessions | opérateurs autorisés selon tâche | révocation, durée des journaux |
| Limitation et audit | clés pseudonymisées ou identifiants techniques, action, date, volume export | opérateurs autorisés | durée, purge, accès aux logs |
| Sauvegardes | données nécessaires à la restauration | opérateurs habilités | fréquence, durée, support, accès aux clés et suppression |

Renseigner : identité juridique exacte, contact confidentiel autorisé, responsable et suppléant, sous-traitants et lieux de traitement (hébergement, base, sauvegarde, messagerie), bases de traitement, contrats, règles locales et éventuels transferts internationaux. Ne pas copier de pièces d'identité dans un ticket de support. Ne pas considérer le code ou la notice d'aperçu comme validation juridique.

## Exercice des droits

1. Enregistrer un numéro de dossier sans données sensibles, date, type de demande, responsable attribué et échéance légale confirmée.
2. Accuser réception via le canal choisi. Vérifier l'identité de façon proportionnée et sécurisée, sans demander systématiquement un document d'identité ; suspendre la communication en cas de doute.
3. Identifier le périmètre exact : devis et références, demande d'adhésion, fiche publiée ou compte. Ne jamais communiquer les informations d'un autre client ou un secret d'authentification.
4. Déterminer les obligations de conservation ou exceptions applicables avec le responsable. Pour un accès, préparer seulement les éléments concernant la personne ; valider la remise sécurisée. Pour correction, limitation ou suppression, faire approuver l'action et enregistrer les références non sensibles.
5. Si une suppression est autorisée, préparer une opération ciblée avec sauvegarde contrôlée et revue par une seconde personne ; ne pas exécuter de purge générale. Retirer les fiches publiques si applicable. Le mécanisme de suppression sur les sauvegardes et l'interdiction de réintroduire des données supprimées après restauration doivent être définis avant ouverture.
6. Répondre avec le résultat, les éventuelles limites justifiées, les voies de recours applicables et la date. Clôturer avec un journal minimal, sans recopier les documents personnels.

Aucun délai chiffré n'est déclaré obligatoire sans vérification du cadre juridique. Les délais opérationnels et la durée de conservation doivent être renseignés par le responsable compétent.

## Incident de confidentialité

- Signaler immédiatement au responsable désigné, préserver les preuves de manière privée et limiter la diffusion.
- Contenir le périmètre affecté ; suspendre les accès concernés suivant une décision autorisée ; ne pas détruire les preuves.
- Évaluer personnes, données, exposition, durée et conséquences ; déterminer les notifications et délais légaux avec le responsable.
- Consigner décisions, correction, vérification et retour d'expérience. Ne pas publier de données ou journaux sensibles dans GitHub.
- Rejouer l'exercice sur fixtures fictives avant l'ouverture.

## Dossier de recette propriétaire

| Point | Preuve à fournir | État |
|---|---|---|
| Identité et contact confidentialité | confirmation écrite du propriétaire | à confirmer |
| Trois numéros et itinéraire | confirmation titulaire, ouverture WhatsApp sans envoi, appel non déclenché, contrôle du point de retrait | à confirmer |
| Horaires et zones desservies | liste validée, corridor Chine–RDC et restrictions exactes | à confirmer |
| QR | URL finale, HTTPS et lecture sur deux appareils ; pas de QR définitif avant validation | à confirmer |
| Barème | unités, seuils, délais, minimums, suppléments, date d'effet | à confirmer |
| Rétention et sauvegardes | règles par traitement, restauration, droits d'accès, gestion des suppressions | à confirmer |
| Hébergement et provenance réseau | contrat d'entrée attesté et contrôle de l'accès à l'origine | à confirmer |
| Photos | fichiers réels, droit de publication et description vérifiée | à confirmer |

## Garde-fou

Ne pas activer PUBLIC_LAUNCH, ne pas activer l'indexation distante, ne pas configurer de DNS, ne pas fusionner ou déployer sur la seule base de ce document. Une décision écrite distincte et une recette technique complète sont requises.
