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
| testeur (Proba) | Parcours sur mobile et ordinateur | Tests | En cours |
| securite (Atezain) | Assistant, données, page de suivi, dépendances | Compte rendu | En cours |
| relecteur (Begirale) | Relecture avant livraison | Compte rendu | En cours |

## Prochaine étape
Accord de chris pour envoyer sur GitHub et fusionner dans `main`.

## Non vérifié / à décider
- Recherche YouTube de l'assistant : jamais essayée avec une vraie clé.
- Politique de confidentialité à publier avant la mise en ligne.
- Hébergement : l'assistant a besoin d'un disque durable ou d'une base Postgres.
