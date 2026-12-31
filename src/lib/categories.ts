/** Filtres de l'accueil. Sportives et supercars : `src/sportives.json`, écrit par scripts/catalogue/sportives.mjs d'après la description de Wikipédia. */
import SPORTIVES from '../sportives.json';
import type { Vehicule } from './recherche';
import { energiesVitrine } from './vitrine';

export const energiesDe = (v: Pick<Vehicule, 'marque' | 'nom' | 'moteurs'>): string[] =>
  v.moteurs.length ? [...new Set(v.moteurs.map((m) => m.energie))] : energiesVitrine(v.marque, v.nom);
const genre = (v: Pick<Vehicule, 'lien'>) => (SPORTIVES as Record<string, string>)[v.lien.replace('/voitures/', '')];

type Categorie = {
  id: string; nom: string; contient: (v: Vehicule) => boolean;
  /** Voitures du mur, dans l'ordre. Vide : celles du mur principal qui conviennent. */
  mur?: string[];
  /** Page qui les montre toutes. */
  page?: { titre: string; description: string };
};
export const CATEGORIES: Categorie[] = [
  { id: 'branchees', nom: 'Électrique et hybride rechargeable', contient: (v) => energiesDe(v).some((e) => e === 'Électrique' || e === 'Hybride rechargeable') },
  { id: 'essence', nom: 'Essence', contient: (v) => energiesDe(v).includes('Essence') },
  { id: 'diesel', nom: 'Diesel', contient: (v) => energiesDe(v).includes('Diesel'), mur: ['audi-q3-iii', 'bmw-serie-1-f70', 'peugeot-2008-ii', 'citroen-c4-2020', 'skoda-octavia-iv', 'audi-a3-iv', 'skoda-karoq', 'bmw-serie-2-g42'] },
  {
    id: 'sportives', nom: 'Sportive', contient: (v) => genre(v) === 'sportive',
    mur: ['peugeot-205-gti', 'renault-5-turbo-2', 'alpine-a110-2017', 'volkswagen-golf-viii-gti', 'renault-clio-williams', 'toyota-gr-yaris', 'lancia-delta-hf-integrale', 'porsche-911-gt3-992', 'peugeot-309-gti', 'bmw-m3-e30', 'ford-escort-rs-cosworth', 'honda-civic-type-r-fl5'],
    page: { titre: 'Toutes les sportives', description: 'GTI, coupés, roadsters et grandes sportives, de toutes les marques et de toutes les époques.' },
  },
  {
    id: 'supercars', nom: 'Supercar et hypercar', contient: (v) => genre(v) === 'supercar',
    mur: ['ferrari-f40', 'bugatti-chiron', 'lamborghini-revuelto', 'mclaren-p1', 'pagani-huayra', 'koenigsegg-jesko', 'ferrari-laferrari', 'porsche-918', 'mercedes-benz-one', 'aston-martin-valkyrie', 'rimac-nevera', 'bugatti-veyron-16-4'],
    page: { titre: 'Supercars et hypercars', description: 'Ferrari, Bugatti, Koenigsegg, Pagani, McLaren et les autres voitures les plus rapides du monde.' },
  },
];
