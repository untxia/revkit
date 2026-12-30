# RevKit

Site Astro 7 + Tailwind 4, React seulement pour la phrase de recherche et l'assistant, Three.js pour la voiture des fiches. Interface et noms de code en français.

- Commandes : `npm run dev`, `npm run build`, `npm run check`, `npm test`, `npm run test:e2e` (après un build).
- Couleurs et polices uniquement dans `src/styles/theme.css`, jamais en dur ailleurs.
- Voitures avec vidéos : `src/content/modeles/*.json`, à la main. Toutes les autres : `src/catalogue/*.json`, généré par `scripts/catalogue/`, ne pas modifier à la main. Schémas dans `src/content.config.ts`. Taille, poids, pneus et détail des moteurs : `src/caracteristiques.json`, généré par `scripts/catalogue/caracteristiques.mjs` ; relevés à la main dans `src/lib/releves.ts`, `coffres.ts` (7 et 5 places) et `autonomie.ts` (réservoirs).
- Silhouettes `src/masques/<fiche>.svg|webp`, à la taille exacte de la photo : si elle existe, le nom passe derrière la voiture (`Entete.astro`). Changer une photo oblige à refaire sa silhouette.
- Toute photo affiche son auteur et sa licence.
- Ne jamais inventer une donnée de véhicule ou une vidéo : citer une source, ou laisser le champ facultatif vide.
- Rien de YouTube ne se charge avant un clic.
- Une nouvelle page `.astro` doit exporter `prerender = true` ; seul `src/pages/api/` tourne sur le serveur.
- Assistant dans `src/lib/assistant/` : interne, sans LLM ; seul `internet.ts` appelle l'extérieur. Il n'apprend que des mots vers des thèmes existants, et n'enregistre jamais plaque, VIN, courriel ni téléphone.
- Jamais de secret dans le code ; pas de refonte sans demander ; V1 simple d'abord.
