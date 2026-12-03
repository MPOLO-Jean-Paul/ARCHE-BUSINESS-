# Activation des demandes et de l’annuaire

L’aperçu Render gratuit conserve `PUBLIC_LAUNCH=0` et reste non indexé. Il prépare un
message WhatsApp sans écrire dans une base. Ne pas utiliser la base d’un autre site.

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
4. Après validation du traitement des données, du domaine et du compte admin,
   activer `PUBLIC_LAUNCH=1` **sur la production uniquement**. Vérifier l’origine
   canonique, `/robots.txt`, `/sitemap.xml` et `/api/health`. Pour suspendre la
   collecte, rétablir `PUBLIC_LAUNCH=0` et redéployer, sans supprimer les demandes.
5. Publier uniquement de vrais profils et logos dont la diffusion a été autorisée.
