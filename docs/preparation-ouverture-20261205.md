# Préparation à l’ouverture — brouillon du 05/12/2026

## État et limites
Base : checklist/arche-restore-validation, 1674c05e797f. La dernière CI applicative (47369576655) a réussi 20 tests unitaires, le build et 45/46 tests navigateur. L'unique scénario opérationnel atteint 120 s pendant la navigation administrative ; le message de fermeture du contexte n'établit pas le contrôle bloquant. Le découpage en parcours et les étapes nommées permettent de diagnostiquer chaque attente sans relever le délai du scénario monolithique. Le job restore était ignoré. Aucune certification de la nouvelle branche avant CI verte. Le dépôt est public : garder les rapports et captures en local, ne pas les publier dans les artefacts. Le lockfile est absent : l'installation de transition produit un candidat, mais release-gate échoue jusqu'à son versionnement et à la réussite des deux jobs. Render proposé en frozen uniquement ; aucun déploiement ni changement de réglage distant.

## Décisions commerciales — ne pas modifier le catalogue avant accord
| Prestation | État du code | Décision attendue |
|---|---|---|
| Express | 26 USD/kg, 5–7 jours | Confirmer 26 USD/kg ou ancienne référence 50 USD et son unité |
| Standard | 19,50 USD/kg, 10–14 jours | Confirmer délai, minimum et supplément |
| Téléphone | 50 USD/pièce | Confirmer ou non 35 USD pour valeur strictement inférieure à 100 USD ; préciser justificatif et traitement à 100 USD |
| Électronique | 22 USD de référence sans unité ; affichage Sur devis | Unité, délai et minimum ; aucun calcul avant accord |
| Autres | Catalogue existant inchangé | Confirmer chaque montant, unité, délai, minimum, supplément et date d'effet |

Après signature du barème : une seule source versionnée, contrôles de cohérence public/admin/calculateur/devis, migration additive revue et testée, devis historiques inchangés. Zones Chine–RDC, itinéraire, coordonnées, horaires, trois WhatsApp et contact de secours à confirmer par le propriétaire avant affichage de nouvelles informations. Ne pas inventer de partenaires, photos, chiffres ou témoignages. Photographies seulement si droits documentés, sinon pictogrammes. QR à générer et tester après validation du domaine. Adresse canonique souhaitée : https://arche.jp-services.org ; alias www uniquement si DNS, certificat et gratuité confirmés. Aucun changement DNS dans ce lot.

## Recette et livraison
Node 22, pnpm 10.28.0. Sur un environnement isolé et sans secrets réels : récupérer le candidat pnpm-lock.yaml issu de la CI, contrôler sa correspondance avec package.json et la provenance des résolutions, le versionner, puis :
```sh
pnpm install --frozen-lockfile
pnpm audit --prod --audit-level high
pnpm typecheck
pnpm test
pnpm db:migrate
pnpm db:admin
pnpm build
pnpm exec playwright install --with-deps chromium
pnpm test:e2e
```
Utiliser exclusivement le PostgreSQL local jetable arche_test du workflow, avec les paramètres fictifs de CI. Ne jamais réutiliser un serveur existant ni exporter des variables de production. Les parcours de collecte existants utilisent PUBLIC_LAUNCH=1 uniquement dans la CI isolée ; aucun changement de la valeur distante. Captures privées : conserver test-results et playwright-report dans un dossier local non synchronisé/publié, vérifier absence de données réelles avant partage autorisé. Le job restore compare toutes les tables applicatives, empreintes, schéma et séquences ; ne pas télécharger un dump de production. Enregistrer les résultats et le SHA. Contrôler temps de réponse, images, réveil et indisponibilité sur environnement isolé, pas de test de charge public.

