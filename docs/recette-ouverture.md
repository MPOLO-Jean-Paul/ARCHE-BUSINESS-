# Recette et décisions d’ouverture

## Écart depuis la version auditée

`arche-business` sur GitHub pointe sur `103d6c8ca41f`, base auditée `0.10.21`. Avant ce chantier, le HEAD local `7fce9ed` contenait deux commits supplémentaires (`729f3ee` et `7fce9ed`). Le delta local portait sur 67 fichiers avec l’adaptation JP Services, la palette du logo, le catalogue éditable et la médiathèque PostgreSQL. La branche de travail reprend ces deux commits. La base de comparaison de la PR reste `arche-business`.

Le dépassement des 120 secondes précédemment observé se produisait dans le scénario monolithique après navigation vers l’annuaire. Le sélecteur exact de « Ajouter un partenaire » attendait un texte auquel un signe `+` visible avait été ajouté dans le même élément. Cette attente à durée non bornée consommait le délai du test et empêchait la vérification des opérations suivantes. Le HEAD local corrigeait déjà le texte. La recette actuelle sépare devis, rôles, export, annuaire, navigation et sessions, isole les comptes, et utilise des assertions ciblées sur les états visibles. Les scénarios MFA emploient des codes de périodes consécutives déjà dans la fenêtre autorisée, avec des comptes dédiés. Les traces restent disponibles en cas d’échec. La restauration n’a aucune dépendance au job navigateur.

## Barème à valider par Jean Paul

Aucune donnée du barème existant n’est remplacée dans cette branche. Le catalogue courant reste la source lue par l’accueil, les comparaisons, les fiches, l’estimation et la préparation du devis. L’administration conserve son rôle de gestion après approbation.

| Prestation | Référence courante affichée | Décision requise |
| --- | --- | --- |
| Express | 26 USD/kg, 5 à 7 jours | Confirmer le prix, le délai, l’unité de l’ancienne référence 50 USD, le minimum, les suppléments et la date d’effet |
| Téléphone | 50 USD/pièce | Confirmer le prix par pièce, la règle ancienne de 35 USD sous 100 USD, la méthode de valorisation, le délai, les suppléments et la date d’effet |
| Électronique | Sur devis, 10 à 15 jours indicatifs | Confirmer l’unité et les conditions associées à la référence de 22 USD avant affichage d’un prix facturable |
| Autres prestations | Valeurs courantes du catalogue | Confirmer les unités, délais, minimums, exclusions, frais éventuels et date d’effet |

## Ouverture commerciale et juridique

| Sujet | État de cette branche | Décision attendue |
| --- | --- | --- |
| Corridor Chine–RDC | Mention publique différée | Confirmer les villes, sens de transport, zones desservies, éventuels points de collecte et le texte autorisé |
| Visuels | Pictogrammes de fret par défaut. La médiathèque permet d’assigner des photos approuvées. | Remettre et autoriser les photos réelles et leurs crédits |
| Contacts | Trois numéros, adresse, coordonnées cartographiques et horaires courants vérifiables dans le code et dans la recette | Confirmer qui répond aux trois numéros, le contact de secours, le libellé de l’adresse et la période de service |
| QR | Cible à définir après validation de l’origine HTTPS et du contact | Autoriser le lien canonique exact et fournir le support à vérifier sur appareils |
| Canonique `arche.jp-services.org` | Résolution A observée en lecture seule. Première requête HEAD sans réponse sous 15 s, puis seconde requête HTTPS réussie (HTTP 200 en 1,52 s). | Valider l’affectation canonique du domaine, le contenu cible et le comportement du service au réveil avant de générer le QR ou d’autoriser l’indexation |
| Variante `www.arche.jp-services.org` | Aucune résolution A observée lors de la vérification locale | Un renvoi permanent vers le canonique peut être proposé si la résolution, HTTPS et le coût nul sont confirmés |
| Ouverture | Collecte et indexation commandées séparément. Toutes deux à `0` pendant la recette. | Autorisation distincte pour chaque réglage |
| Données personnelles | Notices et procédure opérationnelle préparées | Confirmer l’identité légale, le contact dédié, les responsables, les délais et les durées |

## Protections et limites

La session authentifiée sert de source vérifiable pour les limites instantanées et l’identifiant de l’acteur limite le cumul après reconnexion. Les opérations non authentifiées conservent leur plafond global et leurs clés métier pseudonymisées. Ni `X-Forwarded-For` ni les en-têtes d’un proxy public ne servent de preuve de source. Une limite par adresse IP nécessite une source transmise par une infrastructure de confiance, des tests d’intégration et une validation de conservation.

Le proxy Next.js transmet une CSP avec nonce par document au moteur de rendu, qui marque aussi les scripts d’hydratation. Les scripts de thème et les données structurées utilisent ce nonce. La règle `style-src` accepte encore les styles inline des composants et des images. Les pages HTML portent `private, no-store` pour éviter la mise en cache du nonce. Les politiques API restent distinctes et les cadres de carte sont interdits dans l’administration. La recette vérifie le thème, la navigation et la présence de nonces différents sur deux réponses.
