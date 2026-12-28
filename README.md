# RevKit

Fiches, essais et tutos vidéo par marque, modèle, année et motorisation. Site pensé d'abord pour le mobile et installable comme une appli.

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

- **Couleurs et typographies :** `src/styles/theme.css`. C’est la direction « Plaque » ; les deux autres (`charte/`) ont les mêmes noms. Pour changer : remplacer le fichier, installer les polices citées en tête, puis `npm run icones`.
- **Véhicules et vidéos :** un fichier JSON par modèle dans `src/content/modeles/`. Le build échoue si une donnée est mal formée.
- **Scène 3D :** `src/scripts/disque-3d.ts`, chargée seulement quand elle est visible.

## Données

Aucune donnée n'est inventée : les sources sont dans chaque fichier. Les moteurs sans `debut` ni `fin` n'ont pas de dates confirmées. Les vidéos ont été choisies d'après leur titre, sans être visionnées ; `generationAConfirmer` signale celles dont le titre ne précise pas la génération.

## Plus tard

Base Neon quand le catalogue grandira, plaque et VIN, pièces, comptes et Premium (Stripe), assistant IA, autres langues.
