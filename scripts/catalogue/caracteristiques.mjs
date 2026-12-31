/**
 * Écrit src/caracteristiques.json : taille, poids, pneus, phares et détail des moteurs de chaque voiture.
 * Sources : encadré et texte de l'article Wikipédia (CC BY-SA), fichiers officiels 2012-2015 et ADEME (Licence Ouverte).
 * Une valeur illisible ou invraisemblable est laissée vide. Usage : node scripts/catalogue/caracteristiques.mjs
 * Téléchargements gardés dans .cache/catalogue/caracteristiques : supprimer ce dossier pour rafraîchir.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const CACHE = process.env.CACHE_CARACTERISTIQUES ?? '.cache/catalogue/caracteristiques';
const AGENT = { 'user-agent': 'vehicle-catalogue-script/1.0' };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const lireJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
fs.mkdirSync(CACHE, { recursive: true });

// Voitures : le catalogue, et les fiches faites à la main (dont l'article Wikipédia est nommé ici).
const A_LA_MAIN = { 'renault-clio-5': 'Renault Clio V', 'peugeot-208-2': 'Peugeot 208 II', 'volkswagen-golf-8': 'Volkswagen Golf VIII', 'dacia-sandero-3': 'Dacia Sandero III' };
const voitures = fs.readdirSync('src/catalogue').flatMap((f) => { const c = lireJson(`src/catalogue/${f}`); return c.modeles.map((m) => ({ ...m, marque: c.marque })); });
for (const [slug, wikipedia] of Object.entries(A_LA_MAIN)) {
  const m = lireJson(`src/content/modeles/${slug}.json`);
  voitures.push({ ...m, slug, wikipedia, nom: `${m.modele} ${m.generation.split(',')[0]}` });
}

// ---- Téléchargements
async function wikipedia() {
  const f = `${CACHE}/wiki.json`;
  // Seuls les articles nouveaux sont téléchargés ; un article introuvable reste noté vide.
  const textes = fs.existsSync(f) ? lireJson(f) : {};
  const titres = [...new Set(voitures.map((v) => v.wikipedia).filter((t) => t && !t.startsWith('en:')))].filter((t) => !(t in textes));
  for (let i = 0; i < titres.length; i += 50) {
    const lot = titres.slice(i, i + 50);
    const body = new URLSearchParams({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', format: 'json', formatversion: '2', redirects: '1', titles: lot.join('|') });
    let j;
    for (let essai = 0; ; essai++) {
      const r = await fetch('https://fr.wikipedia.org/w/api.php', { method: 'POST', body, headers: AGENT });
      if (r.ok && !(j = await r.json()).error) break;
      if (essai === 8) throw new Error(`Wikipédia ${r.status}`);
      await pause((Number(r.headers.get('retry-after')) || 5) * 1000);
    }
    const pages = new Map(j.query.pages.map((p) => [p.title, p.revisions?.[0].slots.main.content]));
    const suite = new Map([...(j.query.normalized ?? []), ...(j.query.redirects ?? [])].map((x) => [x.from, x.to]));
    for (const t of lot) { let y = t; while (suite.has(y)) y = suite.get(y); textes[t] = pages.get(y) ?? ''; }
    await pause(1000);
  }
  fs.writeFileSync(f, JSON.stringify(textes));
  return textes;
}
async function telecharger(url, f) {
  if (fs.existsSync(f)) return;
  const r = await fetch(url, { headers: AGENT });
  if (!r.ok) throw new Error(`${url} : ${r.status}`);
  fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
}

// ---- Lecture de l'encadré Wikipédia
function encadre(texte) {
  const debut = texte.search(/\{\{\s*Infobox/i);
  if (debut < 0) return {};
  let p = 0, champ = '', fin = debut;
  const champs = [];
  for (let i = debut; i < texte.length; i++) {
    const deux = texte.slice(i, i + 2);
    if (deux === '{{' || deux === '[[') { p++; champ += deux; i++; continue; }
    if (deux === '}}' || deux === ']]') { p--; if (!p) { fin = i; break; } champ += deux; i++; continue; }
    if (texte[i] === '|' && p === 1) { champs.push(champ); champ = ''; } else champ += texte[i];
  }
  if (fin === debut) return {};
  champs.push(champ);
  return Object.fromEntries(champs.slice(1).map((c) => { const i = c.indexOf('='); return i < 0 ? ['', ''] : [c.slice(0, i).trim().toLowerCase(), c.slice(i + 1)]; }));
}
function propre(s) {
  let t = s.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/gi, '').replace(/\[\[(?:Fichier|File|Image):[^\]]*\]\]/gi, '').replace(/&nbsp;| |&thinsp;/g, ' ');
  for (let i = 0; i < 4; i++)
    t = t.replace(/\{\{([^{}]*)\}\}/g, (_, c) => {
      const [nom, ...a] = c.split('|').map((x) => x.trim());
      const libres = a.filter((x) => !/^\w+\s*=/.test(x));
      if (/^formatnum:/i.test(nom)) return nom.slice(10);
      if (/^(unité|unite|nombre|nb|heure|tmp)$/i.test(nom)) return libres.join(' ').replace(/ ([23])$/, (_, n) => (n === '2' ? '²' : '³'));
      if (/^(nobr|nowrap|date|date-|lang|langue|citation|abréviation|abréviation discrète|abr)$/i.test(nom)) return /^lang/i.test(nom) ? (libres[1] ?? '') : /^date/i.test(nom) ? libres.join(' ') : (libres[0] ?? '');
      return /^[IVX]+$/.test(nom) ? nom : '';
    });
  return t.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\[https?:\S+ ?([^\]]*)\]/g, '$1').replace(/'{2,}/g, '')
    .replace(/<\s*\/?\s*br\s*\/?\s*>/gi, '\n').replace(/<[^>]*>/g, '').replace(/&[a-z]+;/g, ' ');
}
const lignes = (s) => propre(s ?? '').split('\n').map((l) => l.replace(/^[\s*:;,•-]+|[\s,;]+$/g, '').replace(/\s+/g, ' ')).filter((l) => l && !/^[?.…\-–()]*$/.test(l) && !/[{}[\]|]/.test(l));
const texteCourt = (s, max = 160) => { const t = lignes(s).join(' ; ').replace(/ : ; /g, ' : ').replace(/:\s*;/g, ':'); return t && t.length <= max ? t : undefined; };
const nombres = (s) => [...propre(s ?? '').replace(/(\d)[\s.](?=\d{3}(?!\d))/g, '$1').matchAll(/\d+(?:[.,]\d+)?/g)].map((m) => Number(m[0].replace(',', '.')));
/** « 4156 (2017) » : une année n'est pas une mesure, sauf si c'est le seul nombre. */
const sansAnnees = (n) => { const r = n.filter((x) => !(Number.isInteger(x) && x >= 1985 && x <= 2035)); return r.length ? r : n; };
/** [min, max] des valeurs plausibles, ou rien si une valeur sort des bornes. */
function bornes(s, min, max) {
  const n = sansAnnees(nombres(s));
  return n.length && n.length <= 12 && n.every((x) => x >= min && x <= max) ? [Math.min(...n), Math.max(...n)] : undefined;
}
/** Millimètres ; certains articles écrivent « 4,11 m », ou répètent le nom de la voiture (« 3008 »). */
function mm(s, min, max, nom) {
  const n = nombres(s).filter((x) => !nom.split(' ').includes(String(x))).map((x) => (x < 10 && !Number.isInteger(x) ? Math.round(x * 1000) : x)).filter((x) => x >= min && x <= max);
  const m = sansAnnees(n);
  return m.length ? [Math.min(...m), Math.max(...m)] : undefined;
}
const PNEU = /(?<!\d)([12345]\d5)\s*\/\s*([2-9][05])\s*(?:Z?R|-)\s*(1[2-9]|2[0-4])(?!\d)/g;
const pneus = (t) => [...new Set([...propre(t).matchAll(PNEU)].map((m) => `${m[1]}/${m[2]} R${m[3]}`))].slice(0, 8);
function phares(t) {
  const corps = propre(t.slice(Math.max(0, t.indexOf('\n}}')))).replace(/\n+/g, '\n');
  return corps.split(/(?<=[.!?])\s+|\n/).map((s) => s.trim())
    .filter((s) => /\b(phares?|projecteurs?|optiques?|feux de jour|feux avant)\b/i.test(s) && /\b(LED|DEL|xénon|halogènes?|laser|matriciel\w*|diodes?|escamotables)\b/i.test(s) && s.length > 30 && s.length < 280 && /^[A-ZÀÉÈ«]/.test(s) && /[.!]$/.test(s) && !/[|=*{}[\]]/.test(s))
    .slice(0, 2);
}

