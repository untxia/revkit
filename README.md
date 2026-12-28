# RevKit

On décrit sa voiture dans une phrase, on touche une pièce sur la voiture en 3D, et RevKit montre les tutos et essais qui correspondent. Site pensé d'abord pour le mobile et installable comme une appli.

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
- **Véhicules et vidéos :** un fichier JSON par modèle dans `src/content/modeles/`. Le build échoue si une donnée est mal formée.
- **Voiture 3D :** `src/scripts/voiture-3d.ts`. Forme générique dessinée par le code, la même pour tous les modèles.
- **Zones à toucher** (moteur, freins, pneus, batterie, clim) : `src/lib/zones.ts`. Chaque vidéo indique la sienne avec `zone` dans le fichier de son modèle.

## Données

Aucune donnée n'est inventée : les sources sont dans chaque fichier. Les moteurs sans `debut` ni `fin` n'ont pas de dates confirmées. Les vidéos ont été choisies d'après leur titre, sans être visionnées ; `generationAConfirmer` signale celles dont le titre ne précise pas la génération.

## Plus tard

Base Neon quand le catalogue grandira, plaque et VIN, pièces, comptes et Premium (Stripe), assistant IA, autres langues.
