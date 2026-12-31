/** Relie une vidéo à une voiture d'après son titre. Dans le doute, elle n'est pas reliée : mieux vaut pas de vidéo qu'un tuto pour une autre génération. */
import { lireTache, type IdTache } from './atelier';
import { GENERATIONS } from './generations';
import { slug } from './recherche';

export type Voiture = { slug: string; marque: string; nom: string; debut: number; fin?: number; version?: boolean };
export type Video = { youtube: string; titre: string; annee: number; chaine: string };
export type Genre = 'essai' | 'crash' | IdTache;
type Fiche = Voiture & { bases: string[][]; plus: string[]; gen?: number; codes: string[]; numeros?: number[]; flou?: boolean; tousCodes: string[] };

const ROMAINS = ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];
/** « Clio5 », « C3 » et « 320d » s'écrivent « clio 5 », « c 3 » et « 320 d », dans les titres comme dans les noms. */
export const mots = (s: string) => slug(s.replace(/\b\d[.,]\d(?!\d)(?: ?[il]\b|L\b)?/g, ' ').replaceAll('+', ' plus ')).replace(/([a-z])(?=\d)|(\d)(?=[a-z])/g, '$1$2-').split('-').filter(Boolean);
const ALIAS: Record<string, string[]> = { volkswagen: ['vw'], 'mercedes-benz': ['mercedes'], 'ds': ['citroen ds'], 'land-rover': ['range rover'], chevrolet: ['chevy'] };
/** Modèles assez connus pour se passer de la marque. */
const SEULS = new Set('clio megane twingo captur scenic kangoo sandero duster jogger logan golf tiguan touran passat scirocco fiesta mondeo qashqai yaris corolla corsa astra insignia zafira picanto sportage tucson berlingo saxo xsara xantia octavia fabia ibiza'.split(' '));
const DERIVES = new Set('grand cross aircross aicross picasso plus sportsvan cactus allroad x l spacetourer pluriel stepway sportback vario'.split(' '));
const UNITES = new Set('ch cv chevaux hp km kms kmh kw kwh portes porte places place cylindres cylindre ans an mois jours raisons points choses roues litres euros l nm h min voitures modeles'.split(' '));
/** Une fiche, mais le nom a servi ensuite à une autre génération que nous n'avons pas : un titre récent sans année, code ni numéro ne dit pas laquelle. */
const REPRIS = new Set(['audi s 1', 'audi s 3', 'audi s 5', 'audi s 6', 'chevrolet captiva', 'chevrolet tahoe', 'chevrolet trailblazer', 'citroen c 4 picasso', 'daihatsu copen', 'daihatsu sirion', 'daihatsu terios', 'ds 3', 'ds 4', 'ds ds 3', 'ds ds 4', 'fiat 124 spider', 'fiat scudo', 'fiat ulysse', 'ford capri', 'ford courier', 'ford transit', 'honda insight', 'honda legend', 'hyundai accent', 'hyundai i 10', 'hyundai i 20', 'hyundai ioniq', 'hyundai tucson', 'jeep cherokee', 'jeep grand cherokee', 'kia carnival', 'kia cerato', 'kia optima', 'kia rio', 'maserati quattroporte', 'mercedes-benz sprinter', 'mercedes-benz vito', 'mitsubishi asx', 'mitsubishi colt', 'mitsubishi outlander', 'mitsubishi pajero', 'nissan interstar', 'nissan maxima', 'nissan murano', 'nissan patrol', 'nissan x trail', 'opel frontera', 'opel vivaro', 'opel zafira', 'peugeot boxer', 'peugeot partner', 'renault 4', 'renault 5', 'seat leon', 'ssangyong korando', 'ssangyong rexton', 'suzuki grand vitara', 'suzuki jimny', 'toyota prius', 'toyota urban cruiser', 'volkswagen beetle', 'volkswagen caravelle', 'volkswagen crafter', 'volkswagen jetta', 'volkswagen multivan', 'volkswagen scirocco', 'volkswagen sharan', 'volkswagen tiguan', 'volkswagen touareg', 'volvo s 40', 'volvo s 60', 'volvo v 40', 'volvo v 60', 'volvo v 70', 'volvo xc 70', 'volvo xc 90']);
/** Finitions collées au chiffre d'une génération : « Clio 2RS ». Un autre collage est un code (« A6 4F ») ou une transmission (« 4Motion »). */
const COLLES_PERMIS = new Set('e eme ieme r rs gt gti gtd gte st tdi dci hdi tce bluehdi phase ph estate break sw'.split(' '));
/** Finitions qui portent le nom d'une version : une « Clio RS Line » n'est pas une Clio RS. */
const FINITIONS = /\b(?:RS|R|S|N|M|GT|ST|AMG|FR)[ -]?Line\b|\b(?:Pack M|M[ -]?Sport|Pack Sport)\b/gi;
const suite = (t: string[], m: string[]) => { const l: number[] = []; for (let i = 0; i + m.length <= t.length; i++) if (m.every((x, k) => t[i + k] === x)) l.push(i); return l; };

