# RevKit

## 👉 [Ouvrir le site RevKit](https://revkit-liard.vercel.app)

Gratuit et sans compte, sur téléphone et ordinateur : https://revkit-liard.vercel.app

On décrit sa voiture dans une phrase et RevKit montre sa fiche. Quatre modèles ont déjà des vidéos et une voiture en 3D à toucher ; les autres ont leur photo réelle, leurs moteurs et une recherche de vidéos YouTube. Site pensé d'abord pour le mobile et installable comme une appli.

## Lancer le projet

Il faut Node.js 22.23.4 ou plus récent. Ces commandes marchent aussi dans PowerShell :

```
npm install
npm run dev
```

Puis ouvrir http://localhost:4321.

| Commande | Rôle |
| --- | --- |
| `npm run build` puis `npm run preview` | Construire et tester la version finale (hors ligne et installation comprises) |
| `npm run check` | Vérifier les types |
| `npm test` | Tests de la recherche |
| `npx playwright install chromium` puis `npm run test:e2e` | Tests des parcours, après un build |
| `npm run memoire:bilan` | Voir ce que les gens demandent et ce que l'assistant a retenu |
| `npm run videos:verifier` | Vérifier que les vidéos YouTube existent encore |
| `npm run icones` | Refaire les icônes après un changement de couleurs |

## Où changer quoi

