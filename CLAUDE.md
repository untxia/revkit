# RevKit

Site Astro 7 + Tailwind 4, React seulement pour la phrase de recherche, Three.js pour la voiture des fiches. Interface et noms de code en français.

- Commandes : `npm run dev`, `npm run build`, `npm run check`, `npm test`, `npm run test:e2e` (après un build).
- Couleurs et polices uniquement dans `src/styles/theme.css`, jamais en dur ailleurs.
- Données véhicules dans `src/content/modeles/*.json`, schéma dans `src/content.config.ts`.
- Ne jamais inventer une donnée de véhicule ou une vidéo : citer une source, ou laisser le champ facultatif vide.
- Rien de YouTube ne se charge avant un clic.
- Jamais de secret dans le code ; pas de refonte sans demander ; V1 simple d'abord.
