# Aperçu Arche Business sur Render

Le Blueprint `render.yaml` décrit un service Node.js gratuit à Francfort sur la branche `arche-business`. Le responsable vérifie les résultats de la PR et obtient l’accord de livraison avant toute mise à disposition. La configuration versionnée désactive le déploiement automatique avec `autoDeployTrigger: "off"`.

```sh
corepack enable && pnpm install --frozen-lockfile --prod=false && pnpm build
pnpm exec next start --hostname 0.0.0.0 --port "$PORT"
```

Le build utilise Node.js 22 et le pnpm déclaré dans `package.json`. Les réglages d’aperçu sont `PUBLIC_LAUNCH=0`, `PUBLIC_INDEXING=0` et `NEXT_TELEMETRY_DISABLED=1`. Sans `DATABASE_URL`, la vitrine affiche le catalogue de référence, prépare les messages WhatsApp et garde l’administration indisponible. Toute recette avec PostgreSQL s’effectue sur une base isolée et fictive.

La route de santé est `/api/health`. Sur un aperçu autorisé, `node scripts/check-preview.mjs URL` effectue les vérifications de navigation et mesure la réponse de quelques pages. Pour une recette locale, indiquer une origine de boucle locale suivie de `--local`. Vérifier la capacité gratuite disponible avant de proposer une mise à disposition.

Jean Paul valide l’origine `https://arche.jp-services.org`, les coordonnées, les mentions légales, le QR ainsi que les conditions d’exploitation avant d’autoriser l’ouverture. Les validations de collecte et d’indexation restent distinctes. [Conditions d’ouverture](recette-ouverture.md) · [Retour arrière](exploitation.md)
