/**
 * Voitures montrées sur l'accueil, dans l'ordre du mur : les plus vendues en France, puis une voiture connue des autres marques demandées. La première est celle de la phrase au départ.
 * Ventes 2026 : https://www.caroom.fr/guide/voiture-neuve/meilleures-ventes et, pour les électriques, https://www.largus.fr/actualite-automobile/les-10-voitures-electriques-les-plus-vendues-en-france-en-2026-30045585.html
 * Aucun chiffre trouvé pour Audi, BMW, Mercedes, BYD, Xpeng et Leapmotor : modèles choisis par RevKit.
 * Énergies relevées le 29/12/2026 dans l'article Wikipédia de chaque voiture (titre dans `src/catalogue`), complétées par les essais de `essais.ts`.
 */
export type Energie = 'Électrique' | 'Hybride' | 'Hybride rechargeable' | 'Essence' | 'Diesel' | 'GPL';
type Voiture = { voiture: string; energies: Energie[] };

export const VITRINE: (Voiture & { slug: string })[] = [
  { slug: 'renault-5-electrique', voiture: 'Renault 5 électrique', energies: ['Électrique'] },
  { slug: 'peugeot-208-ii-depuis-2023', voiture: 'Peugeot 208 II (depuis 2023)', energies: ['Essence', 'Hybride', 'Électrique'] },
  { slug: 'tesla-model-y', voiture: 'Tesla Model Y', energies: ['Électrique'] },
  { slug: 'renault-clio-vi', voiture: 'Renault Clio VI', energies: ['Hybride', 'Essence', 'GPL'] },
  { slug: 'dacia-sandero-iii-depuis-2025', voiture: 'Dacia Sandero III (depuis 2025)', energies: ['Essence', 'GPL'] },
  { slug: 'citroen-c3-iv', voiture: 'Citroën C3 IV', energies: ['Essence', 'Électrique'] },
  { slug: 'peugeot-3008-iii', voiture: 'Peugeot 3008 III', energies: ['Électrique', 'Hybride', 'Hybride rechargeable'] },
  { slug: 'audi-q3-iii', voiture: 'Audi Q3 III', energies: ['Essence', 'Diesel', 'Hybride rechargeable'] },
  { slug: 'bmw-serie-1-f70', voiture: 'BMW Série 1 (F70)', energies: ['Essence', 'Diesel'] },
  { slug: 'mercedes-benz-classe-cla-type-174-178', voiture: 'Mercedes-Benz Classe CLA (Type 174/178)', energies: ['Électrique', 'Hybride'] },
  { slug: 'byd-seal-u', voiture: 'BYD Seal U', energies: ['Électrique', 'Hybride rechargeable'] },
  { slug: 'xpeng-g6', voiture: 'Xpeng G6', energies: ['Électrique'] },
  { slug: 'leapmotor-t03', voiture: 'Leapmotor T03', energies: ['Électrique'] },
];
/** Énergies connues d'autres voitures récentes dont le catalogue n'a pas les moteurs. */
const AUTRES: Voiture[] = [
  { voiture: 'Alpine A290', energies: ['Électrique'] },
  { voiture: 'Hyundai Ioniq 5', energies: ['Électrique'] },
  // Marques chinoises, relevées le 30/12/2026 : gammes françaises données par autoschinoises.com, sinon l'article Wikipédia de la voiture.
  ...['Zeekr 001', 'Zeekr X', 'Zeekr 7X', 'Zeekr 7GT', 'Chery QQ3', 'Geely E2', 'Geely E5', 'Denza Z', 'BYD Atto 3', 'BYD Tang', 'BYD Dolphin', 'BYD Seagull', 'BYD Seal', 'BYD Sealion 07', 'MG 4', 'MG ES5', 'MG S6 EV', 'MG IM5', 'MG IM6', 'MG Cyberster', 'Xpeng P7+', 'Xpeng X9', 'Xpeng G9', 'Leapmotor B03X', 'Leapmotor B05', 'Hongqi E-HS9', 'Hongqi EH7', 'Hongqi EHS7', 'Hongqi EHS5', 'Aiways U5', 'Aiways U6', 'Seres 3', 'Ora 03', 'Aion UT', 'Aion V', 'Xiaomi SU7', 'Xiaomi YU7', 'Firefly EV', 'Nevo Q05', 'Forthing S7', 'Lynk & Co Z20'].map((voiture): Voiture => ({ voiture, energies: ['Électrique'] })),
  ...['Chery Tiggo 8', 'Omoda 7', 'Jaecoo 7', 'Geely Starray EM-i', 'Denza D9', 'Denza Bao 5', 'BYD Dolphin G', 'BYD Sealion 5 DM-i', 'BYD Seal 6', 'Deepal S05', 'Deepal S07', 'iCaur V27', 'Zeekr 9X', 'Lynk & Co 01', 'Lynk & Co 08'].map((voiture): Voiture => ({ voiture, energies: ['Hybride rechargeable'] })),
  ...['Chery Tiggo 4', 'MG 3 III', 'Omoda 4'].map((voiture): Voiture => ({ voiture, energies: ['Hybride'] })),
  { voiture: 'Chery Tiggo 7', energies: ['Hybride', 'Hybride rechargeable'] },
  { voiture: 'Jaecoo 5', energies: ['Hybride', 'Électrique'] },
  { voiture: 'BYD Atto 2', energies: ['Électrique', 'Hybride rechargeable'] },
  { voiture: 'Denza Z9GT', energies: ['Électrique', 'Hybride rechargeable'] },
  { voiture: 'Leapmotor B10', energies: ['Électrique', 'Hybride rechargeable'] },
  { voiture: 'Leapmotor C10', energies: ['Électrique', 'Hybride rechargeable'] },
  { voiture: 'Cupra Terramar', energies: ['Hybride', 'Hybride rechargeable'] },
];
export const energiesVitrine = (marque: string, nom: string): string[] => [...VITRINE, ...AUTRES].find((v) => v.voiture === `${marque} ${nom}`)?.energies ?? [];
