# CMD EXTINCTION DAYZ

Portail autonome. Variables optionnelles: DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET, SESSION_SECRET (32 caractères ou plus), PUBLIC_ORIGIN (URL HTTPS), DATA_DIR (volume persistant), DAYZ_SERVER_FEED_URL (endpoint JSON {servers:[{name,map,platform,status,players,slots}]}) et DAYZ_SERVER_FEED_TOKEN, DAYZ_SHOP_JSON (liste d'articles name, category, price), DISCORD_INVITE. Callback Discord: /auth/discord/callback. Le portail ne valide ni ne distribue de récompenses en jeu sans connecteur.


## Pass de combat / Season Pass
Chaque plateforme (`playstation`, `xbox`, `steam`) dispose de deux parcours indépendants (`battle`, `season`). La configuration `DAYZ_PASSES_JSON` permet de publier les saisons avec `id`, `season`, `published`, `startsAt`, `endsAt`, `levels` (1–100), `xpPerLevel` et `rewards` (objet indexé par niveau, chaque récompense avec `title`, `description` et `kind`). Sans configuration, l'interface montre un aperçu non publié de 100 niveaux pour le Battle Pass et 50 pour le Season Pass. Pour la progression vérifiée, configurer `DAYZ_PASS_PROGRESS_URL` et `DAYZ_PASS_PROGRESS_TOKEN` : le portail transmet `platform` et `discordId` à cet endpoint authentifié, qui renvoie `{battle:{passId,xp},season:{passId,xp}}`. La livraison des récompenses en jeu demeure à raccorder.
