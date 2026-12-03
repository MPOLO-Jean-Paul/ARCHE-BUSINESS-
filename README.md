# Arche Business — V1 de recette
Branche dédiée `arche-business`. Référence technique et graphique : JP-SERVICES-SITE, branche ccr-598b649d-2fiktj (Next.js 16, React 19, TypeScript, Geist, Tailwind 4, icônes Lucide, PostgreSQL/Drizzle). Adaptation bleu marine/orange, surfaces sobres, navigation responsive, illustrations SVG non photographiques. Aucun code métier JP Services ni donnée de ses clients réutilisés.

## Démarrage
Node 22 et pnpm 10. Installer avec `pnpm install`, copier .env.example vers .env.local, configurer DATABASE_URL et SESSION_SECRET (32 caractères minimum), SITE_URL (origine HTTPS finale). Pour les scripts, exporter les variables dans le terminal : `pnpm db:migrate` puis `pnpm db:admin` avec ADMIN_EMAIL et ADMIN_PASSWORD. Effacer le mot de passe initial des variables ensuite. `pnpm dev`, `pnpm typecheck`, `pnpm test`, `pnpm build`.

Le catalogue de démonstration est disponible sans base ; une base configurée mais inaccessible produit une erreur visible, pas de faux devis. Le formulaire est bloqué tant que PUBLIC_LAUNCH=0. Ne pas ouvrir en production avant validation juridique, MFA, protection anti-abus globale/IP, tests de sauvegarde/restauration et tests de recette. Authentification JWT et bcrypt de base, rôle vérifié en base à chaque requête ; révocation de session individuelle et MFA à compléter. Administration : consultation (100 dernières demandes), modification des statuts et des prestations, journal SQL ; affectation des agents, gestion des comptes, filtres, exports et audit avancé restent à compléter. Pas de suivi V2 sans validation.

Tarifs corrigés d'après les dernières instructions : express 26 USD/kg, standard 19,50 USD/kg, électronique 22 USD (unité inconnue), ordinateur 100 USD/pièce. Les autres tarifs viennent du cahier des charges. QR définitif à créer vers SITE_URL/contact seulement après validation du domaine et test sur appareils. Les illustrations sont schématiques, pas des photos de l'entreprise. Pas de domaine ni d'adresse électronique inventés.

## Administration — évolution
Migration 002 obligatoire : sessions révocables, attribution des devis, création/désactivation des agents, filtres par date/service/statut, export CSV administrateur (5 000 maximum), journal des opérations. Les anciens JWT doivent être renouvelés. MFA TOTP intégré dans la migration 003 ; récupération des comptes et tests de sécurité complets restent à valider. Les tests avec PostgreSQL restent à effectuer.

## MFA V0.2
Avant migration, sauvegarder la base. Configurer MFA_ENCRYPTION_KEY avec 32 octets aléatoires en hexadécimal (openssl rand -hex 32). Créer un secret TOTP Base32 de 160 bits minimum dans un gestionnaire de mots de passe, l'enregistrer dans l'application d'authentification de l'administrateur et le passer temporairement via ADMIN_TOTP_SECRET. Pour un compte admin existant, exécuter pnpm db:mfa après migration ; cela révoque ses sessions. Retirer les secrets temporaires et le mot de passe initial de l'environnement de déploiement. Conserver la clé MFA dans une sauvegarde sécurisée. Aucun secret ne doit être commité. Le formulaire public reste désactivé en préproduction. Les tests d'intégration et de restauration demeurent requis avant lancement.

## V0.3 — recette automatisée
Le dépôt utilise des identifiants Git SHA-256 : la CI initialise Git avec le format correspondant à GITHUB_SHA et vérifie le commit effectivement récupéré. Les tests Playwright couvrent les largeurs 320, 375, 768, 1024 et 1440 px, les trois contacts, le calculateur, la persistance des demandes, l'idempotence, les permissions, le MFA et la révocation. PostgreSQL 16 est lancé uniquement dans la CI, avec identifiants de test. Un dump/restauration sur une autre base de test est prévu dans le workflow. Les rapports ne contiennent que des données fictives. En local : démarrer une base de test dédiée, exporter les variables CI adaptées, migrer, initialiser l'administrateur, compiler puis pnpm test:e2e. Ne jamais exécuter la recette contre une base de production. Le formulaire public reste fermé par défaut. Les résultats ne sont considérés validés qu'après réussite effective de GitHub Actions.

