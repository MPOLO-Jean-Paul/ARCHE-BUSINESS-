# Activation des demandes et de l’annuaire

L’aperçu Render gratuit conserve `PUBLIC_LAUNCH=0` et `PUBLIC_INDEXING=0`. Il prépare un
message WhatsApp sans écrire dans une base. Utiliser une base PostgreSQL dédiée à Arche Business.

1. Sur l’environnement de production validé, relier un PostgreSQL dédié. Configurer
   `DATABASE_URL`, `SESSION_SECRET`, `MFA_ENCRYPTION_KEY` et l’origine HTTPS officielle
   dans `SITE_URL`. Ne stocker aucun secret dans le dépôt.
2. Sauvegarder une base existante, appliquer `pnpm db:migrate`, initialiser ou vérifier
   le compte administrateur et son MFA, puis retirer les secrets d’initialisation.
3. Faire la recette avec des données fictives dans un environnement séparé :
   formulaire mobile, réception dans Administration > Membres et partenaires,
   contrôle des rôles, approbation en brouillon, publication autorisée et absence
   de coordonnées privées sur la page publique. Le workflow GitHub utilise sa
   propre base PostgreSQL de test.
4. Obtenir l’accord distinct de Jean Paul pour la collecte. Après validation du traitement
   des données, du domaine et des accès, le responsable peut activer `PUBLIC_LAUNCH=1`
   en production et vérifier `/api/health`. Pour suspendre la collecte, revenir à
   `PUBLIC_LAUNCH=0` et appliquer la configuration au service en conservant les demandes.
5. Obtenir un accord distinct pour l’indexation. Après validation de l’origine HTTPS,
   le responsable peut activer `PUBLIC_INDEXING=1` puis vérifier la balise canonique,
   `/robots.txt` et `/sitemap.xml`. La procédure fonctionne indépendamment de la collecte.
6. Publier uniquement les profils et logos réels dont la diffusion a été autorisée.
