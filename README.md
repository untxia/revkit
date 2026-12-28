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

Page `/assistant`. Il tourne dans RevKit, sans modèle de langage ni service d'IA : il reconnaît la voiture et le sujet, puis répond avec les fiches et les vidéos du site. Il ne converse pas librement.

- **Ce qu'il apprend seul :** quand il ne comprend pas un mot, il propose des sujets. Trois choix identiques et il a retenu le mot. Les avis Oui/Non classent les vidéos ; à -3, une vidéo n'est plus proposée. Il n'apprend jamais un texte écrit par un visiteur.
- **Ce qu'il cherche sur internet :** avec `YOUTUBE_API_KEY`, il cherche les vidéos qui lui manquent (une fois par semaine et par sujet), garde celles dont le titre nomme la bonne voiture et le bon sujet, et les oublie après 30 jours, comme l'exige YouTube. Pour une pièce, il donne un lien de recherche : aucune référence n'est enregistrée.
- **Suivi :** `/suivi`, ouvert par `CLE_SUIVI`, montre les questions, les sujets qui manquent et les mots appris, avec un bouton pour les oublier.
- **Où il range tout :** `DOSSIER_DONNEES`, à sauvegarder. Sur un hébergeur sans disque durable (Vercel), donner `DATABASE_URL`.
- **Vie privée :** questions gardées 90 jours, sans plaque, VIN, courriel ni téléphone. Publier une politique de confidentialité avant la mise en ligne ; elle doit citer YouTube si la clé est utilisée.
- **Améliorer sa compréhension :** ajouter des mots dans `src/lib/assistant/themes.ts` et la phrase mal comprise dans `tests/unit/assistant.test.ts`.
- **Lancer la version construite :** `node --env-file=.env dist/server/entry.mjs`.

## Plus tard

Base Neon quand le catalogue grandira, comptes et Premium (Stripe), catalogue de pièces, autres langues.