const ORDINAUX = ['', 'premiere', 'deuxieme', 'troisieme', 'quatrieme', 'cinquieme', 'sixieme', 'septieme', 'huitieme'];
/** « Passat B5 », « Corsa D » : la génération est dans le nom, les titres donnent parfois le nom seul avec un autre code. */
const CODE_AU_NOM = /^(Passat|Transporter|Corolla|Corsa|Astra|Vectra|Insignia|Mokka|Meriva) ([A-Z]\d*)$/;

function decrire(v: Voiture): Fiche {
  const codes = [...v.nom.matchAll(/\(([^)]*)\)/g)].flatMap((m) => m[1].match(/\b[A-Z]{1,2}\d{1,3}\b|\b\d{3}\b/g) ?? []).map((c) => mots(c).join(' '));
  const tous = v.nom.replace(/\(.*?\)/g, ' ').split(' - ')[0].trim().split(/\s+/), r = tous.findIndex((x, i) => i > 0 && tous[i - 1] !== 'Classe' && /^[IVX]+$/.test(x) && ROMAINS.includes(x.toLowerCase()));
  let avant = r > 0 ? tous.slice(0, r) : tous, plus = r > 0 ? mots(tous.slice(r + 1).join(' ')) : [];
  if (r < 0 && v.version && avant.length > 1) { plus = mots(avant.slice(1).join(' ')); avant = avant.slice(0, 1); }
  const bases = avant.join(' ').split(' et ').map(mots);
  if (slug(v.marque) === 'mercedes-benz' && bases[0][0] === 'classe' && bases[0].slice(1).join('').length > 2) bases.push(bases[0].slice(1));
  const nomCode = CODE_AU_NOM.exec(avant.join(' '));
  if (nomCode) { bases.push(mots(nomCode[1])); if (nomCode[2].length > 1) codes.push(mots(nomCode[2]).join(' ')); if (/^T\d$/.test(nomCode[2])) bases.push(mots(nomCode[2])); }
  const table = v.version ? undefined : bases.map((b) => GENERATIONS[[slug(v.marque), ...(slug(v.marque) === b.join('-') ? [] : b)].join(' ')]).find(Boolean), connus = Object.entries(table ?? {}).filter(([c]) => c !== 'sansNumero');
  const siens = connus.filter(([, a]) => Math.abs(a - v.debut) < 3).map(([c]) => c), numerotee = connus.some(([c]) => /^\d$/.test(c));
  codes.push(...siens.filter((c) => !/^\d$/.test(c) && !codes.includes(c)));
  const ordinal = ORDINAUX.indexOf(slug(v.nom.match(/\((\S+) génération\)/)?.[1] ?? '-'));
  return { ...v, bases, plus, codes, tousCodes: connus.map(([c]) => c).filter((c) => !/^\d$/.test(c)), flou: !!table && 'sansNumero' in table, ...(numerotee && { numeros: siens.filter((c) => /^\d$/.test(c)).map(Number) }), gen: r > 0 ? ROMAINS.indexOf(tous[r].toLowerCase()) : ordinal > 0 ? ordinal : undefined };
}

const ESSAI = /\bessai|\btest\b|au volant|prise en main|\bavis\b|on a (teste|conduit|essaye)|\breview\b|que vaut|faut il (l )?acheter/;
const PAS_ESSAI = /podcast|valise|injecteur|\bdebit\b|\bcapteurs?\b|\bpanne\b|alternateur|\bconcept\b|drag race|\bt ?16\b|\bmaxi\b(?! plaisir)|groupe b\b|\bgr a|\bf2\b|\br2\b|rallye team|premiers? tours|lit de cabine|carly|\bobd|diagnos|chrono|reste de l actu|\blive\b|en direct|teaser|concours|miniature|jouet|gonflage|pneus?\b|accident|simulat|forza|gran turismo|camera|dashcam|siege|casque|tuto|comment (changer|remplacer|demonter)|compar|\bvs\b|versus|\bmatch\b|\bduel\b|\bface\b/;
const ATELIER = /\b(changer|changement|remplac\w+|comment|tuto\w*|demont\w+|depose\w*|poser?|installer|vidange\w*|repar\w+|nettoy\w+|purg\w+)\b/;
const PAS_ATELIER = /tou[ts] (les )?vehicule|\bpile\b|remise a zero|reinitialis|\bessai|\bavis\b|\bcote\b|fiabilite|change de|change tout/;
const VIEUX = /occasion|collection|youngtimer|ancienne|fiabilit|retro|classic|histoire|mythique|culte|\bans apres/;