## Proposition de sauvegarde et retour arrière — à valider
Responsable technique : à désigner par le propriétaire ; suppléant distinct à désigner. Objectifs proposés (non garantis) : RPO 24 h, RTO 4 h. Sauvegarde quotidienne et avant chaque migration, rétention proposée de 7 copies quotidiennes et 4 hebdomadaires, uniquement sur supports privés existants, gratuitement avec pg_dump et age ou GPG. Générer la clé de chiffrement hors dépôt, conserver deux copies de récupération séparées de la base, tester le déchiffrement. Le responsable doit confirmer que l'espace disponible suffit ; aucune offre payante. Exemple pour la base fictive locale : pg_dump --format=custom --dbname=arche_test | age -r "$BACKUP_PUBLIC_KEY" -o backup.dump.age ; calculer sha256sum du fichier chiffré, vérifier avant transfert. Ne pas stocker mot de passe dans une commande ni de dump en clair durable. Exercice mensuel dans PostgreSQL isolé : vérifier empreinte chiffrée, déchiffrer en flux vers pg_restore --exit-on-error sur une base neuve, comparer schéma, volumes et empreintes, consigner durée et résultat. Détruire l'instance d'exercice. Une sauvegarde non restaurée n'est pas une preuve. En production la procédure ne sera exécutée qu'après accord explicite et par le responsable habilité.

Retour arrière : suspendre les écritures si nécessaire après autorisation ; relever SHA exact, contrôler le dernier backup vérifié et compatibilité des migrations ; revenir au précédent artefact/commit validé via l'interface d'hébergement seulement sur accord distinct ; ne jamais restaurer par-dessus des écritures récentes sans arbitrer leur perte ; restaurer d'abord dans une instance séparée, tester puis faire décider la bascule. Si échec, maintenir l'ouverture fermée, conserver les preuves et escalader. Pas de rollback automatique de données.

## MFA, sécurité et données
Export : POST de même origine, rôle admin et confirmation du mot de passe, compte TOTP enrôlé, limite globale et par acteur, journal minimal (acteur, date SQL, volume). Une nouvelle validation TOTP spécifique à l'export reste à étudier. Pour les agents : concevoir enrôlement TOTP par session de configuration ne donnant pas accès aux devis, validation du premier code, stockage chiffré, récupération vérifiée, révocation des sessions anciennes, puis activation obligatoire après exercice et accord. Aucun assouplissement du MFA admin ni accès de secours permanent. Pour la récupération : identité du demandeur contrôlée hors bande par deux personnes habilitées, incident consigné sans secret, révocation des sessions, rotation du TOTP via procédure administrative contrôlée, contrôle d'un nouveau code, confirmation et clôture. Si identité non vérifiable, compte bloqué. Exercices sur comptes fictifs ; documenter contacts de secours et responsable avant mise en service. Pas d'IP issue d'un en-tête sans contrat de proxy et origine de confiance vérifiés. Étudier CSP nonce par requête ou hash de script de thème, avec tests clair/sombre, cache et navigation Next.js avant changement. Les agents ne sont pas encore soumis au MFA dans ce brouillon.

Indexation et collecte doivent être pilotées par drapeaux distincts, fermés par défaut, avec tests et autorisation indépendante ; non implémenté ici. Notices : faire confirmer l'identité juridique, l'adresse, les coordonnées et le responsable du traitement. Proposer (à valider juridiquement et commercialement) une durée pour devis inactifs et demandes de partenariat, journaux minimaux et sauvegardes ; définir les bases de conservation et exceptions, registre des demandes, vérification proportionnée de l'identité, accès restreint, accusé de réception, traitement, effacement documenté et expiration des sauvegardes. Ne pas affirmer une conformité juridique sans validation.

## Conditions bloquantes
CI complète verte sur le même SHA, lockfile commité, restauration prouvée, MFA agents et récupération validés, CSP et limites de source vérifiées, barème signé, coordonnées et notices validées, tests responsive/preview et captures privées contrôlés. Ni fusion, ni ouverture ni déploiement automatique. Toute décision commerciale, juridique, DNS, secret ou lancement reste au propriétaire.
