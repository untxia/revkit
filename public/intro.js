// Lu avant l'affichage : la voiture d'entrée ne revient pas à chaque retour sur l'accueil.
try {
  if (location.hash || location.search || sessionStorage.getItem('entre')) document.documentElement.dataset.entre = '';
} catch { /* mémoire du navigateur bloquée : l'entrée s'affiche */ }
