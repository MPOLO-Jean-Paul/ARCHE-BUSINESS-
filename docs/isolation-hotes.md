# Séparer la vitrine et l'administration (recette et bascule contrôlée)

## Cible

- Vitrine : `https://arche.jp-services.org`.
- Espace privé proposé : `https://admin-arche.example.test (exemple, nom réel à confirmer hors Git)` (adresse à confirmer dans le DNS avant modification). Racine de ce domaine : écran de connexion, puis rubriques natives de l'espace. Les chemins internes `/admin/*` et `/api/admin/*` ne sont plus servis sur la vitrine.
- API : les API métier privées ne sont joignables que sur l'hôte privé, avec le contrôle Access **et** les droits applicatifs actuels. Les formulaires publics et médias ont besoin de leur API de façade `/api/*` sur le même hôte que la vitrine; aucune CORS permissive et aucun partage de cookie entre domaines. Un sous-domaine API machine-à-machine séparé nécessiterait un autre contrat d'authentification et n’est pas activé.
- Le domaine Render est un origin technique, pas un deuxième accès à l'administration. Seul `GET/HEAD /api/health` et les ressources statiques de l'application restent exemptés de la preuve d'origine pour les contrôles Render. Aucune donnée d'administration n'est publiée dans ces ressources.

Les noms ne constituent **pas** une barrière de sécurité : les contrôles serveur vérifient l'hôte, une preuve injectée par l'edge, le JWT Access signé et son audience, le rôle, la session et le MFA existants. Les réponses de refus sont 404 sans redirection vers l'hôte privé. Le cookie de session strict `__Host-arche_session` n'a aucun attribut Domain; la session est liée au sujet Access. Ancienne session non transférée; reconnexion prévue au basculement. Les alertes internes utilisent le nouvel hôte configuré.

## Avant la bascule (sans nouvelle souscription)

1. Vérifier le commit actuellement déployé et conserver son ID de déploiement Render pour retour (le service `arche-business-preview` a autoDeploy désactivé). Ne pas toucher aux paramètres PUBLIC_LAUNCH/PUBLIC_INDEXING/SMTP. Vérifier en lecture seule les hôtes/DNS et le compte Cloudflare existant; pas de Wildcard Access sur jp-services.org, ni de règle touchant Motion Event ou SCOLIA.
2. Ajouter le domaine privé à ce seul service dans Render, et le CNAME proxifié Cloudflare indiqué par Render, avec TLS Full (strict). Le nouveau domaine ne doit pas être annoncé aux visiteurs. Attendre certificat valide.
3. Créer une application Cloudflare Access self-hosted **exactement** limitée à l'hôte privé réel confirmé (tous les chemins), sans Bypass ni Everyone, avec emails/groupes de l'équipe explicitement autorisés et MFA approprié. Tester que le propriétaire peut l'ouvrir, que la vitrine publique ne voit pas le portail Access. Noter l'issuer du véritable tenant et l'AUD de cette application exclusivement. Ne pas reproduire ces valeurs dans les commits publics.
4. Générer un secret distinct de 32 octets aléatoires en hexadécimal. Entrer la valeur approuvée dans les variables sécurisées du service Render (`ARCHE_EDGE_SECRET`) et dans une règle Cloudflare de modification des en-têtes entrants **Set static** de `x-arche-edge-proof` qui écrase toute valeur fournie par le navigateur, uniquement pour les deux hôtes Arche. Ne jamais utiliser une règle qui conserve la valeur du client, ni renvoyer cet en-tête dans les réponses. Ne jamais réutiliser une clé d'une autre application. Ne pas se fier à X-Forwarded-For. La preuve d'origine est vérifiée en temps constant, et CF-Connecting-IP n'est accepté comme identité qu'après cette vérification.
5. Préparer les variables `SITE_URL`, `ADMIN_ORIGIN`, `ADMIN_ACCESS_ISSUER`, `ADMIN_ACCESS_AUDIENCE`, `ARCHE_EDGE_SECRET`. Garder `ARCHE_HOST_ISOLATION=0` jusqu'à confirmation du certificat, du portail Access et de l’injection de l’en-tête des deux côtés. Toutes les valeurs réelles restent dans les gestionnaires de secrets; ne pas utiliser la console JS ou les journaux pour les afficher. Tester d'abord sur une recette de données synthétiques isolée, jamais sur des données privées. Une fois le propriétaire présent et les contrôles confirmés, activer `ARCHE_HOST_ISOLATION=1` et déployer le commit validé. Configuration invalide en mode strict = refus sécurisé, pas de repli public.
6. Valider en navigation privée : vitrine, services, tarifs, médias et formulaires inchangés (si collecte déjà autorisée) ; public `/admin` et `/api/admin/*` refusés sans redirection ; origin Render direct refusé sur routes métiers, santé fonctionnelle ; hôte privé affiche Access, puis login/MFA d'Arche, comptes agent/admin cantonnés à leurs droits, déconnexion, réauthentification MFA et export autorisé. URL de courrier privée correcte. Aucun envoi ni transaction réel pendant recette.
7. Contrôler les journaux sans afficher de secrets. Si un contrôle échoue, revenir au commit/env précédents; désactiver uniquement la nouvelle règle de preuve et l'app Access spécifique après décision du propriétaire, sans supprimer les règles existantes. Ne pas désactiver définitivement MFA ou la protection globale du compte. Ne pas supprimer la base.

## Limites du trafic

Paliers par identité (IP vérifiée et sujet Access) et plafond global partagés par les instances via une écriture atomique PostgreSQL (table `limits` existante), clés HMAC sans IP brute :

| Famille | Global/min | Identité/min | Identité/s |
| --- | ---: | ---: | ---: |
| Pages dynamiques (mode strict) | 1200 | 160 | 25 |
| Entrées login, initialisation, MFA, mot de passe | 90 | 12 | 4 |
| API privée métier | 600 | 120 | 20 |
| API publique en écriture (par famille formulaire) | 180 | 12 | 4 |
| API publique lecture/média | 1500 | 240 | 35 |

Si l’edge ne transmet pas d’IP valide, aucun identifiant fourni arbitrairement dans un en-tête n’est accepté; plafond global et contrôles existants par compte restent en force. Les limites existantes (login par compte, envoi par téléphone/e-mail, SMS/MFA, rôle) restent inchangées. Réponses 429 non cacheables et Retry-After; indisponibilité de la base = erreur 503 pour les routes protégées, pas de contournement. Les fenêtres sont fixes, pas une promesse anti-DDoS absolue. Pour les quotas Cloudflare du forfait souscrit, vérifier le nombre de règles disponibles avant ajout; ne pas acheter une option. En complément, configurer une limitation native IP sur les hôtes Arche pour les routes dynamiques afin de réduire les requêtes à l'origin (particulièrement connexion/formulaires), pas pour les fichiers statiques. En cas de forte fréquentation, ajuster après mesures légitimes sans affaiblir les limites MFA. Prévoir nettoyage contrôlé des clés expirées de `limits` (> 2 jours) et surveillance de la base; ne pas publier les IP ou tokens.

Sources officielles : [Access validation JWT](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/), [règles de modification des en-têtes](https://developers.cloudflare.com/rules/transform/request-header-modification/), [Render domaines](https://render.com/docs/custom-domains).

Aucune configuration réelle n'a été effectuée dans cette PR.
