# RevKit

Site Astro 7 + Tailwind 4, React seulement pour la phrase de recherche et l'assistant, Three.js pour la voiture des fiches. Interface et noms de code en français.

- Commandes : `npm run dev`, `npm run build`, `npm run check`, `npm test`, `npm run test:e2e` (après un build).
- Couleurs et polices uniquement dans `src/styles/theme.css`, jamais en dur ailleurs.
- Voitures avec vidéos : `src/content/modeles/*.json`, à la main. Toutes les autres : `src/catalogue/*.json`, généré par `scripts/catalogue/`, ne pas modifier à la main. Schémas dans `src/content.config.ts`. Taille, poids, pneus et détail des moteurs : `src/caracteristiques.json`, généré par `scripts/catalogue/caracteristiques.mjs` ; relevés à la main dans `src/lib/releves.ts`, `coffres.ts` (7 et 5 places) et `autonomie.ts` (réservoirs).
- Entrée du site : `Intro.astro` sur `/`, une fois par visite (`public/intro.js`), voiture dans `public/intro/`. Logo : `Logo.astro` et `public/icone*`. Dans les tests, `/#contenu` saute l’entrée.
- Haut des fiches (`Entete.astro`) : voiture découpée (`public/masques/<fiche>.webp` + `src/masques.json`, générés par `scripts/catalogue/detourer.py`) devant son nom géant ; sans découpe, photo entière. Changer une photo oblige à relancer ce script. Découpe ratée : `masques_refuses.json`. Logos : `src/lib/logos.ts`. Une fiche montre tout à la suite, avec des liens vers chaque partie (`Onglets.astro`) : pas d’onglets qui cachent des parties. Ses boutons sont lumineux et portent la silhouette de la voiture (`.bouton-neon`, `#forme-voiture`), et son nom dépasse du décor : à garder.
- Sportives, versions (GTI, RS) et voitures oubliées : `scripts/catalogue/sportives.mjs`, à lancer après `ecrire.py` ; listes à la main dans `sportives_*.txt` et `oubliees.txt`. Filtres : `src/lib/categories.ts`. Crash-tests : `src/crashtests.json`. Futures sorties : `src/lib/avenir.ts`. Marques chinoises vendues ou annoncées en France, avec sources : `src/lib/chinoises.ts`. Article `en:Titre` dans `oubliees.txt` s’il n’existe qu’en anglais ; photo choisie par nom de fichier : `photos_nouvelles.mjs`. Achat : `src/lib/achat.ts`.
- Un seul script Wikimedia à la fois, avec des pauses (https://w.wiki/4wJS).
- Vraies voitures en 3D : `src/modeles3d.json`, généré par `scripts/catalogue/modeles3d.mjs` (lecteur Sketchfab, au clic) ; mauvais modèle : `modeles3d_refuses.json`.
- Photos par vue : `src/vues.json`, généré par `scripts/catalogue/vues.mjs`, puis `vues.mjs --chercher`.
- Toute photo affiche son auteur et sa licence.
- Ne jamais inventer une donnée de véhicule ou une vidéo : citer une source, ou laisser le champ facultatif vide.
- Essais et tutos par voiture : `src/videos.json`, généré par `scripts/catalogue/videos.mjs` (règles : `src/lib/videos.ts`, noms de code : `src/lib/generations.ts`, chaînes : `chaines.txt`, refus : `videos_refusees.txt`).
- Rien de YouTube ni de Sketchfab ne se charge avant un clic ; les images des vidéos passent par `src/pages/api/miniature.ts`.
- Une nouvelle page `.astro` doit exporter `prerender = true` ; seul `src/pages/api/` tourne sur le serveur.
- Recherche YouTube : 100 par jour, résultats gardés 30 jours au plus (règles de YouTube). Toujours passer par `videosPour`.
- Assistant dans `src/lib/assistant/` : interne, sans LLM ; seul `internet.ts` appelle l'extérieur. Il n'apprend que des mots vers des thèmes existants, et n'enregistre jamais plaque, VIN, courriel ni téléphone.
- Compteur de visiteurs : `Compteur.astro` (bas de page), `src/pages/api/visite.ts`, tables `visiteurs` et `visites` dans `memoire.ts`. Une personne compte une fois par mois ; jamais d’adresse IP enregistrée, et la page de confidentialité doit rester exacte.
- Jamais de secret dans le code ; pas de refonte sans demander ; V1 simple d'abord.
