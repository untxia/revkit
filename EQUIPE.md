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
Mise en ligne préparée le 29/12/2026 (branche `mise-en-ligne`). Rien n'est publié : accord attendu, avec l'adresse de contact.

## Contrôle avant mise en ligne
- 🔴 Adresse de contact à donner (`EDITEUR_CONTACT`).
- 🔴 Projet Vercel, base Neon et mots de passe à créer.
- 🟠 Jamais essayé chez Vercel : en-têtes, ménage quotidien, adresse réelle des visiteurs.
- 🟠 Recherche YouTube : jamais essayée avec une vraie clé (facultative).
- 🟠 Alertes npm : 11, dans des outils de construction ; pas de correctif compatible pour la plupart.
- 🟢 Pages légales, politique de sécurité du contenu, Postgres 16 et construction pour Vercel essayés en local, aucun secret trouvé dans le code ni l'historique.

Prêt à déployer : non, tant que les deux points rouges ne sont pas réglés.
