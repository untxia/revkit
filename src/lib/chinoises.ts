/** Marques chinoises en France, relevées le 30/12/2026. Déjà vendues : https://autoschinoises.com/voitures-chinoises-france-marques-guide-2026/ */
export const VENDUES = ['BYD', 'MG', 'Leapmotor', 'Xpeng', 'Chery', 'Omoda', 'Jaecoo', 'Geely', 'Zeekr', 'Denza', 'Lynk & Co'];

export type Attendue = { marque: string; modeles: string; quand: string; source: string; url: string };
const ARGUS = { source: 'L’argus', url: 'https://www.largus.fr/actualite-automobile/salon-de-pekin-2026-les-nouveaux-modeles-attendus-en-france-30046558.html' };
const CARADISIAC = { source: 'Caradisiac', url: 'https://www.caradisiac.com/coup-de-projecteur-sur-les-nouveaux-modeles-qui-vont-marquer-l-annee-2027-les-futures-stars-du-marche-qu-il-ne-faudra-pas-manquer-224391.htm' };
/** Annoncées pour la France par la presse, avec la date telle qu'elle y est écrite. */
export const ATTENDUES: Attendue[] = [
  { marque: 'Hongqi', modeles: 'E-HS4 et E-HS5, électriques', quand: 'Lancement annoncé pour novembre 2026', source: 'Journal de l’Automobile', url: 'https://journalauto.com/constructeurs/hongqi-change-de-braquet-pour-partir-a-la-conquete-du-marche-francais/' },
  { marque: 'Deepal', modeles: 'S05 et S07, hybrides rechargeables', quand: 'Annoncés à partir de fin 2026', source: 'Fleet', url: 'https://www.fleet.be/mondial-auto-paris-2026-marques-chinoises/?lang=fr' },
  { marque: 'Xiaomi', modeles: 'SU7 et YU7, électriques', quand: 'Vers 2027', ...ARGUS },
  { marque: 'iCaur', modeles: 'V27, électrique avec moteur d’appoint', quand: '2027', ...ARGUS },
  { marque: 'Firefly', modeles: 'Petite électrique de Nio', quand: 'Date non donnée', ...ARGUS },
  { marque: 'Aion', modeles: 'UT et V, électriques', quand: 'Date non donnée', ...CARADISIAC },
  { marque: 'Forthing', modeles: 'S7, V6 et Friday, électriques', quand: 'Date non donnée', ...CARADISIAC },
];
