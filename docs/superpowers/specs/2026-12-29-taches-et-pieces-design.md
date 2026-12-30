# Vidéos par tâche et achat des pièces

**But :** sur n'importe quelle voiture, dire « changer les freins » et obtenir les vidéos et où acheter les pièces. Pas de revenu au début : liens simples, sans affiliation.

**Approche retenue :** liens de recherche prêts à ouvrir (vidéos, vendeurs), pour les 1 500 voitures. Écartées : références exactes (base professionnelle payante), prix copiés chez les vendeurs (fragile, souvent interdit).

**Règles**
- Les tâches et leurs pièces habituelles sont dans `src/lib/atelier.ts`, partagées par les fiches et l'assistant.
- Aucune référence, aucun prix, aucune compatibilité affirmée. Toujours rappeler de vérifier avec la plaque chez le vendeur.
- Une voiture électrique ne propose ni vidange, ni bougies, ni courroie, ni embrayage.
- La recherche de la fiche se fait dans le navigateur : rien n'est envoyé ni enregistré.
- `?tache=freins` ouvre une fiche sur la bonne tâche (servira à l'accueil).

**Suite, à part :** vraie 3D, électriques et accessoires, accueil.
