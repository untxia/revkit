import type { CollectionEntry } from 'astro:content';
import { estVide, mots, proche } from './texte';
import { IDS_THEMES, theme, type IdTheme } from './themes';

export type Modele = CollectionEntry<'modeles'>['data'] & { slug: string };
/** Mots appris des visiteurs, assez confirmés pour être utilisés : mot → thème. */
export type Appris = ReadonlyMap<string, IdTheme>;

const ROMAINS: Record<string, string> = { i: '1', ii: '2', iii: '3', iv: '4', v: '5', vi: '6', vii: '7', viii: '8', ix: '9' };
const chiffre = (m: string) => ROMAINS[m] ?? (/^\d$/.test(m) ? m : undefined);

const EXPRESSIONS = IDS_THEMES.flatMap((id) => theme(id).mots.map((e) => ({ id, mots: mots(e).filter((m) => !['de', 'a', 'd'].includes(m)) })));

export type Compris = {
  modele?: Modele;
  /** Modèles possibles quand seule la marque est donnée. */
  candidats: Modele[];
  /** Génération demandée que RevKit n'a pas, par exemple Clio 4. */
  autreGeneration?: string;
  annee?: number;
  /** Moteurs correspondants ; vide si rien n'est précisé. */
  moteurs: string[];
  themes: IdTheme[];
  /** Thèmes possibles, à proposer quand aucun n'est sûr. */
  pistes: IdTheme[];
  /** Mots appris qui ont servi, pour les corriger si la réponse déçoit. */
  viaAppris: string[];
  inconnus: string[];
};

function trouverMoteurs(m: Modele, q: string[]) {
  let reste = m.moteurs;
  let precise = false;
  const garder = (test: (x: Modele['moteurs'][number]) => boolean) => {
    const g = reste.filter(test);
    if (g.length) { reste = g; precise = true; }
    return g.length > 0;
  };
  const utilises = new Set<string>();
  const famille = (nom: string) => mots(nom).filter((x) => /^[a-z]{3,}$/.test(x) && !['blue', 'edc', 'stepway', 'kwh', 'gpl'].includes(x));
  const parFamille = garder((x) => famille(x.nom).some((f) => [f, f.replace(/^etsi$/, 'tsi')].some((a) => q.includes(a) && utilises.add(a))));
  garder((x) => q.some((t, i) => (t === `${x.puissanceCh}ch` || (t === String(x.puissanceCh) && (parFamille || ['ch', 'cv', 'chevaux'].includes(q[i + 1])))) && !!utilises.add(t)));
  const energies: Record<string, string[]> = { Essence: ['essence'], Diesel: ['diesel', 'gazole'], GPL: ['gpl'], Hybride: ['hybride'], 'Hybride rechargeable': ['hybride', 'rechargeable'], Électrique: ['electrique', 'e208'] };
  garder((x) => energies[x.energie].some((e) => q.includes(e) && !!utilises.add(e)));
  for (const t of ['ch', 'cv']) utilises.add(t);
  return { ids: precise ? reste.map((x) => x.id) : [], utilises };
}

export function comprendre(question: string, modeles: Modele[], appris: Appris = new Map()): Compris {
  // « clio5 » et « e-208 » s'écrivent de plusieurs façons.
  const q = mots(question.replace(/\be[\s-]?208\b/gi, '208 e208').replace(/\b(clio|golf|sandero)(\d)\b/gi, '$1 $2'));
  const pris = new Set<number>();
  const r: Compris = { candidats: [], moteurs: [], themes: [], pistes: [], viaAppris: [], inconnus: [] };

  // Voiture
  for (const m of modeles) {
    const nom = mots(m.modele)[0];
    const i = q.findIndex((x) => proche(x, nom));
    if (i < 0) continue;
    pris.add(i);
    r.modele = m;
    const demandee = q[i + 1] && chiffre(q[i + 1]);
    if (demandee) {
      pris.add(i + 1);
      if (demandee !== chiffre(mots(m.generation)[0])) r.autreGeneration = `${m.modele} ${demandee}`;
    }
    break;
  }
  q.forEach((x, i) => {
    const deLaMarque = modeles.filter((m) => proche(x, mots(m.marque)[0]) || (x === 'vw' && m.marque === 'Volkswagen'));
    if (deLaMarque.length) { pris.add(i); if (!r.modele) r.candidats = deLaMarque; }
    if (/^(19[89]|20[0-3])\d$/.test(x)) { pris.add(i); r.annee = Number(x); }
  });
  if (r.modele) {
    const { ids, utilises } = trouverMoteurs(r.modele, q);
    r.moteurs = ids;
    q.forEach((x, i) => { if (utilises.has(x) || /^\d+$/.test(x)) pris.add(i); });
  }

  // Sujet : chaque expression entièrement présente, puis on écarte celles contenues dans une plus longue.
  const libres = q.map((mot, i) => ({ mot, i })).filter(({ i }) => !pris.has(i));
  const complets: { id: IdTheme; ou: Set<number> }[] = [];
  const partiels = new Map<IdTheme, number>();
  for (const e of EXPRESSIONS) {
    const ou = e.mots.map((m) => libres.find((l) => proche(l.mot, m))?.i);
    const trouves = ou.filter((i): i is number => i !== undefined);
    // Une piste demande un mot exact : « pomme » n'est pas « pompe à eau ».
    const exacts = trouves.filter((i) => e.mots.includes(q[i]) && !estVide(q[i]));
    if (trouves.length === e.mots.length) complets.push({ id: e.id, ou: new Set(trouves) });
    else if (exacts.length) partiels.set(e.id, Math.max(partiels.get(e.id) ?? 0, exacts.length / e.mots.length));
  }
  const gardes = complets.filter((a) => !complets.some((b) => b.ou.size > a.ou.size && [...a.ou].every((i) => b.ou.has(i))));
  r.themes = [...new Set(gardes.map((g) => g.id))];
  const expliques = new Set(gardes.flatMap((g) => [...g.ou]));
  const restants = libres.filter(({ mot, i }) => !expliques.has(i) && !estVide(mot) && !/^\d+$/.test(mot));

  if (!r.themes.length)
    for (const { mot } of restants) {
      const t = appris.get(mot);
      if (t) { r.themes = [...new Set([...r.themes, t])]; r.viaAppris.push(mot); }
    }
  // Une salutation ou « pièce » ne compte que si rien de plus précis n'est demandé.
  const rang = (id: IdTheme) => (id === 'bonjour' || id === 'merci' ? 0 : id === 'reference' || id === 'moteurs' ? 1 : 2);
  const haut = Math.max(0, ...r.themes.map(rang));
  const reference = r.themes.includes('reference');
  r.themes = r.themes.filter((t) => rang(t) === haut);
  if (reference && !r.themes.includes('reference')) r.themes.push('reference');
  if (!r.themes.length) r.pistes = [...partiels].sort((a, b) => b[1] - a[1]).map(([id]) => id).slice(0, 6);
  r.inconnus = restants.map((x) => x.mot).filter((m) => !r.viaAppris.includes(m));
  return r;
}