// ---- Fichiers officiels
const plat = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase().replace(/[^A-Z0-9+]+/g, ' ').trim();
function csv(f, enc) {
  return fs.readFileSync(f, enc).replace(/^﻿/, '').split(/\r?\n/).map((l) => {
    const c = []; let x = '', q = false;
    for (const k of l) { if (k === '"') q = !q; else if (k === ';' && !q) { c.push(x.trim()); x = ''; } else x += k; }
    c.push(x.trim());
    return c;
  });
}
const num = (s) => { const n = Number((s ?? '').replace(',', '.')); return s && Number.isFinite(n) && n > 0 ? n : undefined; };
const MARQUES = { 'B M W': 'BMW', 'BMW I': 'BMW', 'MERCEDES AMG': 'MERCEDES BENZ', MERCEDES: 'MERCEDES BENZ', 'M G': 'MG', QUATTRO: 'AUDI', 'ROLLS ROYC': 'ROLLS ROYCE', LAMBORGHIN: 'LAMBORGHINI', 'JAGUAR LAND ROVER LIMITED': 'LAND ROVER' };
function energie(code, libelle, hybride) {
  const e = code.toUpperCase();
  if (/BLUE ?HDI/i.test(libelle)) return 'Diesel';
  if (e === 'EL' || e === 'ELECTRIC') return 'Électrique';
  if (/HNR/.test(e)) return 'Hybride';
  if (/HR/.test(e) || e === 'EE' || e === 'GL') return 'Hybride rechargeable';
  if (e === 'EH' || e === 'GH' || (hybride === 'oui' && /HYB|HSD|\d{3}H\b|PRIUS/i.test(libelle))) return 'Hybride';
  if (e === 'GO' || e === 'GAZOLE') return 'Diesel';
  if (/GP|G\.P\.L/.test(e)) return 'GPL';
  return /^(ES|ESSENCE|FE|SUPERETHANOL)/.test(e) ? 'Essence' : undefined;
}
function boite(type, rapports) {
  const t = type.toUpperCase(), n = Number(rapports);
  if (t.startsWith('V') || t === 'N') return t.includes('ELEC') || t === 'N' ? undefined : 'Automatique à variation continue';
  const nom = t.startsWith('M') ? 'Manuelle' : t.startsWith('A') || t.startsWith('S') ? 'Automatique' : undefined;
  return nom && n > 1 ? `${nom} ${n} rapports` : undefined;
}
async function officiels() {
  const DONNEES = 'https://static.data.gouv.fr/resources/emissions-de-co2-et-de-polluants-des-vehicules-commercialises-en-france/';
  await telecharger('https://data.ademe.fr/data-fair/api/v1/datasets/ademe-car-labelling/raw', `${CACHE}/ademe.csv`);
  const l = [];
  const [tete, ...ademe] = csv(`${CACHE}/ademe.csv`, 'utf8');
  for (const r of ademe) {
    if (r.length < 40) continue;
    const c = (n) => r[tete.indexOf(n)];
    l.push({ annee: 2024, wltp: true, marque: c('Marque'), modele: c('Libellé modèle'), libelle: c('Description Commerciale'), energie: energie(c('Energie'), c('Description Commerciale')), kw: num(c('Puissance maximale')) ?? num(c('Puissance nominale électrique')),
      boite: boite(c('Type de boite'), c('Nombre rapports')), conso: [num(c('Conso vitesse mixte Min')), num(c('Conso vitesse mixte Max'))], elec: [num(c('Conso elec Min')), num(c('Conso elec Max'))], autonomie: [num(c('Autonomie elec Min')), num(c('Autonomie elec Max'))],
      co2: [num(c('CO2 vitesse mixte Min')), num(c('CO2 vitesse mixte Max'))], poids: num(c('Poids à vide')), cv: num(c('Puissance fiscale')), cylindree: num(c('Cylindrée')) });
  }
  const ANCIENS = [
    [2012, 'b6c87a29-2df0-4e23-8837-1a71cdf254b9/20140708-001121/carlab-mars-2012-complete.zip'], [2013, '6ff09b59-84ca-4346-a8d1-3587ed94da15/20140708-001121/carlab-mars-2013-complete.zip'],
    [2014, 'da84abee-6038-43ea-b316-cdaea2514f66/20140707-092807/carlab-mars-2014-complete.zip'], [2015, '20151015-121340/fic_etiq_edition_40-mars-2015.zip'],
  ];
  for (const [annee, url] of ANCIENS) {
    const d = `${CACHE}/${annee}`;
    await telecharger(DONNEES + url, `${d}.zip`);
    if (!fs.existsSync(d)) { fs.mkdirSync(d); execFileSync(process.platform === 'win32' ? 'C:/Windows/System32/tar.exe' : 'bsdtar', ['-xf', path.resolve(`${d}.zip`), '-C', path.resolve(d)]); }
    // 2015 a une colonne de plus après le modèle et une après la puissance.
    const [mo, li, en, cv, kw, bo, mi, co, ma] = annee === 2015 ? [1, 4, 7, 9, 10, 12, 15, 16, 22] : [1, 3, 6, 8, 9, 10, 13, 14, 20];
    for (const f of fs.readdirSync(d)) for (const r of csv(`${d}/${f}`, 'latin1').slice(1)) {
      if (r.length < 22) continue;
      l.push({ annee, wltp: false, marque: r[0], modele: r[mo], libelle: r[li], energie: energie(r[en], r[li], r[en + 1]), kw: num(r[kw]), boite: boite(...(r[bo].split(' ').concat(''))), conso: [num(r[mi]), num(r[mi])], co2: [num(r[co]), num(r[co])], poids: num(r[ma]), cv: num(r[cv]) });
    }
  }
  const par = new Map();
  for (const x of l) {
    if (!x.energie || !x.kw || !x.libelle) continue;
    const b = plat(x.marque);
    const marque = MARQUES[b] ?? b;
    const sans = (s) => { let t = plat(s).replace(/^(NOUVEAU|NOUVELLE|NEW|ALL NEW) /, ''); for (const p of [marque, b, 'MERCEDES']) if (t.startsWith(`${p} `)) t = t.slice(p.length + 1); return t.replace(/^(NOUVEAU|NOUVELLE|NEW|ALL NEW) /, ''); };
    (par.get(marque) ?? par.set(marque, []).get(marque)).push({ ...x, l: sans(x.libelle), m: sans(x.modele) });
  }
  return par;
}
/** « Clio IV » → CLIO, « Classe A (Type 176) » → CLASSE A. */
function famille(nom) {
  const t = plat(nom.replace(/\(.*?\)/g, '')).split(' ');
  while (t.length > 1 && /^(I|II|III|IV|V|VI|VII|VIII|IX|X)$/.test(t.at(-1))) t.pop();
  return t.join(' ');
}
function estFamille(marque, fam, x) {
  const serie = marque === 'BMW' && fam.match(/^SERIE (\d)$/);
  if (serie) return new RegExp(`^${serie[1]}\\d\\d`).test(x.l);
  const classe = marque === 'MERCEDES BENZ' && fam.match(/^CLASSE ([A-Z]+)$/);
  const debut = classe ? classe[1] : fam;
  const commence = (s) => s.replaceAll(' ', '') === debut.replaceAll(' ', '') || new RegExp(`^${debut.replaceAll('+', '\\+')}(?![A-Z0-9])`).test(s) || (classe && new RegExp(`^(CLASSE )?${debut} ?\\d`).test(s));
  return commence(x.l) || commence(x.m);
}
/** Première année où seule une génération plus récente était vendue ici : l'ancienne a pu continuer dans un autre pays. */
function remplacee(v) {
  const fam = famille(v.nom);
  const suivantes = voitures.filter((x) => x !== v && x.marque === v.marque && x.debut > v.debut && famille(x.nom) === fam).map((x) => x.debut);
  return suivantes.length ? Math.min(...suivantes) + 1 : Infinity;
}
const etendue = (xs) => { const n = xs.flat().filter((x) => x !== undefined); return n.length ? [Math.min(...n), Math.max(...n)] : undefined; };
function detail(v, m, lignesMarque, limite) {
  if (!m.puissanceCh) return undefined;
  const cyl = m.nom.match(/(?<!\d)([0-8]\.\d)(?!\d)/)?.[1];
  const tech = plat(m.nom.replace(/\d+\s*ch.*$/i, '').replace(cyl ?? '', '')).split(' ').filter((t) => /^[A-Z]{2,}/.test(t) && !/^(ESSENCE|DIESEL|HYBRIDE|GPL|ELECTRIQUE|EDC|RECHARGEABLE)$/.test(t));
  let l = lignesMarque.filter((x) => x.energie === m.energie && Math.abs(x.kw * 1.35962 - m.puissanceCh) <= 2 && x.annee >= (m.debut ?? v.debut) && x.annee < limite && (v.fin === undefined || x.annee <= (x.wltp ? v.fin + 2 : v.fin + 1))
    && (!cyl || !/\b\d [0-9]\b/.test(x.l) || x.l.includes(cyl.replace('.', ' '))) && tech.every((t) => !/^(DCI|TCE|HDI|TDI|TSI|TFSI|CDI|JTD|CDTI|TDCI|CRDI|VTI|THP|PURETECH|BLUEHDI)$/.test(t) || x.l.replace(/ /g, '').includes(t)));
  l = l.filter((x) => estFamille(plat(v.marque), famille(v.nom), x));
  if (!l.length) return undefined;
  if (l.some((x) => x.wltp)) l = l.filter((x) => x.wltp);
  const r = { norme: l[0].wltp ? 'WLTP' : 'NEDC', boites: [...new Set(l.map((x) => x.boite).filter(Boolean))].sort().slice(0, 4), consoL: etendue(l.map((x) => x.conso)), consoKwh: l[0].wltp ? etendue(l.map((x) => x.elec.map((e) => e && Math.round(e) / 10))) : undefined,
    autonomieKm: l[0].wltp ? etendue(l.map((x) => x.autonomie)) : undefined, co2: etendue(l.map((x) => x.co2)), poidsKg: etendue(l.map((x) => x.poids)), chevauxFiscaux: etendue(l.map((x) => x.cv)), cylindreeCm3: etendue(l.map((x) => x.cylindree)) };
  for (const k of ['consoL', 'co2', 'poidsKg']) if (r[k]) r[k] = r[k].map((n) => (k === 'consoL' ? Math.round(n * 10) / 10 : Math.round(n)));
  if (!r.boites.length) delete r.boites;
  return r;
}

