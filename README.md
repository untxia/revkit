# RevKit

On décrit sa voiture dans une phrase et RevKit montre sa fiche. Quatre modèles ont déjà des vidéos et une voiture en 3D à toucher ; les autres ont leur photo réelle, leurs moteurs et des recherches YouTube toutes prêtes. Site pensé d'abord pour le mobile et installable comme une appli.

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
| `npm run videos:verifier` | Vérifier que les vidéos YouTube existent encore |
| `npm run icones` | Refaire les icônes après un changement de couleurs |

## Où changer quoi

- **Couleurs et typographies :** `src/styles/theme.css` (direction « Radio »). Après un changement : `npm run icones`.
- **Voitures avec vidéos :** un fichier JSON par modèle dans `src/content/modeles/`, fait à la main. Le build échoue si une donnée est mal formée.
- **Toutes les autres voitures :** un fichier par marque dans `src/catalogue/`, généré par `scripts/catalogue/`. Ne pas le modifier à la main.
- **Voiture 3D :** `src/scripts/voiture-3d.ts`. Forme générique dessinée par le code, la même pour tous les modèles.
- **Zones à toucher** (moteur, freins, pneus, batterie, clim) : `src/lib/zones.ts`. Chaque vidéo indique la sienne avec `zone` dans le fichier de son modèle.

## Données

Aucune donnée n'est inventée : les sources sont dans chaque fichier. Les moteurs sans `debut` ni `fin` n'ont pas de dates confirmées. Les vidéos ont été choisies d'après leur titre, sans être visionnées ; `generationAConfirmer` signale celles dont le titre ne précise pas la génération.

### Catalogue complet

- **Années, générations et noms :** Wikipédia en français et Wikidata.
- **Moteurs :** fichiers officiels des véhicules vendus en France de 2001 à 2015 (data.gouv.fr) et ADEME Car Labelling, sous Licence Ouverte. Le fichier ADEME est présenté comme à jour, mais son contenu ressemble à l'offre de 2022.
- **Limites :** peu de moteurs entre 2016 et aujourd'hui, et aucun avant 2001. Un moteur peut être rangé dans la génération voisine. `france: false` signale un modèle absent des fichiers français.
- **Photos :** Wikimedia Commons, affichées depuis leur serveur. L'auteur et la licence sont obligatoires sous chaque photo.

Pour le refaire (Python 3, LibreOffice, environ une heure à cause des limites de Wikipédia), lancer dans l'ordre depuis `scripts/catalogue/` : `telecharger.py`, `officiels.py`, `wikipedia.py`, `photos.py`, `ecrire.py`.

## Plus tard

Base Neon quand le catalogue grandira, plaque et VIN, pièces, comptes et Premium (Stripe), assistant IA, autres langues.
