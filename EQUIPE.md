# Équipe du projet : RevKit

## But
Réunir dans une seule version le design « Radio », le catalogue complet et l'assistant interne, puis la contrôler avant de fusionner dans `main`.

## Décisions validées
- Direction visuelle « Radio ».
- Assistant interne, sans service d'IA extérieur ; il peut chercher des vidéos et des pièces sur internet.
- Vraies voitures : toutes les marques et tous les modèles.

## Agents
| Agent | Mission | Livrable | Statut |
|---|---|---|---|
| frontend (Aurpegi) | Réunir les branches, relier l'assistant au catalogue | Branche `buruzagi` | Fait |
| testeur (Proba) | Parcours sur mobile et ordinateur | 92 tests unitaires, 28 parcours | Fait |
| securite (Atezain) | Assistant, données, page de suivi, dépendances | Compte rendu, corrections faites | Fait |
| relecteur (Begirale) | Relecture avant livraison | Compte rendu, corrections faites | Fait |

## Prochaine étape
Fusionné dans `main` le 29/12/2026. Ensuite : préparer la mise en ligne.

## Non vérifié / à décider
- Recherche YouTube de l'assistant : jamais essayée avec une vraie clé.
- Politique de confidentialité à publier avant la mise en ligne.
- Hébergement : l'assistant a besoin d'un disque durable ou d'une base Postgres.
- En-têtes de sécurité (CSP, HSTS…) à régler chez l'hébergeur.
- Alertes npm restantes : elles demandent des versions incompatibles ; à revoir avant la mise en ligne.
- Base Postgres et construction pour Vercel : non essayées.
