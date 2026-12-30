/** Relie une vidéo à une voiture d'après son titre. Dans le doute, elle n'est pas reliée : mieux vaut pas de vidéo qu'un tuto pour une autre génération. */
import { lireTache, type IdTache } from './atelier';
import { slug } from './recherche';

export type Voiture = { slug: string; marque: string; nom: string; debut: number; fin?: number; version?: boolean };
export type Video = { youtube: string; titre: string; annee: number; chaine: string };
export type Genre = 'essai' | 'crash' | IdTache;
type Fiche = Voiture & { bases: string[][]; plus: string[]; gen?: number; codes: string[] };

const ROMAINS = ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];
/** « Clio5 », « C3 » et « 320d » s'écrivent « clio 5 », « c 3 » et « 320 d », dans les titres comme dans les noms. */
export const mots = (s: string) => slug(s.replace(/\b\d[.,]\d\b/g, ' ').replaceAll('+', ' plus ')).replace(/([a-z])(?=\d)|(\d)(?=[a-z])/g, '$1$2-').split('-').filter(Boolean);
const ALIAS: Record<string, string[]> = { volkswagen: ['vw'], 'mercedes-benz': ['mercedes'], 'ds': ['citroen ds'], 'land-rover': ['range rover'], chevrolet: ['chevy'] };
/** Modèles assez connus pour se passer de la marque. */
const SEULS = new Set('clio megane twingo captur scenic kangoo sandero duster jogger logan golf tiguan touran passat scirocco fiesta mondeo qashqai yaris corolla corsa astra insignia zafira picanto sportage tucson berlingo saxo xsara xantia'.split(' '));
const DERIVES = new Set('cross aircross aicross picasso plus sportsvan cactus allroad x l spacetourer pluriel stepway sportback vario'.split(' '));
const UNITES = new Set('ch cv hp km kms kmh kw kwh portes porte places place cylindres cylindre ans an mois jours raisons points choses roues litres euros l nm h min voitures modeles'.split(' '));
const suite = (t: string[], m: string[]) => { const l: number[] = []; for (let i = 0; i + m.length <= t.length; i++) if (m.every((x, k) => t[i + k] === x)) l.push(i); return l; };

function decrire(v: Voiture): Fiche {
  const codes = [...v.nom.matchAll(/\(([^)]*)\)/g)].flatMap((m) => m[1].match(/\b[A-Z]{1,2}\d{1,3}\b|\b\d{3}\b/g) ?? []).map((c) => mots(c).join(' '));
  const tous = v.nom.replace(/\(.*?\)/g, ' ').split(' - ')[0].trim().split(/\s+/), r = tous.findIndex((x, i) => i > 0 && tous[i - 1] !== 'Classe' && /^[IVX]+$/.test(x) && ROMAINS.includes(x.toLowerCase()));
  let avant = r > 0 ? tous.slice(0, r) : tous, plus = r > 0 ? mots(tous.slice(r + 1).join(' ')) : [];
  if (r < 0 && v.version && avant.length > 1) { plus = mots(avant.slice(1).join(' ')); avant = avant.slice(0, 1); }
  const bases = avant.join(' ').split(' et ').map(mots);
  if (slug(v.marque) === 'mercedes-benz' && bases[0][0] === 'classe' && bases[0].slice(1).join('').length > 2) bases.push(bases[0].slice(1));
  return { ...v, bases, plus, codes, gen: r > 0 ? ROMAINS.indexOf(tous[r].toLowerCase()) : undefined };
}

