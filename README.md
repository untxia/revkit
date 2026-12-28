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
| `npm run memoire:bilan` | Voir ce que les gens demandent et ce que l'assistant a retenu |
| `npm run videos:verifier` | Vérifier que les vidéos YouTube existent encore |
| `npm run icones` | Refaire les icônes après un changement de couleurs |

## Où changer quoi

- **Couleurs et typographies :** `src/styles/theme.css`. C’est la direction « Plaque » ; les deux autres (`charte/`) ont les mêmes noms. Pour changer : remplacer le fichier, installer les polices citées en tête, puis `npm run icones`.
- **Véhicules et vidéos :** un fichier JSON par modèle dans `src/content/modeles/`. Le build échoue si une donnée est mal formée.
- **Scène 3D :** `src/scripts/disque-3d.ts`, chargée seulement quand elle est visible.

## Données

Aucune donnée n'est inventée : les sources sont dans chaque fichier. Les moteurs sans `debut` ni `fin` n'ont pas de dates confirmées. Les vidéos ont été choisies d'après leur titre, sans être visionnées ; `generationAConfirmer` signale celles dont le titre ne précise pas la génération.

## Assistant IA

Page `/assistant`. Un seul agent Claude avec plusieurs outils : catalogue RevKit, plaque et VIN, YouTube, recherche web pour les pièces, et sa mémoire. Copier `.env.example` en `.env` et remplir les clés ; seule `ANTHROPIC_API_KEY` est obligatoire.

- **Mémoire :** avec `DATABASE_URL`, chaque demande est gardée 90 jours sans plaque, VIN, courriel ni téléphone. Les vidéos et pages de pièces citées resservent aux demandes suivantes, et les avis Oui/Non les classent. L'assistant ne retient jamais ce qu'affirme un visiteur. Les vidéos sont revérifiées ou effacées sous 30 jours, comme l'exige YouTube.
- **Plaques :** le fournisseur branché (apiplaqueimmatriculation.com) est écrit d'après sa documentation et n'a pas été testé en vrai. Lui demander sur quelle licence SIV il s'appuie avant de payer.
- **Avant la mise en ligne :** fixer une limite de dépense dans la console Anthropic (la limite de 20 questions par heure est en mémoire, donc faible sur Vercel) et publier une politique de confidentialité qui cite YouTube et Anthropic.
- **Lancer la version construite avec les clés :** `node --env-file=.env dist/server/entry.mjs`. Sur Vercel, l'adaptateur est choisi tout seul.

## Plus tard

Base Neon quand le catalogue grandira, comptes et Premium (Stripe), catalogue de pièces, autres langues.
