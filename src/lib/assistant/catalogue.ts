import { periode, slug, type Vehicule } from '../recherche';
import { ROMAINS, estVide, mots, proche, sansMesures } from './texte';
import { IDS_THEMES, theme } from './themes';

export type Voiture = Pick<Vehicule, 'marque' | 'nom' | 'lien' | 'debut' | 'fin'>;
export type Trouvees = { marque?: string; voitures: Voiture[] };

/** Noms de voitures qui sont aussi des mots courants : la marque ou la génération doit les confirmer. */
const COURANTS = new Set((
  'accent accord across adam arena aura boxer bravo break cabriolet campo city classe combi combo commander compass coupe courier cross crown cube defender discovery ' +
  'electrique espace evasion expert explorer express focus fusion galaxy gamme genesis grand grande hybride idea insight junior karl latitude legend master matrix mini model ' +
  'note nova omega optima partner patriot patrol pick plus premier prologue pulse quattro range rapid roadster satellite serie smart soul space spider splash sport ' +
  'stream street super superb trajet tran transit transporter tribute turbo type urban venue vision wind'
).split(' '));
/** Marques assez répandues pour qu'un nom de modèle suffise, sans la marque. */
const REPANDUES = new Set(['Renault', 'Peugeot', 'Citroën', 'Dacia', 'Volkswagen', 'Audi', 'BMW', 'Mercedes-Benz', 'Opel', 'Ford', 'Fiat', 'Toyota', 'Nissan', 'Seat', 'Škoda', 'Hyundai', 'Kia', 'Volvo', 'Suzuki', 'Honda', 'Mazda', 'Alfa Romeo', 'Tesla', 'Land Rover', 'Cupra', 'Jeep', 'Mitsubishi']);
/** « C3 », « A4 », « X1 » : assez parlants seuls. Pas « H7 » (ampoule) ni « R16 » (pneu). */
const CODE = /^(c\d|ds\d|a[1-8]|q[2-8]|x[1-7]|rav4|zoe|rcz)$/;
const DU_SUJET = new Set(IDS_THEMES.flatMap((t) => theme(t).mots.flatMap(mots)));
const chiffre = (m: string) => ROMAINS[m] ?? m;
const annee = (m: string) => /^(19[5-9]|20[0-3])\d$/.test(m);
const UNITES = ['ch', 'cv', 'chevaux', 'km', 'litre', 'l', 'mm', 'cm', 'euro'];
/** Dans « Classe A » ou « Model 3 », la fin fait partie du nom. */
const SANS_GENERATION = new Set(['classe', 'serie', 'model', 'type', 'gamme', 'hashtag']);

/** « Golf VI » donne [golf] et 6 ; « Corsa D » donne [corsa] et d ; la parenthèse est ignorée. */
function decouper(nom: string) {
  const m = mots(nom.replace(/\(.*?\)/g, ' '));
  const fin = m.at(-1)!;
  const lettre = m.length > 1 && m[0].length >= 5 && !SANS_GENERATION.has(m[0]) && /^[a-z](\d{1,3}[a-z]?)?$/.test(fin) ? fin : undefined;
  const generation = m.length > 1 ? (ROMAINS[fin] ?? lettre) : undefined;
  return { base: generation ? m.slice(0, -1) : m, generation };
}

/** La marque est-elle écrite dans la question ? « Range Rover » est une Land Rover, pas une Rover. */
function contientMarque(q: string[], marque: string) {
  const suite = (xs: string[]) => q.some((_, i) => xs.every((x, j) => q[i + j] === x || (x.length >= 5 && proche(q[i + j] ?? '', x))));
  if (marque === 'Volkswagen') return suite(['vw']) || suite(['volkswagen']);
  if (marque === 'Mercedes-Benz') return suite(['mercede']) || suite(['mercedes']);
  if (marque === 'Land Rover') return suite(['land', 'rover']) || suite(['range', 'rover']);
  if (marque === 'Rover') return q.some((x, i) => x === 'rover' && !['land', 'range'].includes(q[i - 1]));
  return suite(mots(marque));
}

