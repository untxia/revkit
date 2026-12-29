import { periode, slug, type Vehicule } from '../recherche';
import { ROMAINS, estVide, mots, proche } from './texte';
import { IDS_THEMES, theme } from './themes';

export type Voiture = Pick<Vehicule, 'marque' | 'nom' | 'lien' | 'debut' | 'fin'>;
export type Trouvees = { marque?: string; voitures: Voiture[] };

/** Noms de voitures qui sont aussi des mots courants : la marque ou la génération doit les confirmer. */
const COURANTS = new Set(['espace', 'express', 'premier', 'master', 'wind', 'spider', 'nova', 'fox', 'classe', 'serie', 'type', 'grand', 'model', 'sport', 'break', 'coupe', 'cabriolet', 'pick', 'turbo', 'hybride', 'electrique', 'cross', 'plus', 'mini', 'smart', 'one', 'up', 'expert', 'partner', 'combi', 'transporter', 'city', 'note', 'leaf', 'ka', 'ds', 'cc', 'lt', 'go', 'van', 'defender', 'discovery', 'focus', 'fusion', 'galaxy', 'galaxie', 'mustang', 'vision', 'premium', 'standard']);
const DU_SUJET = new Set(IDS_THEMES.flatMap((t) => theme(t).mots.flatMap(mots)));
const chiffre = (m: string) => ROMAINS[m] ?? m;
const annee = (m: string) => /^(19[5-9]|20[0-3])\d$/.test(m);
const UNITES = ['ch', 'cv', 'chevaux', 'km', 'litre', 'l', 'mm', 'cm', 'euro'];

/** « Golf VI » donne [golf] et 6 ; « 308 II » donne [308] et 2 ; la parenthèse est ignorée. */
function decouper(nom: string) {
  const m = mots(nom.replace(/\(.*?\)/g, ' '));
  const generation = m.length > 1 ? ROMAINS[m.at(-1)!] : undefined;
  return { base: generation ? m.slice(0, -1) : m, generation };
}

const nomsDeMarque = (marque: string) => (marque === 'Volkswagen' ? ['vw', 'volkswagen'] : marque === 'Mercedes-Benz' ? ['mercedes'] : [mots(marque)[0]]);

/** Cherche une voiture du catalogue complet dans une question. Sans marque, un nom court ou courant ne suffit pas. */
export function chercherCatalogue(question: string, catalogue: Voiture[]): Trouvees {
  const q = mots(question.replace(/\b([a-z]{4,})(\d)\b/gi, '$1 $2'));
  const marques = [...new Set(catalogue.map((v) => v.marque))].filter((m) => {
    const entier = mots(m);
    return nomsDeMarque(m).some((n) => q.some((x, i) => (n.length < 5 ? x === n : proche(x, n)) && (entier.length < 2 || m === 'Mercedes-Benz' || entier.every((e, j) => q[i + j] === e))));
  });
  const marque = marques.length === 1 ? marques[0] : undefined;

  let meilleur = 0;
  let trouvees: { v: Voiture; generation?: string; suivant?: string }[] = [];
  for (const v of marques.length ? catalogue.filter((x) => marques.includes(x.marque)) : catalogue) {
    const { base, generation } = decouper(v.nom);
    if (!base.length) continue;
    const i = q.findIndex((_, k) => base.every((b, j) => q[k + j] === b || (b.length > 5 && proche(q[k + j] ?? '', b))));
    if (i < 0) continue;
    const suivant = q[i + base.length] && chiffre(q[i + base.length]);
    if (base.length === 1) {
      const [b] = base;
      // « 2008 » est une année sauf juste après la marque ; « 110 ch » est une puissance.
      const apresMarque = marques.some((m) => nomsDeMarque(m).includes(q[i - 1]));
      if (/^\d+$/.test(b) && ((annee(b) && !apresMarque) || UNITES.includes(q[i + 1]))) continue;
      const sur = b.length >= 4 && !COURANTS.has(b) && !DU_SUJET.has(b) && !estVide(b);
      if (!marques.length && !sur && !(/^\d{3}$/.test(b) && v.marque === 'Peugeot') && !(b.length >= 4 && generation && suivant === generation)) continue;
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

export const lienVoiture = (v: Voiture) => ({ titre: `${v.marque} ${v.nom}`, url: v.lien, note: periode(v) });
export const lienMarque = (marque: string) => ({ titre: `Tous les modèles ${marque}`, url: `/marques/${slug(marque)}` });