const ESSAI = /\bessai|\btest\b|au volant|prise en main|\bavis\b|on a (teste|conduit|essaye)|\breview\b|que vaut|faut il (l )?acheter/;
const PAS_ESSAI = /podcast|\bconcept\b|drag race|\bt ?16\b|\bmaxi\b(?! plaisir)|groupe b\b|\bgr a|\bf2\b|\br2\b|rallye team|premiers? tours|lit de cabine|carly|\bobd|diagnos|chrono|reste de l actu|\blive\b|en direct|teaser|concours|miniature|jouet|gonflage|pneus?\b|accident|simulat|forza|gran turismo|camera|dashcam|siege|casque|tuto|comment (changer|remplacer|demonter)|compar|\bvs\b|versus|\bmatch\b|\bduel\b|\bface\b/;
const ATELIER = /\b(changer|changement|remplac\w+|comment|tuto\w*|demont\w+|depose\w*|poser?|installer|vidange\w*|repar\w+|nettoy\w+|purg\w+)\b/;
const PAS_ATELIER = /tou[ts] (les )?vehicule|\bpile\b|remise a zero|reinitialis|\bessai|\bavis\b|\bcote\b|fiabilite|change de|change tout/;
const VIEUX = /occasion|collection|youngtimer|ancienne|fiabilit|retro|classic|histoire|mythique|culte|\bans apres/;

/** Le genre d'une vidéo, d'après son titre. */
export function genre(titre: string): Genre | undefined {
  const t = slug(titre).replaceAll('-', ' ');
  if (/crash ?test|euro ?ncap/.test(t)) return 'crash';
  if (ATELIER.test(t) && !PAS_ATELIER.test(t)) { const id = lireTache(titre); if (id && (id !== 'vidange' || (/vidange|filtre a huile|huile moteur/.test(t) && !/direction|refroid|boite/.test(t))) && !(id === 'pneus' && /cylindre/.test(t))) return id; }
  return ESSAI.test(t) && !PAS_ESSAI.test(t) ? 'essai' : undefined;
}