/** Cherche une voiture du catalogue complet dans une question. Sans marque, un nom court ou courant ne suffit pas. */
export function chercherCatalogue(question: string, catalogue: Voiture[]): Trouvees {
  const q = mots(sansMesures(question).replace(/\b[cdjlmnst]['’]/gi, ' ').replace(/\b([a-z]{4,})(\d)\b/gi, '$1 $2').replace(/\bds (\d)\b/gi, 'ds$1'));
  const marques = [...new Set(catalogue.map((v) => v.marque))].filter((m) => contientMarque(q, m));
  const marque = marques.length === 1 ? marques[0] : undefined;
  const deMarque = new Set(marques.flatMap((m) => [...mots(m), 'vw']));

  let meilleur = 0;
  let trouvees: { v: Voiture; generation?: string; suivant?: string }[] = [];
  for (const v of catalogue) {
    if (marques.length ? !marques.includes(v.marque) : !REPANDUES.has(v.marque)) continue;
    const { base, generation } = decouper(v.nom);
    if (!base.length) continue;
    const i = q.findIndex((_, k) => base.every((b, j) => q[k + j] === b || (b.length > 5 && proche(q[k + j] ?? '', b))));
    if (i < 0) continue;
    const suivant = q[i + base.length] && chiffre(q[i + base.length]);
    if (base.length === 1) {
      const [b] = base;
      // « 2008 » est une année sauf juste après la marque ; « 110 ch » est une puissance.
      if (/^\d+$/.test(b) && ((annee(b) && !deMarque.has(q[i - 1])) || UNITES.includes(q[i + 1]))) continue;
      const parlant = /^[a-z]{4,}$/.test(b) && !COURANTS.has(b) && !DU_SUJET.has(b) && !estVide(b);
      const seul = parlant || CODE.test(b) || (/^\d{3}$/.test(b) && v.marque === 'Peugeot') || (b.length >= 4 && generation && suivant === generation);
      if (!marques.length && !seul) continue;
    }
    const poids = base.join('').length;
    if (poids < meilleur) continue;
    if (poids > meilleur) { meilleur = poids; trouvees = []; }
    trouvees.push({ v, generation, suivant });
  }
  // Génération demandée, sinon année demandée, sinon toutes.
  const precises = trouvees.filter((t) => t.generation && t.generation === t.suivant);
  if (precises.length) trouvees = precises;
  const date = q.filter((x) => annee(x) && !trouvees.some((t) => decouper(t.v.nom).base.includes(x))).map(Number)[0];
  const datees = date ? trouvees.filter(({ v }) => date >= v.debut && date <= (v.fin ?? Infinity)) : [];
  if (datees.length) trouvees = datees;
  return { marque, voitures: trouvees.map((t) => t.v).sort((a, b) => b.debut - a.debut) };
}

/** Codes de châssis entre parenthèses : « Série 3 (F30) » donne f30, « Classe A (Type 176) » donne 176. */
const codes = (nom: string) => [...nom.matchAll(/\(([^)]*)\)/g)].flatMap((x) => mots(x[1])).filter((x) => /^([a-z]\d{1,3}|\d{3})$/.test(x));
/** « W176 » ou « type 176 », mais pas « 176 ch ». */
const contientCode = (q: string[], code: string) =>
  q.some((x, i) => (/^\d/.test(code) ? x.replace(/^[a-z]/, '') === code && (x !== code || q[i - 1] === 'type') : x === code));

/** Le titre d'une vidéo parle-t-il de cette voiture ? Une autre génération ou un autre châssis est refusé. */
export function titreDeVoiture(titre: string, v: Voiture, catalogue: Voiture[]) {
  const q = mots(titre);
  if (contientMarque(q, v.marque) && codes(v.nom).some((c) => contientCode(q, c))) return true;
  const { voitures } = chercherCatalogue(titre, catalogue);
  return voitures.some((x) => x.lien === v.lien) && !voitures.some((x) => codes(x.nom).some((c) => contientCode(q, c)));
}

/** Le titre peut-il aussi parler d'une autre génération ? Vrai pour « Peugeot 308 » sur la fiche de la 308 II. */
export function generationAVerifier(titre: string, v: Voiture, catalogue: Voiture[]) {
  if (codes(v.nom).some((c) => contientCode(mots(titre), c))) return false;
  const generation = (x: Voiture) => decouper(x.nom).generation ?? codes(x.nom).join();
  return chercherCatalogue(titre, catalogue).voitures.some((x) => generation(x) !== generation(v));
}

/** Nom à chercher : le code du châssis reste, « (depuis 2023) » ou « - Nissan Townstar » partent. */
export const nomCherche = (v: Voiture) =>
  `${v.marque} ${v.nom.split(' - ')[0].replace(/\(([^)]*)\)/g, (x, dedans: string) => (codes(x).length ? dedans : ''))}`.replace(/\s+/g, ' ').trim();

/** « /voitures/peugeot-308-ii » donne « peugeot-308-ii ». */
export const slugVoiture = (v: Voiture) => v.lien.split('/').at(-1)!;

export const lienVoiture = (v: Voiture) => ({ titre: `${v.marque} ${v.nom}`, url: v.lien, note: periode(v) });
export const lienMarque = (marque: string) => ({ titre: `Tous les modèles ${marque}`, url: `/marques/${slug(marque)}` });