## V0.3.1 — correctifs de recette
Le premier build V0.3 a réussi, ainsi que 6 des 8 scénarios Playwright. Le stockage JSONB du catalogue contenait des chaînes JSON au lieu d'objets. Migration 004 : réparation des chaînes valides, contraintes d'intégrité et paramètres SQL explicitement typés texte avant conversion JSONB. Sauvegarder avant migration sur une base existante ; si une chaîne est invalide, la migration échoue et demande une intervention. Le catalogue est désormais validé côté serveur. En préproduction, le formulaire de devis est remplacé par un accès clair aux contacts WhatsApp. Le menu mobile inclut un accès direct au devis et se ferme avec Échap. Les tests restent à relancer sur ce commit.

## V0.4 — expérience et mise en production préparée
Recette V0.3.1 intégralement réussie (8 scénarios Playwright, compilation et restauration PostgreSQL). V0.4 ajoute un parcours d'expédition sur l'accueil, métadonnées et sitemap des prestations, données structurées sans coordonnées inventées, changement de mot de passe avec révocation des sessions. Le nouveau commit reste à valider. Le domaine, les mentions juridiques, la base distante et les photographies officielles restent à confirmer. Aucun suivi V2 ni lancement public automatique.

## V0.4.1 — aperçu Render
Configuration gratuite dans render.yaml et guide docs/deploiement-preview.md. Sans base et avec PUBLIC_LAUNCH=0, le catalogue est disponible, l'administration neutralisée. Route /api/health et script de vérification de l'URL. V0.4.0 a compilé et réussi 8/9 scénarios ; le test canonical accepte désormais la normalisation Next.js avec ou sans slash. La nouvelle recette est à confirmer. Aucun service distant créé par ce commit.

## V0.5 — design et fluidité
En-tête responsive, menu mobile accessible, thème persistant initialisé avant affichage, cartes de services homogènes, recherche et filtres locaux, tarifs et estimation en deux colonnes sur desktop, formulaires structurés et skeleton de chargement. Animations CSS légères, désactivées si l'utilisateur préfère limiter les mouvements. Aucun tarif, contact ni fonctionnement serveur modifié. Le service Render Free auto-déploie la branche arche-business ; vérifier la recette et le déploiement avant de qualifier cette version de validée.

## V0.9 — parcours commercial et fluidité
V0.8 validée par la CI et déployée sur Render. Comparaison des prestations aériennes avec les prix de la base, continuité du choix entre calculateur et devis, préparation locale du message WhatsApp en aperçu (aucun enregistrement, aucun envoi automatique), indicateur de navigation Next.js et pages de récupération. Respect des mouvements réduits. Tarifs et contacts inchangés. V0.9 à valider après compilation. La production reste fermée.

## V0.9.3 — cadres éditoriaux
Les cinq visuels WebP validés et ajoutés par le propriétaire sont conservés sans modification. Cadre principal au ratio naturel 3:2 avec bande d’information séparée ; cartes de service homogènes, catégories discrètes, tarifs et délais issus du catalogue, actions Détails et Devis. Aucun filtre coloré ni effet de luminosité sur les images. Les visuels restent identifiés comme illustrations générées, et les animations sont désactivées en mouvement réduit. Recette responsive à cinq largeurs avec vérification du décodage des images et de l’alignement des cartes. Déploiement Render Free inchangé.

## V0.9.4 — finition JP Services adaptée
Référence consultée : JP-SERVICES-SITE, branche ccr-598b649d-2fiktj, commit 058172857692c035129940ab02e9e2979a792a70. Reprise des principes de responsive-type.css, native-feel.css, consistency.css, material3.css et desktop-refinement.css, ainsi que du composant de progression de navigation adapté. Palette Arche conservée, logo transparent et photographies intactes. Contraste contrôlé sur les paires de couleurs principales (objectif WCAG AA 4,5:1 pour le texte courant, 3:1 pour le focus), ce qui ne constitue pas un audit WCAG exhaustif. Contrôles tactiles 44 px, transition de page légère, champs avec symboles locaux, thème sombre lisible et mouvement réduit. V0.9.3 validée et publiée ; V0.9.4 à vérifier après compilation. Aucun changement des tarifs, contacts, cookies ou hébergement.

## V0.9.5 — navigation de pied de page et animations
Bouton Retour en haut avec ancre de repli, focus clavier et défilement respectant la préférence de mouvement réduit. Animations d’entrée discrètes sur les sections, sans masquer les contenus avant le chargement JS. Correction de la mesure de contraste Playwright : conversion des couleurs CSS valides via le navigateur, sans assouplir les seuils. Version 0.9.4 publiée, compilation réussie mais 19/20 scénarios réussis (NaN dans le calcul de contraste). Les nouveaux tests restent à valider. Aucun changement de tarif, d’image, de traitement des données ou d’hébergement.