export function relieur(voitures: Voiture[]) {
  const fiches = voitures.map(decrire), marques = Map.groupBy(fiches, (f) => slug(f.marque));
  const noms = [...marques].map(([m, fs]) => ({ m, fs, ecrits: [m.replaceAll('-', ' '), ...(ALIAS[m] ?? [])].map((x) => x.split(' ')) }));
  const connues = noms.filter((n) => n.fs.length > 7);

  return (titre: string, annee: number, genre: Genre): string[] => {
    const t = mots(titre), citees = connues.filter((n) => n.ecrits.some((e) => suite(t, e).length));
    let ici = citees.length ? citees : noms.filter((n) => n.m.length > 4 && n.ecrits.some((e) => suite(t, e).length));
    if (!ici.length && /^r \d/.test(t.join(' '))) ici = noms.filter((n) => n.m === 'renault');
    const sans = !ici.length;
    if (sans) ici = noms.filter((n) => n.fs.some((f) => f.bases.some((b) => b.length === 1 && SEULS.has(b[0]) && t.includes(b[0]))));
    if (ici.length !== 1) return [];
    const colles = new Set([...titre.matchAll(/([\p{L}]+)(?=\d)|(\d)(?=\p{L})/gu)].map((x) => mots(titre.slice(0, x.index! + x[0].length)).length));
    const { m, fs, ecrits } = ici[0], finMarque = new Set(ecrits.flatMap((e) => suite(t, e).map((i) => i + e.length)));
    if (m === 'renault') for (const i of suite(t, ['r'])) finMarque.add(i + 1);

    // Modèle : le nom le plus long l'emporte (« C3 Aircross » avant « C3 »).
    const trouves = fs.flatMap((f) => f.bases.flatMap((b) => suite(t, b).filter((i) => {
      if (sans && !(b.length === 1 && SEULS.has(b[0]))) return false;
      const court = b.join('').length < 3 && !/[a-z]\d/.test(b.join('')), nombre = /^\d+$/.test(b.at(-1)!) && UNITES.has(t[i + b.length]);
      return !nombre && (!court || finMarque.has(i));
    }).map((i) => ({ f, i, n: b.length, cle: b.join(' ') }))));
    let garde = trouves.filter((a) => !trouves.some((b) => b.n > a.n && b.i <= a.i && b.i + b.n >= a.i + a.n));
    if (!garde.length && (m === 'bmw' || m === 'mercedes-benz')) garde = fs.filter((f) => !f.version && !/^M ?\d/.test(f.nom) && f.codes.some((c) => codeCite(t, c))).map((f) => ({ f, i: 0, n: 0, cle: 'code' }));
    if (!garde.length || new Set(garde.map((g) => g.cle)).size > 1) return [];
    const { i, n } = garde[0], apres = t[i + n], fin = i + n;
    if (n && DERIVES.has(apres)) return [];

    let choix = [...new Set(garde.map((g) => g.f))];
    const versions = choix.filter((f) => f.plus.length && suite(t, f.plus).length), longue = Math.max(0, ...versions.map((f) => f.plus.length));
    choix = longue ? versions.filter((f) => f.plus.length === longue) : choix.filter((f) => !f.plus.length);
    // « iX3 » n'est pas une iX, « 500e » n'est pas une 500.
    if (n && colles.has(fin) && (/^[exl]$/.test(apres ?? '') || (/^\d/.test(apres ?? '') && !choix.some((f) => f.gen)))) return [];
    // « Skyline R33 » n'est pas la R34.
    if (choix.every((f) => f.codes.length && !f.codes.some((c) => codeCite(t, c)) && f.codes.some((c) => { const [l, x] = c.split(' '); return x && t.some((y, k) => y === l && k + 1 !== i && /^\d{2,3}$/.test(t[k + 1] ?? '') && t[k + 1].length === x.length); }))) return [];
    const plusieurs = choix.length > 1;

    const codes = choix.filter((f) => f.codes.some((c) => codeCite(t, c)));
    const g = ROMAINS.includes(apres) && apres ? ROMAINS.indexOf(apres) : /^([1-9]|10)$/.test(apres ?? '') && !UNITES.has(t[fin + 1]) ? Number(apres) : undefined;
    const ans = t.filter((x, k) => (k < i || k >= fin) && /^(19[3-9]\d|20[0-3]\d)$/.test(x)).map(Number);
    let sur = !plusieurs;
    if (codes.length) { choix = codes; sur = true; }
    else if (g && choix.some((f) => f.gen)) { choix = choix.filter((f) => f.gen === g); sur = true; }
    // Un essai peut dater du lancement, un an avant la sortie dans le catalogue.
    const dans = (f: Fiche, a: number) => a >= f.debut - 1 && a <= (f.fin ?? 2100) + 1;
    if (ans.length) {
      const exacts = choix.filter((f) => ans.some((a) => a >= f.debut && a <= (f.fin ?? 2100))), bons = exacts.length ? exacts : choix.filter((f) => ans.some((a) => dans(f, a)));
      if (!bons.length) return [];
      if (bons.length === 1) sur = true;
      choix = bons;
    }
    // Une vieille version dont le nom revient (« 911 Turbo ») : un essai récent parle sans doute de la nouvelle.
    if (!codes.length && !ans.length && !g && choix.every((f) => /\(|\b(19|20)\d\d\b/.test(f.nom) && f.fin && annee > f.fin + 2)) return [];
    if (!sur && choix.some((f) => f.debut === annee + 1)) return [];
    choix = choix.filter((f) => annee >= f.debut - 1);
    if (choix.length > 1 && genre === 'essai') {
      const recente = choix.reduce((a, b) => (b.debut > a.debut ? b : a));
      if (!sur && (annee - recente.debut > 3 || (recente.fin && annee > recente.fin) || VIEUX.test(slug(titre).replaceAll('-', ' ')))) return [];
      return [recente.slug];
    }
    return sur ? choix.map((f) => f.slug) : [];
  };
}
/** « w 204 » et « e 46 » ; un nombre seul (« 204 ») doit suivre une lettre de Mercedes. */
const codeCite = (t: string[], code: string) => { const c = code.split(' '); return c.length > 1 ? suite(t, c).length > 0 : ['w', 'c', 's', 'x', 'a', 'v', 'type'].some((l) => suite(t, [l, c[0]]).length); };

export function relierVideos(voitures: Voiture[], videos: Video[]) {
  const relier = relieur(voitures);
  return videos.flatMap((video) => {
    const g = genre(video.titre);
    return g ? relier(video.titre, video.annee, g).map((slug) => ({ slug, genre: g, video })) : [];
  });
}
