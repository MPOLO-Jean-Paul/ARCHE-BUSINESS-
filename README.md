# Arche Business

Vitrine et espace commercial Next.js pour Arche Business. La version auditée `0.10.21` correspond au commit `103d6c8ca41f` de `arche-business`. La livraison de perfectionnement passe par une PR brouillon et la vérification des résultats sur le commit proposé.

## Développement

Node.js 22 et pnpm 10.28.0. Le verrou est versionné. Un environnement sans configuration de lancement présente le catalogue de référence et propose de préparer les demandes sur WhatsApp. Une base PostgreSQL est nécessaire pour l’administration. La page de santé expose un état de service sans informations de connexion.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm test
```

Les modèles de données sont dans `db/`. `pnpm db:migrate` applique les migrations en ordre et initialise les prestations de référence absentes. La migration `009` ajoute la preuve de double authentification aux sessions, l’enrôlement des agents et le volume au journal. Elle impose une reconnexion des anciennes sessions administrateur. L’agent sans MFA accède à son compte pour terminer l’enrôlement, puis se reconnecte avec un code TOTP pour consulter ses devis attribués. La migration `010` ajoute la communication par formulaire, le suivi WhatsApp, la file d’e-mails, les actualités, les abonnements et les avis.

## Recette locale fictive

Utiliser un PostgreSQL 16 isolé, sur une interface de boucle locale, avec une base nommée `arche_recette` et un utilisateur `arche`. Renseigner `DATABASE_URL`, `SESSION_SECRET` et `MFA_ENCRYPTION_KEY` avec des valeurs exclusivement fictives. Définir `SITE_URL=http://localhost:3000`, `ARCHE_RECETTE=1`, `PUBLIC_LAUNCH=0` et `PUBLIC_INDEXING=0`. Playwright démarre son propre serveur de boucle locale, refuse de réutiliser un serveur déjà démarré et n’accepte que cette configuration fictive. Les scénarios créent leurs comptes de test.

```sh
pnpm db:migrate
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

Le job indépendant de restauration utilise un autre conteneur et la base source fictive `arche_recette_source`. Après `pnpm db:migrate` sur cette base, `bash scripts/recette-restore.sh <conteneur-postgres-16>` chiffre, restaure puis compare le schéma, les volumes, le contenu et les séquences. Les captures et traces restent dans l’espace de recette ou dans des artefacts accessibles uniquement si le dépôt est privé.

## Aperçu et ouverture

`PUBLIC_LAUNCH` pilote la collecte réelle. `PUBLIC_INDEXING` pilote l’indexation et exige une origine HTTPS configurée dans `SITE_URL`. Les deux options sont à `0` par défaut. Le choix d’indexer ou de collecter requiert une décision distincte. La configuration Render versionnée conserve le palier gratuit et désactive le déploiement automatique.

- [Formulaires, communication, actualités et témoignages](docs/communication.md)
- [Recette, validations et écarts](docs/recette-ouverture.md)
- [Configuration de l’aperçu Render](docs/deploiement-preview.md)
- [Activation de la collecte et de l’indexation](docs/activation-partenariats.md)
- [Sauvegarde, restauration, retour arrière et récupération MFA](docs/exploitation.md)
- [Conservation, effacement et demandes privées](docs/confidentialite-securite.md)
