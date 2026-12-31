/**
 * Ce que l'assistant sait reconnaître. Ajouter un mot ou un thème ici suffit à élargir sa compréhension.
 * Une expression de plusieurs mots l'emporte sur un mot seul : « liquide de frein » n'est pas « frein ».
 */
export type Theme = { nom: string; genre: 'video' | 'fiche' | 'general'; mots: string[]; prudence?: boolean };

export const THEMES = {
  essai: { nom: 'Essais', genre: 'video', mots: ['essai', 'essayer', 'test', 'avis', 'comparatif', 'fiable', 'fiabilité'] },
  vidange: { nom: 'Vidange et filtre à huile', genre: 'video', mots: ['vidange', 'vidanger', 'huile', 'huile moteur', 'filtre à huile', 'lubrifiant'] },
  freins: { nom: 'Plaquettes et disques de frein', genre: 'video', prudence: true, mots: ['frein', 'freinage', 'freiner', 'plaquette', 'plaquette de frein', 'disque', 'disque de frein', 'étrier'] },
  'liquide-frein': { nom: 'Liquide de frein', genre: 'video', prudence: true, mots: ['liquide de frein', 'purge frein', 'purger frein'] },
  'filtre-habitacle': { nom: 'Filtre habitacle', genre: 'video', mots: ['habitacle', 'filtre habitacle', 'filtre pollen', 'pollen'] },
  'filtre-gasoil': { nom: 'Filtre à gasoil', genre: 'video', mots: ['filtre gasoil', 'filtre gazole', 'filtre carburant', 'filtre diesel'] },
  'filtre-air': { nom: 'Filtre à air', genre: 'video', mots: ['filtre à air'] },
  service: { nom: 'Remise à zéro de l’entretien', genre: 'video', mots: ['réinitialiser', 'réinitialisation', 'remise à zéro', 'voyant entretien', 'voyant service', 'voyant vidange'] },
  bougies: { nom: 'Bougies', genre: 'video', mots: ['bougie', 'bougie allumage', 'bougie préchauffage'] },
  distribution: { nom: 'Distribution', genre: 'video', mots: ['distribution', 'courroie', 'courroie distribution', 'chaîne distribution'] },
  batterie: { nom: 'Batterie', genre: 'video', prudence: true, mots: ['batterie'] },
  pneus: { nom: 'Pneus et roues', genre: 'video', mots: ['pneu', 'roue', 'crevaison', 'jante', 'pression', 'pression pneu', 'voyant pression', 'réinitialiser pression', 'réinitialisation pression'] },
  suspension: { nom: 'Suspension', genre: 'video', prudence: true, mots: ['amortisseur', 'suspension', 'ressort', 'rotule'] },
  embrayage: { nom: 'Embrayage', genre: 'video', mots: ['embrayage', 'volant moteur'] },
  eclairage: { nom: 'Ampoules et phares', genre: 'video', mots: ['ampoule', 'phare', 'clignotant', 'feu arrière', 'feu stop'] },
  'essuie-glaces': { nom: 'Essuie-glaces', genre: 'video', mots: ['essuie glace', 'balai essuie glace'] },
  climatisation: { nom: 'Climatisation', genre: 'video', mots: ['climatisation', 'clim', 'climatiseur'] },
  refroidissement: { nom: 'Refroidissement', genre: 'video', mots: ['liquide de refroidissement', 'refroidissement', 'radiateur', 'thermostat', 'pompe à eau', 'surchauffe'] },
  demarrage: { nom: 'Démarreur et alternateur', genre: 'video', mots: ['démarreur', 'alternateur', 'démarre pas', 'démarrage'] },
  echappement: { nom: 'Échappement', genre: 'video', mots: ['échappement', 'pot échappement', 'silencieux', 'catalyseur', 'filtre à particules', 'fap', 'sonde lambda'] },
  turbo: { nom: 'Turbo', genre: 'video', mots: ['turbo', 'turbocompresseur'] },
  injection: { nom: 'Vanne EGR et injection', genre: 'video', mots: ['egr', 'vanne egr', 'injecteur', 'injection'] },
  'courroie-accessoires': { nom: 'Courroie d’accessoires', genre: 'video', mots: ['courroie accessoire', 'courroie alternateur', 'galet tendeur'] },
  direction: { nom: 'Rotules et biellettes', genre: 'video', prudence: true, mots: ['direction', 'rotule direction', 'biellette', 'crémaillère'] },
  roulement: { nom: 'Roulement de roue', genre: 'video', prudence: true, mots: ['roulement', 'roulement roue'] },
  cardans: { nom: 'Cardans', genre: 'video', prudence: true, mots: ['cardan', 'soufflet cardan'] },
  carrosserie: { nom: 'Carrosserie et vitres', genre: 'video', mots: ['carrosserie', 'rétroviseur', 'pare chocs', 'lève vitre'] },
  attelage: { nom: 'Attelage', genre: 'video', prudence: true, mots: ['attelage', 'attache remorque', 'boule attelage', 'remorque', 'faisceau attelage'] },

  dimensions: { nom: 'Dimensions', genre: 'fiche', mots: ['dimension', 'taille', 'longueur', 'largeur', 'hauteur', 'gabarit', 'encombrement'] },
  coffre: { nom: 'Coffre', genre: 'fiche', mots: ['coffre', 'volume coffre', 'taille coffre', 'dimension coffre'] },
  portes: { nom: 'Portes', genre: 'fiche', mots: ['porte', 'nombre porte'] },
  moteurs: { nom: 'Motorisations', genre: 'fiche', mots: ['moteur', 'motorisation', 'puissance', 'chevaux', 'finition moteur'] },
  annees: { nom: 'Années', genre: 'fiche', mots: ['date sortie', 'année sortie', 'année production', 'date fabrication'] },

  'numero-serie': { nom: 'Numéro de série', genre: 'general', mots: ['vin', 'numéro de série', 'numéro de châssis', 'châssis'] },
  'carte-grise': { nom: 'Lire la carte grise', genre: 'general', mots: ['carte grise', 'plaque', 'immatriculation', 'plaque immatriculation', 'certificat immatriculation'] },
  reference: { nom: 'Référence d’une pièce', genre: 'general', mots: ['référence', 'pièce', 'pièce détachée', 'acheter', 'prix', 'compatible', 'compatibilité'] },
  aide: { nom: 'Ce que je sais faire', genre: 'general', mots: ['aide', 'aider', 'que sais tu faire', 'qui es tu', 'comment ça marche'] },
  bonjour: { nom: 'Bonjour', genre: 'general', mots: ['bonjour', 'salut', 'bonsoir', 'coucou', 'hello'] },
  merci: { nom: 'Merci', genre: 'general', mots: ['merci', 'parfait', 'super'] },
} satisfies Record<string, Theme>;

export type IdTheme = keyof typeof THEMES;
export const IDS_THEMES = Object.keys(THEMES) as [IdTheme, ...IdTheme[]];
export const theme = (id: IdTheme): Theme => THEMES[id];