## V0.9.6 — référence JP Services mobile
BackToTop flottant (icône seule, après 1,5 écran), AutoScrollRow repris du dépôt JP-SERVICES-SITE, branche ccr-598b649d-2fiktj. Cartes mobiles à défilement horizontal, points, pause, arrêt hors écran et mouvement réduit ; grille desktop conservée. En-tête mobile menu à gauche, symbole Arche transparent, recherche locale fonctionnelle et devis. Pied de page clair tonal avec variante sombre, contraste renforcé, boutons d’accueil arrondis. Les cinq photographies approuvées et les tarifs restent intacts. Recherche locale sans journalisation. V0.9.5 validée et publiée. V0.9.6 à vérifier après compilation et tests.

## V0.9.8 — présentation institutionnelle
Suppression des deux légendes visibles sur l’accueil, conservation des crédits des illustrations sur À propos et des descriptions alternatives. Mission et valeurs rédigées comme engagements, secteurs limités aux activités du catalogue. Mise en page responsive, liens vers prestations et localisation, sans changement des tarifs, images, contacts ou configuration. V0.9.7 publiée et tests réussis ; V0.9.8 en validation.

## V0.9.9 — correction de l’intégration cartographique
Le document initial conserve sa CSP lors des navigations Next.js côté client. Autorisation étroite des chemins Google Maps sur les pages publiques, interdiction des cadres tiers dans l’administration et maintien des autres protections. URL canonique www.google.com/maps, chargement après consentement explicite et lien externe de secours permanent. Test navigateur vérifiant le contenu du cadre simulé après accès direct ET depuis l’accueil ; le fournisseur réel doit encore être vérifié sur le site publié. V0.9.8 publiée et CI réussie.

## V0.10.0 — Membres et partenariats
Migration 006 : annuaire public modéré, demandes d’adhésion privées. Administration réservée aux admins ; création, modification, ordre, publication, retrait, suppression, photos/logos JPEG/PNG/WebP réencodés côté serveur et stockés dans PostgreSQL. Une acceptation crée une fiche partenaire brouillon, jamais publiée automatiquement. Aucun contact privé dans le carrousel. Sans base ni lancement public, sections vides réelles et demande via WhatsApp, pas de faux partenaires. Exécuter pnpm db:migrate sur la base privée avant activation. Pas de changement de configuration Render ni de base payante.

## V0.10.1 — revue générale
V0.10.0 publiée et CI complète réussie (migrations, compilation, tests, restauration). Navigation partenaires accessible depuis menu mobile et pied de page. Préparation locale d’une proposition WhatsApp en aperçu, sans transmission automatique. Idempotence des adhésions renforcée, traitement JSON invalide, réponses non mises en cache. Aperçus des images de fiches réservés aux admins, filtres et compteurs sur les fiches chargées. Pause clavier sur les carrousels et finitions responsive. Tests étendus aux pages partenariat et détails, upload et réencodage des photos, accès aux brouillons, doublons et erreurs. La base de production demeure non connectée ; aucun changement d’hébergement, de tarifs ou de visuels.

## V0.10.2 — finition éditoriale et continuité commerciale
V0.10.1 publiée et CI complète réussie. Nouvelle couche éditoriale pour l’ensemble des zones, images existantes réutilisées dans les détails, liens tarifaires vers le calculateur, poids/quantité/dimensions validés transmis au devis (aucune donnée d’identité dans l’URL), recherche globale du catalogue actif sans cache, gestion des dialogues et navigation, vérification de la connexion PostgreSQL par la route santé si configurée. Tests unitaires et navigateur supplémentaires. La base de production n’est pas connectée ; aucun lancement public, changement des tarifs ou abonnement engagé. Les visuels restent des illustrations et aucune photo d’équipe fictive n’est créée.

## V0.10.3 — correctifs de l’audit
Accueil mobile allégé, choix de cookies plus court et prix sans unité présenté
sur devis. L’accueil utilise des icônes et un encart éditorial en attendant des
photos réelles autorisées. Le pipeline de recette couvre l’enregistrement d’une
demande depuis le formulaire mobile, sans publication automatique. Voir le
[guide d’activation](docs/activation-partenariats.md) pour la configuration de production.
