/** Sujets proposés sur chaque fiche du catalogue. Chacun est un thème de l'assistant, qui sait le reconnaître dans un titre. */
export const SUJETS = [
  { id: 'essai', nom: 'Essai', recherche: 'essai' },
  { id: 'vidange', nom: 'Vidange', recherche: 'tuto vidange' },
  { id: 'freins', nom: 'Freins', recherche: 'tuto freins' },
  { id: 'distribution', nom: 'Distribution', recherche: 'tuto distribution' },
  { id: 'pneus', nom: 'Pneus', recherche: 'tuto pneus' },
  { id: 'batterie', nom: 'Batterie', recherche: 'tuto batterie' },
  { id: 'climatisation', nom: 'Clim', recherche: 'tuto climatisation' },
] as const;
export const IDS_SUJETS = SUJETS.map((s) => s.id);
