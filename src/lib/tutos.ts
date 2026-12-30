/**
 * Tutos en français pour chaque tâche, montrés sur toutes les fiches. Relevés le 29/12/2026 : chaque vidéo existe et se lit hors de YouTube.
 * Leur contenu n'a pas été relu. `pour` : voitures du catalogue montrées dans la vidéo, quand le titre le dit.
 */
import type { IdTache } from './atelier';

export type Tuto = { youtube: string; titre: string; chaine: string; pour?: string[] };

export const TUTOS: Record<IdTache, Tuto[]> = {
  freins: [
    { youtube: 'VUtwYyzDCYs', titre: 'Changer disques et plaquettes de frein', chaine: 'Polybidouille' },
    { youtube: 'FYxoMkUoTfY', titre: 'Remplacer les disques et plaquettes avant', chaine: 'MécaBro' },
    { youtube: 'nTxWvkbDj5U', titre: 'Disques et plaquettes avant, sur une Golf IV', chaine: 'France Casse', pour: ['Volkswagen Golf IV'] },
  ],
  vidange: [
    { youtube: 'P8m5SlHUsYA', titre: 'Changer l’huile et le filtre à huile', chaine: 'auto-doc.fr' },
    { youtube: 'oWk7u8QPzzo', titre: 'Faire sa vidange, tuto complet', chaine: 'Mécanique Sportive' },
    { youtube: 'nP48aLvFN10', titre: 'Vidange et remplacement du filtre à huile', chaine: 'CMA Auvergne-Rhône-Alpes' },
  ],
  pneus: [
    { youtube: '67W_L6ykp7E', titre: 'Changer une roue de voiture', chaine: 'Pratiks' },
    { youtube: 'iq-wOS6pB14', titre: 'Mettre la roue de secours, pas à pas', chaine: 'St-Cyr Automobiles' },
    { youtube: 'VoKKWnithKw', titre: 'Changer une roue après une crevaison', chaine: 'Conseils pagesjaunes' },
  ],
  batterie: [
    { youtube: 'DGnQBBcmDZg', titre: 'Remplacer correctement sa batterie', chaine: 'Bosch Auto' },
    { youtube: '1j-1N5WbU28', titre: 'Changer une batterie de voiture', chaine: 'CDS Motors' },
    { youtube: 'MmxQvYFA-Cs', titre: 'Batterie d’une voiture Stop & Start', chaine: 'FE technico' },
  ],
  'filtre-habitacle': [
    { youtube: '9-BB_fWLwgw', titre: 'Bien commencer la méca : filtre à pollen', chaine: 'Ma Clé de 12' },
    { youtube: 'O1I_XrF5Wig', titre: 'Filtre habitacle, sur Audi, VW, Seat et Skoda', chaine: 'BACHETO' },
    { youtube: 'vIwg8RgY-ok', titre: 'Filtre habitacle, sur une Clio IV', chaine: 'Tuto’s Tommy', pour: ['Renault Clio IV'] },
  ],
  'filtre-air': [
    { youtube: '6kzMcKR6Hm8', titre: 'Bien commencer la méca : filtre à air', chaine: 'Ma Clé de 12' },
    { youtube: 'lTB1hTzY9Ug', titre: 'Changer le filtre à air', chaine: 'Pratiks' },
  ],
  'filtre-gasoil': [
    { youtube: 'YUnr2_wQu3I', titre: 'Changer le filtre à gasoil', chaine: 'La mécanique facile' },
    { youtube: 'HFBJJsXyTyc', titre: 'Filtre à gasoil, sur un Peugeot Partner HDi', chaine: 'Seb BRICOLE' },
  ],
  eclairage: [
    { youtube: 'YHCm-WTBbtY', titre: 'Remplacer les ampoules de sa voiture', chaine: 'Diagnostic Auto' },
    { youtube: 'dNPMawfCM34', titre: 'Ampoules avant, sur Berlingo et Partner', chaine: 'Tuto’s Tommy' },
    { youtube: 'qbFw196yAV4', titre: 'Feux de croisement, sur une Peugeot 208', chaine: 'LEOLU Hubert' },
  ],
  'essuie-glaces': [
    { youtube: 'MxZFPDg1ShI', titre: 'Remplacer ses balais d’essuie-glace', chaine: 'Feu Vert Fr' },
    { youtube: 'BqzmcaWL9kc', titre: 'Changer ses balais (modèle en U)', chaine: 'Pratiks' },
    { youtube: 'dpy-hidh8eg', titre: 'Changer les balais avant', chaine: 'BACHETO' },
  ],
  bougies: [
    { youtube: 'zIkLE6lTVgY', titre: 'Changer les bougies d’allumage', chaine: 'Vintage AMTC' },
    { youtube: 'HtZWPjX4vZE', titre: 'Changer les bougies de sa voiture', chaine: 'VoitureTV' },
  ],
  distribution: [
    { youtube: 'AeSFAaOsHc0', titre: 'Changer une courroie de distribution, tutoriel détaillé', chaine: 'Serrer Les Boulons' },
    { youtube: 'RENKJKCCp7I', titre: 'Kit et pompe à eau, sur une Clio III 1.5 dCi', chaine: 'Paco le mécano', pour: ['Renault Clio III'] },
    { youtube: 'PF3ndHWTwpQ', titre: 'Kit et pompe à eau, sur un 3008 1.6 HDi 110', chaine: 'Paco le mécano' },
  ],
  embrayage: [
    { youtube: 'uLljTvR3cZo', titre: 'Remplacer un embrayage', chaine: 'FAB-B' },
    { youtube: 'RVaUFr2dPig', titre: 'Changer un embrayage, version courte', chaine: 'Garage, Bagnoles et Rock’n Roll' },
  ],
  suspension: [
    { youtube: 'ca0hvYN3iJQ', titre: 'Amortisseurs avant, démontage et remontage', chaine: 'Build All' },
    { youtube: 'Xa_aA0Gpkjg', titre: 'Amortisseurs avant et biellettes', chaine: 'Le prof2méca' },
    { youtube: 'bHaE_e7yCtk', titre: 'Amortisseurs avant, sur Seat, Audi, VW et Skoda', chaine: 'Le Garage D’Artif' },
  ],
  climatisation: [
    { youtube: 'ClR1J4Pw7BU', titre: 'Nettoyer la clim contre les mauvaises odeurs', chaine: 'Blinker Belux' },
    { youtube: 'PUkj8G5x5-8', titre: 'Nettoyer sa clim sans aller au garage', chaine: 'Nanoprotection' },
  ],
  refroidissement: [
    { youtube: 'rcNPsS-xQTo', titre: 'Remplacer le liquide et purger le circuit', chaine: 'Tuto’s Tommy' },
    { youtube: 'sVQn9ubweRE', titre: 'Vidange et purge, sur une Clio IV', chaine: 'L’Immatriculée Conception', pour: ['Renault Clio IV'] },
    { youtube: 'K7u7QyhjAK0', titre: 'Vidange et purge, sur une Clio II', chaine: 'Le Garage de Mathieu', pour: ['Renault Clio II'] },
  ],
  'liquide-frein': [
    { youtube: '32Jlsjaww-c', titre: 'Purger et remplacer le liquide de frein', chaine: 'Tuto’s Tommy' },
    { youtube: 'hGZq33eb_d8', titre: 'Changer le liquide et purger le circuit', chaine: 'ST Mécanique' },
  ],
  demarrage: [
    { youtube: 'fWQ2fpHPqjg', titre: 'Changer un démarreur, pas à pas', chaine: 'Build All' },
    { youtube: 'ucLUxq11jz0', titre: 'Changer le régulateur d’alternateur', chaine: 'Boum2805' },
  ],
  echappement: [
    { youtube: 'HWuATiD5i0A', titre: 'Remplacer un silencieux, étape par étape', chaine: 'Le Garage de Mathieu' },
    { youtube: 'gM0MQGUmzhE', titre: 'Changer son pot d’échappement', chaine: 'TwinsRider' },
    { youtube: 'J2ByPNc3qWA', titre: 'Changer un pot sur une ligne d’un seul bloc', chaine: 'Tuto’s Tommy' },
  ],
  turbo: [
    { youtube: 'ailU3GnhAEY', titre: 'Turbo, sur une Peugeot 308 1.6 HDi', chaine: 'OTL' },
    { youtube: 'HNGiBtZ4OOs', titre: 'Turbo, sur un 1.9 dCi', chaine: 'Mécanique 29' },
    { youtube: 'mMu6spP6buE', titre: 'Turbo, sur un 2.0 dCi', chaine: 'LATYPIC03' },
  ],
  injection: [
    { youtube: 'Jyb-70imwmk', titre: 'Nettoyer la vanne EGR, avec démontage', chaine: 'Diag-Auto' },
    { youtube: 'STV9QcAeHHY', titre: 'Vanne EGR, sur un 1.6 HDi', chaine: 'Tuto’s Tommy' },
    { youtube: 'QmfcQzDUsnE', titre: 'Vanne EGR, avec ou sans démontage', chaine: 'Piston et Savon' },
  ],
  'courroie-accessoires': [
    { youtube: 'ur49W_Bo-lw', titre: 'Remplacer le galet tendeur', chaine: 'La mécanique selon boul 2.0' },
    { youtube: 'I3ItyLYGKWI', titre: 'Changer la courroie et un galet enrouleur', chaine: 'Build All' },
    { youtube: 'k-KZla4sG3c', titre: 'Courroie et galet tendeur, sur un Duster', chaine: 'Louis Leroy' },
  ],
  direction: [
    { youtube: 'key4UvCPVEk', titre: 'Remplacer une biellette de barre stabilisatrice', chaine: 'ST Mécanique' },
    { youtube: 'f_ZyhwAcd3o', titre: 'Remplacer les biellettes', chaine: 'Le Mécano du Net' },
    { youtube: 'KACv-6NMh6s', titre: 'Biellettes et rotules, sur un Scénic III', chaine: 'Alain LT', pour: ['Renault Scénic III'] },
  ],
  roulement: [
    { youtube: 'i5tWswU7apE', titre: 'Roulement avant, pas à pas', chaine: 'Build All' },
    { youtube: 'fMtv1o1ZRkQ', titre: 'Remplacer un roulement avant', chaine: 'Garage, Bagnoles et Rock’n Roll' },
    { youtube: '1esgx-u7XO8', titre: 'Roulement, sur une Peugeot 207', chaine: 'auto-doc.fr' },
  ],
  cardans: [
    { youtube: 'WyTAt_jgJJs', titre: 'Changer un soufflet sans démonter le cardan', chaine: 'Laurent THERY' },
    { youtube: 'drpknFfFqgI', titre: 'Soufflet de cardan côté roue', chaine: 'SNR Automotive' },
    { youtube: '3cEq5zNT90s', titre: 'Cardan ou soufflet, sur Audi, VW, Seat et Skoda', chaine: 'Le Garage D’Artif' },
  ],
  carrosserie: [
    { youtube: 'kEAd3Ml10WA', titre: 'Changer un rétroviseur', chaine: 'Build All' },
    { youtube: 'XpTGqcoYLB4', titre: 'Coques de rétroviseur, sur 208 et 2008', chaine: 'Umokele' },
    { youtube: 'LJGYPIIIbhM', titre: 'Réparer un lève-vitre arrière, sur une BMW', chaine: 'UTILE' },
  ],
  attelage: [
    { youtube: '1nLChsEg1vY', titre: 'Installer un faisceau multiplexé', chaine: 'Umokele' },
    { youtube: 'EnzHCU_m-C4', titre: 'Installer un faisceau universel', chaine: 'la mecanique pour tous' },
    { youtube: 'X65RJV9ETOk', titre: 'Faisceau universel 7 broches avec boîtier', chaine: 'France ATTELAGE' },
  ],
};

/** Les tutos d'une tâche ; ceux qui montrent cette voiture passent devant. */
export const tutosPour = (voiture: string, id: IdTache) =>
  TUTOS[id].map((t) => ({ ...t, exact: !!t.pour?.includes(voiture) })).sort((a, b) => Number(b.exact) - Number(a.exact));