/** Pièces des chaînes d'atelier que l'assistant ne connaît pas sous ce nom. */
const PIECES: [RegExp, IdTache][] = [[/barre stabilisatrice|biellette/, 'direction'], [/jambes? de force|silent ?bloc|\btriangles?\b/, 'suspension'], [/bobines? d allumage|tete d allumeur|bougies? de prechauffage/, 'bougies'], [/poly ?v\b/, 'courroie-accessoires'], [/verins? de (coffre|hayon|capot)/, 'carrosserie']];

/** Titres en anglais d'Euro NCAP et de Wikimedia Commons, remis comme les écrit le catalogue. */
export const enFrancais = (s: string) => s.replace(/\b([A-Z])-(Class|Klasse)\b/gi, 'Classe $1').replace(/\b(\d)[- ](Series|er)\b/gi, 'Série $1').replace(/\bSeries (\d)\b/gi, 'Série $1').replace(/\bMk\.? ?(?=\d|[IVX]+\b)/gi, '').replace(/\b\d[- ]?(T[üu]rer|doors?|dr)\b/gi, ' ');

/** Le genre d'une vidéo, d'après son titre. */
export function genre(titre: string): Genre | undefined {
  const t = slug(titre).replaceAll('-', ' ');
  if (/crash (and )?(safety )?tests?|crash ?test|euro ?ncap/.test(t)) return /podcast|reaction|top \d|\bvs\b|classement|pires|simulat/.test(t) ? undefined : 'crash';
  if (ATELIER.test(t) && !PAS_ATELIER.test(t)) { const id = PIECES.find(([r]) => r.test(t))?.[1] ?? lireTache(titre); if (id && (id !== 'vidange' || (/vidange|filtre a huile|huile moteur/.test(t) && !/direction|refroid|boite/.test(t))) && !(id === 'pneus' && /cylindre|suralimentation|carburant|huile/.test(t))) return id; }
  return ESSAI.test(t) && !PAS_ESSAI.test(t) ? 'essai' : undefined;
}

