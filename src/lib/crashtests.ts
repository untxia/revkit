/** Relie nos voitures aux crash-tests d'Euro NCAP (`src/crashtests.json`, écrit par scripts/catalogue/crashtests.mjs). */
import TESTS from '../crashtests.json';
import { slug, type Vehicule } from './recherche';

export type CrashTest = { page: string; annee: number; youtube: string };
type Voiture = Pick<Vehicule, 'marque' | 'nom' | 'lien' | 'debut' | 'fin'>;

const MARQUES: Record<string, string> = { mercedes: 'mercedes-benz', 'mercedes-amg': 'mercedes-benz', vw: 'volkswagen', 'ds-automobiles': 'ds', 'mg-motor': 'mg', 'changan-deepal': 'deepal', 'changan-nevo': 'nevo', gwm: 'ora' };
/** Noms d'Euro NCAP qui ne se déduisent pas : « A-Class » devient « classe-a ». */
const NOMS: Record<string, string> = {
  'renault 5': '5-electrique', 'renault 4': '4-electrique', 'renault megane-e-tech': 'megane', 'renault scenic-e-tech': 'scenic', 'fiat 500e': '500', 'mercedes-benz cla': 'classe-cla', 'mercedes-benz cle': 'classe-cle',
  'mercedes-benz gla': 'classe-gla', 'mercedes-benz glb': 'classe-glb', 'mercedes-benz glc': 'classe-glc', 'mercedes-benz gle': 'classe-gle', 'jaguar i-pace': 'i-pace', 'ds 3-crossback': '3', 'ds 7-crossback': '7', 'ds 4': 'n-4',
  'mg 4-electric': '4', 'mg mgs5-ev': 'es5', 'mg mgs6-ev': 's6-ev', 'byd dolphin-surf': 'seagull', 'byd sealion-7': 'sealion-07', 'byd atto-2-dm-i': 'atto-2', 'jaecoo 7-phev': '7', 'geely ex5': 'e5',
  'omoda omoda5': '5', 'zeekr 1': '001', 'firefly firefly': 'ev', 'ora ora-03': '03', 'lynk-co 1': '01', 'lynk-co 2': 'z20', 'lynk-co 8': '08',
  'smart 1': 'hashtag-1', 'smart 3': 'hashtag-3', 'smart 5': 'hashtag-5', 'toyota corolla': 'corolla-e210', 'ford capri': 'capri-ev', 'ford explorer': 'explorer-ev', 'volkswagen id-4': 'id-tiguan', 'land-rover range-rover': 'range-rover-l460', 'mini cooper-e': 'cooper',
};
const nomTest = (marque: string, modele: string) => {
  const m = slug(modele);
  return NOMS[`${marque} ${m}`] ?? m.replace(/^([a-z])-class$/, 'classe-$1').replace(/^(\d)-series/, 'serie-$1');
};
/** « 3008 III » et « 208 II (depuis 2023) » donnent « 3008 » et « 208 ». */
const famille = (marque: string, nom: string) => {
  const base = nom.replace(/\(.*?\)/g, ' ').trim();
  return slug(/^Classe \w+$/.test(base) ? base : base.replace(marque === 'Opel' ? /\s[A-L]$/ : /\s[IVX]+$/, ''));
};

/**
 * Euro NCAP teste les voitures à leur sortie, parfois quelques mois avant : on prend la génération la plus récente.
 * Un test fait à la toute fin d'une génération est sans doute celui de la suivante : il n'est pas relié.
 */
export function relier(voitures: Voiture[], tests: { page: string; marque: string; modele: string; annee?: number; youtube?: string }[] = TESTS): Map<string, CrashTest> {
  const familles = Map.groupBy(voitures, (v) => `${slug(v.marque)} ${famille(v.marque, v.nom)}`), liens = new Map<string, CrashTest>();
  for (const t of tests) {
    if (!t.annee || !t.youtube) continue;
    const marque = slug(t.modele) === 'omoda5' ? 'omoda' : MARQUES[slug(t.marque)] ?? slug(t.marque), annee = t.annee;
    const v = (familles.get(`${marque} ${nomTest(marque, t.modele)}`) ?? []).filter((x) => x.debut <= annee + 1).sort((a, b) => b.debut - a.debut)[0];
    if (v?.fin !== undefined && annee >= v.fin - 1 && annee - v.debut > 2) continue;
    // Le premier test publié est celui de la voiture à sa sortie, avec ses vrais essais de choc.
    if (v && (liens.get(v.lien)?.annee ?? Infinity) > annee) liens.set(v.lien, { page: t.page, annee, youtube: t.youtube });
  }
  return liens;
}
