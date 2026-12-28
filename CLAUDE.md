# RevKit

Site Astro 7 + Tailwind 4, React seulement pour la recherche et l'assistant, Three.js pour une seule scène à l'accueil. Interface et noms de code en français.

- Commandes : `npm run dev`, `npm run build`, `npm run check`, `npm test`, `npm run test:e2e` (après un build).
- Couleurs et polices uniquement dans `src/styles/theme.css`, jamais en dur ailleurs.
- Données véhicules dans `src/content/modeles/*.json`, schéma dans `src/content.config.ts`.
- Ne jamais inventer une donnée de véhicule ou une vidéo : citer une source, ou laisser le champ facultatif vide.
- Rien de YouTube ne se charge avant un clic.
- Une nouvelle page `.astro` doit exporter `prerender = true` ; seul `src/pages/api/` tourne sur le serveur.
- Assistant dans `src/lib/assistant/` : interne, sans LLM ; seul `internet.ts` appelle l'extérieur. Il n'apprend que des mots vers des thèmes existants, et n'enregistre jamais plaque, VIN, courriel ni téléphone.
- Jamais de secret dans le code ; pas de refonte sans demander ; V1 simple d'abord.
