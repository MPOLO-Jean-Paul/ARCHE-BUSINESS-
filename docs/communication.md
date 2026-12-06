# Formulaires, WhatsApp et publications

En aperçu, les boutons WhatsApp préparent le message dans le navigateur. L’administrateur peut consulter et publier les contenus autorisés après migration. L’ouverture de la collecte requiert l’accord distinct prévu dans le [guide d’ouverture](recette-ouverture.md).

## Demandes et suivi

La page Devis propose aussi une demande de commande. Une demande de commande déclenche un suivi commercial et une confirmation des conditions par l’équipe. Le formulaire du site recueille l’adresse de réponse. Pour le canal WhatsApp, la personne enregistre sa demande en acceptant la notice puis ouvre un des contacts WhatsApp avec la référence. La conversation reste à envoyer dans WhatsApp. L’administration affiche le canal et peut confirmer la réception après avoir effectivement reçu le message. Les conversations commencées directement dans WhatsApp restent dans la boîte WhatsApp de l’équipe.

Le tableau de bord réunit les demandes par canal, les demandes de commande, les adhésions, les actualités, les abonnements, le courrier et les avis à modérer. Les agents ne voient que les demandes qui leur sont affectées. L’annuaire, les témoignages, les modèles d’e-mail et les publications sont réservés aux administrateurs.

## Courrier

Dans **Paramètres → Courrier et réponses**, un administrateur peut activer ou désactiver et modifier l’accusé de réception de chaque type de demande. Les demandes reçues par formulaire permettent de répondre à l’adresse enregistrée depuis la fiche. Les destinataires sont résolus côté serveur. Les confirmations automatiques, les réponses, les alertes et les annonces utilisent une file persistante.

Avant d’ouvrir la collecte, une personne habilitée valide le prestataire et l’adresse d’expédition. Sur Render gratuit, Arche Business peut utiliser le même mode d’envoi HTTPS que JP Services. Définir une clé d’envoi `RESEND_API_KEY` et une adresse `MAIL_FROM` autorisée sur un domaine déjà vérifié. Lorsque la clé Resend est renseignée, l’application utilise ce transport. [Configuration Resend](https://resend.com/docs/api-reference/emails/send-email)

Le transport SMTP accepte `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` et `SMTP_PASSWORD`. Il exige une authentification et utilise TLS implicite sur 465 ou STARTTLS sur 587 et 2525. Sur Render gratuit, vérifier que le prestataire SMTP prend en charge 2525 avec STARTTLS. [Restrictions du forfait gratuit Render](https://render.com/docs/free#free-web-services)

Pour les deux transports, renseigner l’adresse d’expédition `MAIL_FROM` et l’origine HTTPS `SITE_URL` dans l’environnement autorisé. `MAIL_ADMIN_NOTIFY_TO` peut désigner la boîte de l’équipe qui reçoit les alertes de nouvelles demandes sur les deux canaux. L’alerte contient la référence, le canal et le lien administratif. L’adresse d’expédition doit être en mesure de recevoir les réponses. En mode aperçu, un administrateur authentifié avec MFA peut utiliser **Envoyer un e-mail de test** dans **Courrier et réponses**. Le test envoie un message fictif seulement à l’adresse d’expédition configurée. Vérifier sa réception avant d’ouvrir la collecte.

Une tentative d’envoi est lancée après l’enregistrement. **Traiter les envois** permet de traiter le reliquat, de reprendre les échecs et de relever les envois interrompus à vérifier auprès du prestataire. Le tableau de bord affiche l’état de la file. Les lots sont plafonnés pour limiter les délais sur Render. L’administrateur vérifie le compteur des envois en attente après une annonce et traite le reliquat. Les envois interrompus marqués « Envoi à vérifier » font l’objet d’un contrôle avant d’envisager un nouvel envoi depuis la demande.

## Actualités, abonnements et témoignages

Dans **Vitrine → Actualités**, créer un brouillon, saisir le titre et la description, puis ajouter ou retirer un média. Les images fixes sont converties en WebP. Les vidéos MP4 et WebM sont limitées à 8 Mo et entrent dans le quota de stockage PostgreSQL de l’entreprise. Le média d’un brouillon reste privé. Au moment de publier, l’administrateur peut prévenir les abonnés confirmés. L’inscription demande un consentement et un lien de confirmation valable deux jours. Chaque annonce fournit un lien de désabonnement.

Dans **Vitrine → Témoignages**, tous les avis s’affichent avec des étoiles jaunes, la note et sa signification. Les niveaux vont de « Très insatisfait » pour une étoile à « Très satisfait » pour cinq. La personne autorise la publication de son nom affiché et de son commentaire. Un avis apparaît à l’accueil après publication explicite. L’administrateur garde privé ou retire tout avis non autorisé et peut le supprimer. Aucun avis de démonstration ne fait partie des migrations.

## Recette et livraison

La migration `010` est additive. L’appliquer d’abord avec `pnpm db:migrate` sur le PostgreSQL fictif décrit dans le README. En `ARCHE_RECETTE=1`, le transport d’e-mail est simulé et limité aux adresses `@example.test`. `MAIL_ADMIN_NOTIFY_TO=administration@example.test` permet de vérifier les alertes dans cet environnement. Les tests vérifient le traitement et l’état en file. Une recette de livraison du SMTP réel reste à réaliser par l’équipe sur une adresse d’essai autorisée avec les réglages du prestataire retenu.

Avant une livraison réelle, faire approuver la sauvegarde, l’application de la migration sur le service cible, les notices et les durées de conservation pour la file d’e-mails, les avis et les abonnements. La collecte et l’indexation ont chacune leur propre autorisation. Les contenus publiés se limitent aux médias et textes dont la diffusion a été approuvée.