// ---- Assemblage
const textes = await wikipedia(), par = await officiels(), sortie = {};
for (const v of voitures) {
  const t = v.wikipedia && textes[v.wikipedia], c = {};
  if (t) {
    const e = encadre(t);
    Object.assign(c, {
      article: v.wikipedia,
      longueur: mm(e.longueur, 2000, 7500, v.nom), largeur: mm(e.largeur, 1200, 2400, v.nom), hauteur: mm(e.hauteur, 850, 3200, v.nom), empattement: mm(e.empattement, 1400, 4800, v.nom),
      poids: bornes(e.poids, 300, 4500), coffre: /\d/.test(e.coffre ?? '') ? texteCourt(e.coffre, 90) : undefined, carrosserie: texteCourt(e.carrosseries, 140),
      puissance: texteCourt(e.puissance, 90), couple: texteCourt(e.couple, 90), vitesse: bornes(e.vitesse, 40, 500), acceleration: bornes(e['accélération'], 1.5, 60), autonomie: texteCourt(e.autonomie, 90),
      conso: texteCourt(e.consommation, 90), transmission: texteCourt(e.transmission, 90), boite: texteCourt(e['boîte de vitesses'], 170), suspension: texteCourt(e.suspension, 200), freins: texteCourt(e.freins, 170),
      ncap: /^[0-5]$/.test(propre(e['note euro ncap'] ?? '').trim()) ? Number(propre(e['note euro ncap'])) : undefined, ncapAnnee: propre(e['année test'] ?? '').match(/\b(?:19|20)\d\d\b/)?.[0],
      moteurs: lignes(e.moteurs).filter((l) => l.length < 140).slice(0, 24), pneus: pneus(t), phares: phares(t),
    });
    if (c.ncap === undefined) delete c.ncapAnnee;
    // Une version sportive (309 GTI…) partage l’article du modèle entier : sa puissance, ses pneus ou sa vitesse n’y sont pas les siens.
    if (v.version) for (const k of Object.keys(c)) if (!['article', 'longueur', 'largeur', 'hauteur', 'empattement', 'poids', 'carrosserie'].includes(k)) delete c[k];
  }
  const lm = par.get(plat(v.marque)) ?? [], limite = remplacee(v), d = {};
  for (const m of v.moteurs) { const x = detail(v, m, lm, limite); if (x) d[m.id] = x; }
  c.details = d;
  for (const [k, x] of Object.entries(c)) if (x === undefined || (typeof x === 'object' && !Object.keys(x).length)) delete c[k];
  if (Object.keys(c).length > (c.article ? 1 : 0)) sortie[v.slug] = c;
}
fs.writeFileSync('src/caracteristiques.json', `{\n${Object.entries(sortie).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => `${JSON.stringify(k)}: ${JSON.stringify(x)}`).join(',\n')}\n}\n`);
const compte = {};
for (const x of Object.values(sortie)) for (const k in x) compte[k] = (compte[k] ?? 0) + 1;
console.log(`${Object.keys(sortie).length} voitures sur ${voitures.length}`, compte, `moteurs détaillés : ${Object.values(sortie).reduce((n, x) => n + Object.keys(x.details ?? {}).length, 0)}`);
