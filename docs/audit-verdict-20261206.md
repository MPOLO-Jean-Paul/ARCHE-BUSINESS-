# Arche Business — complément d’audit du 6 décembre 2026

## Verdict

La vitrine peut rester en mode aperçu. L’ouverture de la collecte et une publication des correctifs demandent un accord distinct. La version de travail précédente est verte ([CI 47559866382](https://github.com/MPOLO-Jean-Paul/ARCHE-BUSINESS-/actions/runs/47559866382) : 28 tests unitaires, 63 scénarios Chromium, restauration chiffrée, recette de l’aperçu et garde-fou). Cette preuve s’applique au commit 2df11a338623, pas aux ajouts ci-dessous, ni au site en ligne.

Le même correctif est porté sur la branche de la [PR #4](https://github.com/MPOLO-Jean-Paul/ARCHE-BUSINESS-/pull/4), sans remplacer ses parcours devis, commandes, partenariats, courrier, actualités ou avis. Ses tests nécessitent une confirmation séparée. Les canaux de courrier réels et l’ouverture restent soumis à validation.

## Correctifs dans ce lot

| Parcours | Défaut | Correction |
|---|---|---|
| Tarifs → devis | Les champs et le serveur n’utilisaient pas les mêmes limites : des dimensions ou poids trop petits ou des valeurs excessives pouvaient rester estimables ou être perdus au passage au devis. | Une validation métier commune aligne calculateur, brouillon, formulaire et API. Conservation des règles de minimum cargo et de quantité entière. Aucun changement tarifaire. |
| Confirmation de devis | Le formulaire ne vérifiait pas la forme de la référence avant de considérer la réponse comme une confirmation. | L’écran de succès exige une référence au format attendu ; en cas de réponse incomplète, l’utilisateur peut réessayer. |
| Annuaire admin et adhésions | Recherche et totaux portaient sur des listes tronquées silencieusement au-delà de 200 fiches et 100 demandes. | Recherche et statut appliqués en base, pagination indépendante par section, compteurs globaux et sections accessibles. Le filtre porte sur les noms, secteurs ou fonctions ; ne pas y saisir d’information sensible. |
| Contact et devis WhatsApp | Les trois liens avaient le même nom pour un lecteur d’écran. | Chaque lien annonce le numéro visé ; pas de message externe envoyé. |

## Contrôles de lancement

- **Barème à signer** : le flyer A4 vérifié fixe le téléphone à 35 USD/pièce sans seuil. Le site affichait 50 USD/pièce et Express à 26 USD/kg, contre 50 USD/kg au flyer. Ne pas réintroduire l’ancien seuil de 100 USD. Confirmer la règle Express, l’unité de l’électronique (sinon conserver « Sur devis ») et la date d’effet avant tout changement de barème. Vérifier également minimums et suppléments.
- **Imprimés** : le flyer et la carte portent la variante www, laquelle ne résolvait pas lors du dernier contrôle fiable. Vérifier cette variante et le QR avant tirage ; si les supports circulent déjà, préparer une redirection HTTPS gratuite avec autorisation, sans la prendre pour acquise.
- **Sécurité et données** : les parcours fictifs de session, droits, export, MFA, restauration et indisponibilité sont couverts par la CI précédente. CSP à nonce en observation, pas de preuve qu’elle est imposée en ligne. Confirmer la récupération sur les comptes autorisés, l’activation MFA agents, la provenance de la limite réseau, les notices, la conservation et une sauvegarde chiffrée opérationnelle. Aucune donnée client réelle ni connexion de production utilisée pour cet audit.
- **Fonctionnel et accessibilité** : passer par accueil, catalogue et dix fiches, tarifs, devis, partenariat, contact, carte et annuaire public ; réserver le parcours connexion, tableau, demandes, prestations, agents, annuaire, journal et compte aux comptes de recette. Vérifier avec les produits réels et sur un téléphone le contraste, le zoom, les états de focus et l’itinéraire. La carte et la remise dans WhatsApp dépendent de services tiers et ne sont pas assimilées à une demande enregistrée.
- **Exploitation** : valider l’ouverture à collecte séparément de l’indexation, les délais de service et le plan de reprise. Pas de fusion, déploiement, changement DNS, paiement ni bascule de collecte dans ce lot.

Voir aussi [la recette d’ouverture](recette-ouverture.md) et [la procédure de communication](communication.md). Une CI verte ne prouve pas l’absence de vulnérabilité et ne valide pas les décisions métier, juridiques ou de production.
