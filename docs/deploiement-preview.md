# Aperçu Arche Business sur Render
Dépôt : https://github.com/MPOLO-Jean-Paul/ARCHE-BUSINESS-
Branche : arche-business. Web Service, Node.js, Free, Frankfurt. Root Directory : vide.
Build : corepack enable && pnpm install --no-frozen-lockfile --prod=false && pnpm build
Start : pnpm exec next start --hostname 0.0.0.0 --port "$PORT"
Variables : NODE_VERSION=22, PUBLIC_LAUNCH=0, NEXT_TELEMETRY_DISABLED=1.
Health : /api/health. Auto-deploy : commit.
Aucun DATABASE_URL ni identifiant réel. Le catalogue initial s'affiche, le devis dirige vers les contacts, l'administration est désactivée.
Après statut Live, vérifier l'URL réelle avec node scripts/check-preview.mjs URL. Les quotas gratuits sont partagés au niveau du workspace. Surveiller les quotas et définir un plafond de dépenses si disponible.
Cloudflare Workers nécessite une adaptation Next.js, une vérification du support Node.js, PostgreSQL et du temps CPU (bcrypt). Ne pas activer une offre payante ou remplacer la base sans validation.
Avant production : valider le domaine, les informations juridiques, la politique de confidentialité, la sauvegarde et la sécurité. Le QR définitif pointera vers /contact sur le domaine stable.
