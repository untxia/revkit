# Équipe du projet : RevKit

## But
Réunir dans une seule version le design « Radio », le catalogue complet et l'assistant interne, puis la contrôler avant de fusionner dans `main`.

## Décisions validées
- Direction visuelle « Radio », bleu en couleur principale depuis l’accueil « Showroom ».
- Assistant interne, sans service d'IA extérieur ; il peut chercher des vidéos et des pièces sur internet.
- Vraies voitures : toutes les marques et tous les modèles.

- 29/12/2026 : pas de revenu au début ; un maximum de vrais modèles 3D existants, voitures récentes d’abord ; photo quand il n’y a pas de modèle fidèle.

## Chantiers en cours
1. Vidéos par tâche et pièces : fait sur la branche `taches-et-pieces`, à relire.
2. Vraie 3D : fait le 30/12/2026, 1 291 fiches ouvrent un modèle Sketchfab, contrôlé sur son image d’aperçu.
3. Accessoires (Tesla et toutes marques) et prix d’attelage : faits. Électriques manquantes : à faire.
5. Fiches détaillées (moteurs, taille, pneus, phares), vidéos et pièces sur le site, marques en photos, bouton Accueil : construit le 29/12/2026, à relire. Taille de pneus vérifiée pour 12 voitures, citée par Wikipédia pour une centaine d’autres.
6. Autonomie, coffre en litres (7 et 5 places pour 16 voitures), 9 nouvelles tâches, essais, haut de fiche en grande photo : construit le 29/12/2026, à relire.
7. Haut des fiches en métal et néon, voiture découpée devant : fait. Découpe (`detourer.py`) et photos par vue (`vues.mjs`) de tout le catalogue à terminer, puis contrôler les découpes à l’œil. Logo : Alpine seulement.
8. Vraies voitures 3D : voir le point 2 ; restent environ 1 030 fiches sans modèle fidèle (dont Alpine A290 et Renault 5 électrique).
9. Toutes les sportives et supercars, filtres, barre de recherche, crash-tests officiels, futures sorties, liens d’achat : construit le 30/12/2026, à relire. Vidéos : clé YouTube en place, 1 164 voitures avec un essai, 411 avec des tutos de leur génération, environ 390 avec un crash-test ; 355 chaînes lues, noms de code dans `src/lib/generations.ts` ; relancer `videos.mjs --chercher` un autre jour pour en ajouter, et `videos.mjs` chaque mois.
4. Accueil : maquette « Showroom » choisie et construite sur la même branche, à relire. Entrée du site (Aventador dans l’ombre, appel de phares, éblouissement) et logo RevKit construits le 30/12/2026, à valider.

## Agents
| Agent | Mission | Livrable | Statut |
|---|---|---|---|
| frontend (Aurpegi) | Réunir les branches, relier l'assistant au catalogue | Branche `buruzagi` | Fait |
| testeur (Proba) | Parcours sur mobile et ordinateur | Au 30/12/2026 : 195 tests unitaires, 28 parcours sur téléphone et 28 sur ordinateur | Fait |
| securite (Atezain) | Assistant, données, page de suivi, dépendances | Compte rendu, corrections faites | Fait |
| relecteur (Begirale) | Relecture avant livraison | Compte rendu, corrections faites | Fait |
| relecteur (Begirale) | Code ajouté depuis le commit 561dd63 : vidéos, photos par vue, entrée, filtres | Compte rendu ; vidéos de la mauvaise génération, clic trop rapide à l’entrée et recherche « RAV4 » corrigés | Fait le 30/12/2026 |
| accessibilite (Irisgarri) | Clavier, contrastes, zoom, éclats de l’entrée | Compte rendu, 8 points corrigés ; lecteur d’écran réel, Safari et Firefox non essayés | Fait le 30/12/2026 |

## Prochaine étape
Reste de la relecture, mineur : titres qui citent plusieurs générations (« Clio 2, 3 et 4 ») ; recherche de « classe c w205 », « e-208 », « megane e-tech ».

Mise en ligne préparée le 29/12/2026 (branche `mise-en-ligne`). Rien n'est publié : accord attendu, avec l'adresse de contact.

## Contrôle avant mise en ligne
- 🔴 Adresse de contact à donner (`EDITEUR_CONTACT`).
- 🔴 Projet Vercel, base Neon et mots de passe à créer.
- 🟠 Jamais essayé chez Vercel : en-têtes, ménage quotidien, adresse réelle des visiteurs.
- 🟠 Clé YouTube : fonctionne avec `videos.mjs` (30/12/2026) ; la recherche de l’assistant n’a pas encore été essayée avec elle (facultative).
- 🟠 Alertes npm : 11, dans des outils de construction ; pas de correctif compatible pour la plupart. Ikerle, le 30/12/2026 : code 78/100 (une alerte moyenne : aucune règle n’interdit à Claude Code de lire `.env` ; 18 faibles sur les liens), dépendances 66/100 (domutils, css-what, path-to-regexp, tar, amenés par Astro et l’adaptateur Vercel).
- 🟢 Pages légales, politique de sécurité du contenu, Postgres 16 et construction pour Vercel essayés en local, aucun secret trouvé dans le code ni l'historique.

Prêt à déployer : non, tant que les deux points rouges ne sont pas réglés.