- **Couleurs et typographies :** `src/styles/theme.css` (direction « Radio »). Après un changement : `npm run icones`.
- **Voitures avec vidéos :** un fichier JSON par modèle dans `src/content/modeles/`, fait à la main. Le build échoue si une donnée est mal formée.
- **Toutes les autres voitures :** un fichier par marque dans `src/catalogue/`, généré par `scripts/catalogue/`. Ne pas le modifier à la main.
- **Voiture 3D :** `src/scripts/voiture-3d.ts`. Forme générique dessinée par le code, la même pour tous les modèles.
- **Vraies voitures en 3D :** `src/modeles3d.json`, trouvé par `scripts/catalogue/modeles3d.mjs` (clé `SKETCHFAB_TOKEN` dans `.env`). Le bouton de la fiche ouvre le lecteur de Sketchfab ; aucun fichier 3D n'est copié. Modèles écartés à l'œil : `scripts/catalogue/modeles3d_refuses.json`.
- **Taille, poids, pneus, phares, détail des moteurs :** `src/caracteristiques.json`, généré par `node scripts/catalogue/caracteristiques.mjs` (Wikipédia, data.gouv.fr, ADEME). Relevés à la main, avec leur source : `src/lib/releves.ts`.
- **Tutos par tâche :** `src/lib/tutos.ts`. **Types de pièces et photos :** `src/lib/pieces.ts` et `src/lib/pieces-photos.json`. Les images doivent venir de `upload.wikimedia.org`, seule adresse autorisée.
- **Sportives et supercars :** `node scripts/catalogue/sportives.mjs`, après `ecrire.py`. Il ajoute au catalogue les sportives de Wikipédia, les versions sans article (`sportives_versions.txt`) et des voitures récentes oubliées (`oubliees.txt`), puis écrit `src/sportives.json`. Voitures à exclure : `sportives_ecartees.txt` ; catégorie à corriger : `sportives_genres.txt` ; photo à imposer : `photos_choisies.json`. La fiche d’une version ne reprend ni la puissance ni la vitesse du modèle entier.
- **Filtres de l’accueil :** `src/lib/categories.ts` ; toutes les voitures : `/categories/sportives` et `/categories/supercars`. **Barre de recherche :** `src/lib/chercher.ts`.
- **Crash-tests :** `node scripts/catalogue/crashtests.mjs` relève les vidéos officielles d’Euro NCAP dans `src/crashtests.json` ; `src/lib/crashtests.ts` les relie à la bonne génération.
- **Essais et tutos par voiture :** `node --env-file=.env scripts/catalogue/videos.mjs` lit les titres des chaînes de `chaines.txt` et écrit `src/videos.json`. Les règles (marque, modèle, génération, sujet) sont dans `src/lib/videos.ts` : dans le doute, la vidéo n’est pas reliée. Avec `--chercher`, il utilise aussi 90 recherches YouTube par jour pour les voitures sans vidéo. À relancer chaque mois, car YouTube demande de rafraîchir les titres. Mauvaise vidéo : `videos_refusees.txt`.
- **Futures sorties :** la page `/a-venir` se met à jour seule, toutes les 6 heures, avec Wikipédia (`src/pages/api/a-venir.ts`). Copie de secours : `node scripts/catalogue/avenir.mjs`.
- **Acheter la voiture :** `src/lib/achat.ts` (site de la marque, Spoticar, annonces). Ce sont des liens de recherche : le stock n’est pas vérifié.
- **Haut des fiches :** `src/components/Entete.astro`. La voiture est découpée par `scripts/catalogue/detourer.py` (installation en tête du fichier), devant la marque et le nom en lettres de métal ; le néon prend la couleur de la voiture (`teintes.py`). Sans découpe, la photo reste entière et sa teinte vient de `src/lib/teinte.ts`.
- **Photos par vue :** `node scripts/catalogue/vues.mjs` cherche avant, arrière, côté, intérieur, coffre et portes ouvertes sur Wikimedia Commons. Les scripts reprennent où ils se sont arrêtés ; compter plusieurs heures. Ne jamais en lancer deux à la fois : [Wikimedia limite les robots](https://w.wiki/4wJS).
- **Coffre en 7 et 5 places :** `src/lib/coffres.ts`. **Autonomie et réservoirs :** `src/lib/autonomie.ts` (essence, diesel, GPL et hybride : calcul, plein ÷ consommation).
- **Essais en vidéo :** `src/lib/essais.ts`. **Accessoires, boutiques Tesla et prix d’attelage :** `src/lib/accessoires.ts`, relevés le 29/12/2026.
- **Entrée du site :** `src/components/Intro.astro`, montrée une fois par visite. Pour la revoir : nouvel onglet. **Logo :** `src/components/Logo.astro`.
- **Mur de l’accueil :** `src/lib/vitrine.ts`, voitures les plus vendues d’abord, avec l’énergie de chacune et les sources. Photos et années viennent du catalogue.
- **Tâches et pièces** (« changer les freins », vendeurs) : `src/lib/atelier.ts`, partagé par les fiches et l’assistant. Ce sont des liens de recherche : aucune référence ni compatibilité n’est affirmée. `?tache=freins` ouvre une fiche sur cette tâche.
- **Zones à toucher** (moteur, freins, pneus, batterie, clim) : `src/lib/zones.ts`. Chaque vidéo indique la sienne avec `zone` dans le fichier de son modèle.

## Données

Aucune donnée n'est inventée : les sources sont dans chaque fichier. Les moteurs sans `debut` ni `fin` n'ont pas de dates confirmées. Les vidéos ont été choisies d'après leur titre, sans être visionnées ; `generationAConfirmer` signale celles dont le titre ne précise pas la génération.

### Catalogue complet

- **Années, générations et noms :** Wikipédia en français et Wikidata.
- **Moteurs :** fichiers officiels des véhicules vendus en France de 2001 à 2015 (data.gouv.fr) et ADEME Car Labelling, sous Licence Ouverte. Le fichier ADEME est présenté comme à jour, mais son contenu ressemble à l'offre de 2022.
- **Limites :** peu de moteurs entre 2016 et aujourd'hui, et aucun avant 2001. Un moteur peut être rangé dans la génération voisine. `france: false` signale un modèle absent des fichiers français.
- **Photos :** Wikimedia Commons, affichées depuis leur serveur. L'auteur et la licence sont obligatoires sous chaque photo. Pour en remplacer une : `scripts/catalogue/photos_choisies.json`, puis la même photo dans `src/catalogue/`.

Pour le refaire (Python 3, LibreOffice, environ une heure à cause des limites de Wikipédia), lancer dans l'ordre depuis `scripts/catalogue/` : `telecharger.py`, `officiels.py`, `wikipedia.py`, `photos.py`, `ecrire.py`, puis depuis la racine : `sportives.mjs`, `caracteristiques.mjs`, `modeles3d.mjs`, `detourer.py`, `vues.mjs`.

## Assistant IA

Page `/assistant`. Il tourne dans RevKit, sans modèle de langage ni service d'IA : il reconnaît la voiture et le sujet, puis répond avec les fiches et les vidéos du site. Il ne converse pas librement.

- **Ce qu'il apprend seul :** quand il ne comprend pas un mot, il propose des sujets. Le même choix par trois personnes différentes et il a retenu le mot. Une personne ne compte qu'une fois par mot et par vidéo. Les avis Oui/Non classent les vidéos ; à -3, une vidéo n'est plus proposée. Il n'apprend jamais un texte écrit par un visiteur.
- **Ce qu'il cherche sur internet :** avec `YOUTUBE_API_KEY`, il cherche les vidéos qui lui manquent, pour toutes les voitures (une fois par semaine et par sujet), garde celles dont le titre nomme la bonne voiture et le bon sujet, et les oublie après 30 jours, comme l'exige YouTube. Pour une pièce, il donne des liens de recherche chez des vendeurs : aucune référence n'est enregistrée.
- **Suivi :** `/suivi`, ouvert par `CLE_SUIVI`, montre les questions, les sujets qui manquent et les mots appris, avec un bouton pour les oublier.
- **Où il range tout :** `DOSSIER_DONNEES`, à sauvegarder. Sur un hébergeur sans disque durable (Vercel), donner `DATABASE_URL`.
- **Vie privée :** questions gardées 90 jours, sans plaque, VIN, courriel ni téléphone. Expliqué sur `/confidentialite`, à mettre à jour si l'assistant enregistre autre chose.
- **Améliorer sa compréhension :** ajouter des mots dans `src/lib/assistant/themes.ts` et la phrase mal comprise dans `tests/unit/assistant.test.ts`.
- **Derrière un proxy :** il doit transmettre la vraie adresse des visiteurs (`security.allowedDomains` d'Astro), sinon tous comptent pour une seule personne. Le proxy ou l'hébergeur ajoute aussi les en-têtes de sécurité.
- **Lancer la version construite :** `node --env-file=.env dist/server/entry.mjs`.

## Vidéos des fiches

Sur `/voitures/…`, toucher un sujet appelle `/api/videos` : d'abord les vidéos déjà trouvées, sinon une recherche avec l'API officielle YouTube Data v3 (`src/lib/assistant/internet.ts`). Sujets : `src/lib/sujets.ts`.

- **Tri :** seuls les titres qui nomment la bonne voiture et le bon sujet sont gardés. Une autre génération ou un autre châssis est écarté ; un titre sans génération est accepté, avec la mention « génération à vérifier ».
- **Limite :** YouTube donne 100 recherches par jour. RevKit s'arrête à 90, et à 15 par heure et par adresse. Une recherche sert ensuite à tout le monde pendant 30 jours, durée maximale permise par YouTube.
- **Sans clé, sans base ou limite atteinte :** un bouton ouvre la recherche sur YouTube.
- **Clé :** Google Cloud, « YouTube Data API v3 », clé d'API limitée à cette API. À mettre dans `YOUTUBE_API_KEY`, jamais dans le code.

## Plus tard

Base Neon quand le catalogue grandira, comptes et Premium (Stripe), catalogue de pièces, autres langues.

## Mise en ligne (Vercel et Neon)

Réglages dans `vercel.json` : serveurs à Francfort, en-têtes de sécurité, ménage quotidien. La politique de sécurité du contenu est dans `astro.config.ts`.

Variables à créer chez Vercel, jamais dans le code :

| Nom | Rôle |
|---|---|
| `EDITEUR_CONTACT` | Adresse affichée dans les mentions légales. Obligatoire : sans elle, la construction échoue. |
| `EDITEUR_NOM` | Facultatif tant que le site est tenu par un particulier sans but commercial. |
| `DATABASE_URL` | Base Postgres de l'assistant (Neon, région Francfort). |
| `CLE_SUIVI` | Mot de passe de `/suivi`, 12 caractères au moins. Sert aussi à compter une voix par personne. |
| `CRON_SECRET` | Mot de passe du ménage quotidien, 16 caractères au moins. |
| `YOUTUBE_API_KEY` | Recherche de vidéos sur les fiches, dans l'assistant et par `videos.mjs`. |

Publicité, affiliation ou abonnement : passer à l'offre payante de Vercel et publier l'identité complète de l'éditeur.