export function relieur(voitures: Voiture[]) {
  const fiches = voitures.map(decrire), marques = Map.groupBy(fiches, (f) => slug(f.marque));
  const noms = [...marques].map(([m, fs]) => ({ m, fs, ecrits: [m.replaceAll('-', ' '), ...(ALIAS[m] ?? [])].map((x) => x.split(' ')) }));
  const connues = noms.filter((n) => n.fs.length > 7);

  return (titre: string, annee: number, genre: Genre): string[] => {
    titre = titre.replace(/\bMk\.? ?(?=\d|[IVX]+\b)/gi, '').replace(FINITIONS, ' ').replace(/\b(\d)(?:er|[eè]re)\b(?! g[ée]n)/gi, ' ');
    // Vendues sous la marque Renault hors d'Europe : la même voiture.
    if (/\b(duster|logan|sandero|dokker|lodgy)\b/i.test(titre)) titre = titre.replace(/\brenault\b/gi, 'Dacia');
    // Le premier Scénic s'appelait Mégane Scénic.
    titre = titre.replace(/m[ée]gane[ /-]+sc[ée]nic(?! ?[1-5IV])/gi, 'Scenic 1');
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
      if (sans && !(SEULS.has(b[0]) && (b.length === 1 || (b.length === 2 && /^[a-l]$/.test(b[1]))))) return false;
      if (b.join() === 'quattro' && !finMarque.has(i)) return false; // la transmission, pas la voiture de 1980
      const court = b.join('').length < 3 && !/[a-z]\d/.test(b.join('')), nombre = /^\d+$/.test(b.at(-1)!) && UNITES.has(t[i + b.length]);
      if (m === 'mercedes-benz' && !f.plus.length && b.length === 1 && b[0].length === 1 && /^\d/.test(t[i + 1] ?? '')) return false; // « Mercedes S 320 » n'est pas la S de 1926
      return !nombre && (!court || finMarque.has(i));
    }).map((i) => ({ f, i, n: b.length, cle: b.join(' ') }))));
    let garde = trouves.filter((a) => !trouves.some((b) => b.n > a.n && b.i <= a.i && b.i + b.n >= a.i + a.n));
    if (!garde.length && (m === 'bmw' || m === 'mercedes-benz')) garde = fs.filter((f) => !f.version && !/^M ?\d/.test(f.nom) && f.codes.some((c) => codeCite(t, c))).map((f) => ({ f, i: 0, n: 0, cle: 'code' }));
    // « VW T5 Transporter », « Mini Cooper (R50) » : deux noms, une seule voiture possible.
    if (new Set(garde.map((g) => g.cle)).size > 1) {
      const cles = [...new Set(garde.map((g) => g.cle))], partout = garde.filter((a) => cles.every((c) => garde.some((g) => g.f === a.f && g.cle === c))), parCode = garde.filter((g) => g.f.codes.some((c) => codeCite(t, c)));
      garde = partout.length ? partout : new Set(parCode.map((g) => g.cle)).size === 1 ? parCode : [];
    }
    if (!garde.length) return [];
    const { i, n } = garde[0], apres = t[i + n], fin = i + n;
    if (n && DERIVES.has(apres)) return [];

    let choix = [...new Set(garde.map((g) => g.f))];
    const versions = choix.filter((f) => f.plus.length && suite(t, f.plus).some((k) => !(/^[a-z]$/.test(f.plus.at(-1)!) && colles.has(k + f.plus.length)))), longue = Math.max(0, ...versions.map((f) => f.plus.length));
    choix = longue ? versions.filter((f) => f.plus.length === longue) : choix.filter((f) => !f.plus.length);
    // Un « C 63 AMG » seul candidat pour « Mercedes C W204 » : la Classe C se reconnaît à son code.
    if (!choix.length && (m === 'bmw' || m === 'mercedes-benz')) choix = fs.filter((f) => !f.version && !/^M ?\d/.test(f.nom) && f.codes.some((c) => codeCite(t, c)));
    if (!choix.length) return [];
    // « iX3 » n'est pas une iX, « 500e » n'est pas une 500.
    if (n && colles.has(fin) && (/^[exl]$/.test(apres ?? '') || (/^\d/.test(apres ?? '') && !choix.some((f) => f.gen)))) return [];
    // « Skyline R33 » n'est pas la R34.
    if (choix.every((f) => f.codes.length && !f.codes.some((c) => codeCite(t, c)) && f.codes.some((c) => { const [l, x] = c.split(' '); return x && t.some((y, k) => y === l && k + 1 !== i && /^\d{2,3}$/.test(t[k + 1] ?? '') && t[k + 1].length === x.length); }))) return [];
    const plusieurs = choix.length > 1;

    const codes = choix.filter((f) => f.codes.some((c) => codeCite(t, c)));
    // Un code connu, mais d'une génération que nous n'avons pas.
    if (!codes.length && choix.some((f) => f.tousCodes.some((c) => c.length > 2 && codeCite(t, c)))) return [];
    const colle = colles.has(fin + 1) && !COLLES_PERMIS.has(t[fin + 1]) && (ROMAINS.includes(apres) || /^\d$/.test(apres ?? ''));
    // « Audi A6 4F », « Golf 1K » : un code que nous ne connaissons pas.
    if (n && colle && !codes.length && /^\d$/.test(apres) && /^[a-km-z]$/.test(t[fin + 1]) && (plusieurs || choix[0].gen || choix[0].numeros)) return [];
    const g = colle ? undefined : ROMAINS.includes(apres) && apres ? ROMAINS.indexOf(apres) : /^([1-9]|10)$/.test(apres ?? '') && !UNITES.has(t[fin + 1]) ? Number(apres) : undefined;
    const ans = t.filter((x, k) => (k < i || k >= fin) && /^(19[3-9]\d|20[0-3]\d)$/.test(x)).map(Number);
    let sur = !plusieurs;
    if (codes.length) { choix = codes; sur = true; }
    else if (g && choix.some((f) => f.flou)) return [];
    else if (g && choix.some((f) => f.numeros)) { choix = choix.filter((f) => f.numeros?.includes(g)); sur = true; }
    else if (g && choix.some((f) => f.gen)) { choix = choix.filter((f) => f.gen === g); sur = true; }
    // Un essai peut dater du lancement, un an avant la sortie dans le catalogue.
    const dans = (f: Fiche, a: number) => a >= f.debut - 1 && a <= (f.fin ?? 2100) + 1;
    if (ans.length) {
      const exacts = choix.filter((f) => ans.some((a) => a >= f.debut && a <= (f.fin ?? 2100))), bons = exacts.length ? exacts : choix.filter((f) => ans.some((a) => dans(f, a)));
      if (!bons.length) return [];
      if (bons.length === 1) sur = true;
      choix = bons;
      // Un crash-test se fait à la sortie de la voiture.
      if (genre === 'crash') { const proche = Math.min(...bons.map((f) => Math.abs(f.debut - Math.max(...ans)))); if (proche > 3) return []; choix = bons.filter((f) => Math.abs(f.debut - Math.max(...ans)) === proche).slice(0, 1); sur = true; }
    }
    // Une vieille version dont le nom revient (« 911 Turbo ») : un essai récent parle sans doute de la nouvelle.
    if (!codes.length && !ans.length && !g && choix.every((f) => /\(|\b(19|20)\d\d\b/.test(f.nom) && f.fin && annee > f.fin + 2)) return [];
    if (!codes.length && !ans.length && !versions.length && choix.length === 1 && !plusieurs) {
      const [f] = choix, texte = slug(titre).replaceAll('-', ' ');
      // Une fiche longue (« Prius 2001-2015 ») couvre plusieurs générations, une tous les six ans environ ; Opel les écrit A, B, C.
      const numero = g ?? (m === 'opel' && /^[a-e]$/.test(apres ?? '') ? 'abcde'.indexOf(apres) + 1 : 0), couvertes = Math.max(1, Math.round(((f.fin ?? new Date().getFullYear()) - f.debut) / 6));
      if (numero > couvertes && !f.gen && !f.numeros) return [];
      if (!numero && f.fin && annee > f.fin + 1 && REPRIS.has(`${m} ${f.bases[0].join(' ')}`)) return [];
      if ((f.fin ?? 2100) < 2005 && /electri|\be tech|etech|hybrid/.test(texte)) return [];
      // La DS 3 de 2009 est rangée chez Citroën ; celle de 2018 s'appelait Crossback.
      if (!g && f.debut > 2016 && `${m} ${f.bases[0].join(' ')}` === 'ds 3' && !/crossback|e tense/.test(texte)) return [];
    }
    if (!sur && choix.some((f) => f.debut === annee + 1)) return [];
    choix = choix.filter((f) => annee >= f.debut - 1);
    // Certaines fiches s'arrêtent alors que le modèle continue : un hybride récent est la génération suivante.
    if (genre === 'essai' && !ans.length && !codes.length && /nouvea|nouvelle|hybrid|electri|e power|t gdi|phev|mhev/.test(slug(titre).replaceAll('-', ' '))) choix = choix.filter((f) => !f.fin || annee <= f.fin + 1);
    if (choix.length > 1 && genre === 'essai') {
      const recente = choix.reduce((a, b) => (b.debut > a.debut ? b : a));
      if (!sur && (annee - recente.debut > 3 || (recente.fin && annee > recente.fin) || VIEUX.test(slug(titre).replaceAll('-', ' ')))) return [];
      return [recente.slug];
    }
    return sur ? choix.map((f) => f.slug) : [];
  };
}
/** « C 220 » est un moteur, pas la Type 220. « w 204 » et « e 46 » ; un nombre seul (« 204 ») doit suivre une lettre de Mercedes. */
const codeCite = (t: string[], code: string) => { t = t.filter((x, k) => !(x === code && UNITES.has(t[k + 1]))); const c = code.split(' '); return c.length > 1 || /[a-z]/.test(code) ? suite(t, c).length > 0 : (t.includes('fiat') && t.includes(code)) || (c[0].endsWith('0') ? ['w', 'type'] : ['w', 'c', 's', 'x', 'a', 'v', 'type']).some((l) => suite(t, [l, c[0]]).length); };

export function relierVideos(voitures: Voiture[], videos: Video[]) {
  const relier = relieur(voitures);
  return videos.flatMap((video) => {
    const g = genre(video.titre);
    return g ? relier(g === 'crash' ? enFrancais(video.titre) : video.titre, video.annee, g).map((slug) => ({ slug, genre: g, video })) : [];
  });
}
