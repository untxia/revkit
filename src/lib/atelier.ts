/** Ce qu'on peut faire sur une voiture, et les pièces habituelles. Partagé par les fiches et l'assistant. */
import { comprendre } from './assistant/comprendre';
import type { IdTheme } from './assistant/themes';
import { energiesVitrine } from './vitrine';

/** `thermique` : n'existe pas sur une voiture électrique. */
type Tache = { action: string; pieces: string[]; thermique?: true };

export const TACHES = {
  freins: { action: 'Changer les freins', pieces: ['Plaquettes de frein', 'Disques de frein', 'Étriers de frein', 'Flexibles de frein'] },
  vidange: { action: 'Faire la vidange', thermique: true, pieces: ['Filtre à huile', 'Huile moteur', 'Joint de bouchon de vidange'] },
  pneus: { action: 'Changer les pneus', pieces: ['Pneus', 'Jantes'] },
  batterie: { action: 'Remplacer la batterie 12 V', pieces: ['Batterie 12 V'] },
  'filtre-habitacle': { action: 'Changer le filtre habitacle', pieces: ['Filtre habitacle'] },
  'filtre-air': { action: 'Changer le filtre à air', thermique: true, pieces: ['Filtre à air'] },
  'filtre-gasoil': { action: 'Changer le filtre à gasoil', thermique: true, pieces: ['Filtre à gasoil'] },
  eclairage: { action: 'Changer une ampoule', pieces: ['Ampoules', 'Phare avant', 'Feu arrière'] },
  'essuie-glaces': { action: 'Changer les essuie-glaces', pieces: ['Balais d’essuie-glace'] },
  bougies: { action: 'Changer les bougies', thermique: true, pieces: ['Bougies', 'Bobines d’allumage'] },
  distribution: { action: 'Changer la distribution', thermique: true, pieces: ['Kit de distribution', 'Pompe à eau'] },
  embrayage: { action: 'Changer l’embrayage', thermique: true, pieces: ['Kit d’embrayage'] },
  suspension: { action: 'Changer les amortisseurs', pieces: ['Amortisseurs', 'Ressorts de suspension'] },
  climatisation: { action: 'Entretenir la clim', pieces: ['Filtre habitacle', 'Nettoyant climatisation'] },
  refroidissement: { action: 'Entretenir le refroidissement', pieces: ['Liquide de refroidissement', 'Radiateur', 'Thermostat'] },
  'liquide-frein': { action: 'Changer le liquide de frein', pieces: ['Liquide de frein'] },
  demarrage: { action: 'Réparer le démarrage', thermique: true, pieces: ['Démarreur', 'Alternateur'] },
  echappement: { action: 'Réparer l’échappement', thermique: true, pieces: ['Silencieux', 'Catalyseur', 'Filtre à particules', 'Sonde lambda'] },
  turbo: { action: 'Changer le turbo', thermique: true, pieces: ['Turbo'] },
  injection: { action: 'Nettoyer la vanne EGR et l’injection', thermique: true, pieces: ['Vanne EGR', 'Injecteurs'] },
  'courroie-accessoires': { action: 'Changer la courroie d’accessoires', thermique: true, pieces: ['Courroie d’accessoires', 'Galet tendeur'] },
  direction: { action: 'Changer les rotules et biellettes', pieces: ['Rotules de direction', 'Biellettes de barre stabilisatrice'] },
  roulement: { action: 'Changer un roulement de roue', pieces: ['Roulement de roue'] },
  cardans: { action: 'Changer un cardan', pieces: ['Cardans'] },
  carrosserie: { action: 'Réparer la carrosserie et les vitres', pieces: ['Rétroviseur', 'Pare-chocs', 'Lève-vitre'] },
  attelage: { action: 'Poser un attelage', pieces: ['Attelage', 'Faisceau d’attelage'] },
} satisfies Partial<Record<IdTheme, Tache>>;

export type IdTache = keyof typeof TACHES;
export const tache = (id: IdTache): Tache => TACHES[id];
export const estTache = (t: string | null | undefined): t is IdTache => !!t && Object.hasOwn(TACHES, t);

/** Beaucoup de voitures n'ont pas de moteur renseigné : Tesla n'a vendu que des électriques, et certains noms le disent. */
export function estElectrique(marque: string, nom: string, energies: string[]) {
  const connues = energies.length ? energies : energiesVitrine(marque, nom);
  return connues.length ? connues.every((e) => e === 'Électrique') : marque === 'Tesla' || /électrique/i.test(nom);
}

export const tachesPour = (electrique: boolean) =>
  (Object.keys(TACHES) as IdTache[]).filter((id) => !(electrique && tache(id).thermique)).map((id) => ({ id, ...tache(id) }));

/** Tâche demandée dans une phrase, avec les mêmes mots que l'assistant. */
export const lireTache = (phrase: string): IdTache | undefined => comprendre(phrase, []).themes.find(estTache);

const lien = (adresse: string, params: Record<string, string>) => `${adresse}?${new URLSearchParams(params)}`;

export const rechercheVideos = (voiture: string, id: IdTache) =>
  lien('https://www.youtube.com/results', { search_query: `${voiture} tuto ${tache(id).action.toLowerCase()}` });

export const rechercheCrashTest = (voiture: string) => lien('https://www.youtube.com/results', { search_query: `crash test Euro NCAP ${voiture}` });
export const rechercheReparations = (voiture: string) => lien('https://www.youtube.com/results', { search_query: `${voiture} tuto réparation entretien` });
export const rechercheEssais = (voiture: string) => lien('https://www.youtube.com/results', { search_query: `essai ${voiture} français` });

/** Recherches chez des vendeurs. Aucune compatibilité n'est garantie : le rappeler à côté. */
export function vendeurs(voiture: string, piece: string) {
  const q = `${piece} ${voiture}`;
  return [
    { nom: 'Google Shopping', url: lien('https://www.google.com/search', { udm: '28', q }) },
    { nom: 'eBay', url: lien('https://www.ebay.fr/sch/i.html', { _nkw: q }) },
    { nom: 'Amazon', url: lien('https://www.amazon.fr/s', { k: q }) },
  ];
}

/** Ces sites demandent la plaque pour trouver la bonne pièce : on ouvre leur accueil. */
export const PAR_PLAQUE = [
  { nom: 'Oscaro', url: 'https://www.oscaro.com/' },
  { nom: 'Mister Auto', url: 'https://www.mister-auto.com/' },
  { nom: 'Autodoc', url: 'https://www.auto-doc.fr/' },
];
export const RAPPEL = 'Liens de recherche, sans garantie de compatibilité. Avant d’acheter, vérifiez la pièce avec votre plaque chez le vendeur.';
