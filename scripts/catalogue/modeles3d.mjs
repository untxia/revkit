/**
 * Cherche sur Sketchfab un modèle 3D de chaque voiture, de la bonne génération. Écrit .cache/modeles3d.json (candidats),
 * à relire à l'œil, puis src/modeles3d.json. Les fichiers 3D ne sont pas copiés : la fiche ouvre le lecteur de Sketchfab.
 * Il faut SKETCHFAB_TOKEN dans .env. Refus à la main : scripts/catalogue/modeles3d_refuses.json (par fiche : identifiants, ou "tous").
 * Lancement : node scripts/catalogue/modeles3d.mjs
 */
import fs from 'node:fs';

const cle = fs.readFileSync('.env', 'utf8').match(/^SKETCHFAB_TOKEN=\s*["']?([^"'\s]+)/m)?.[1];
if (!cle) throw new Error('SKETCHFAB_TOKEN manque dans .env');
fs.mkdirSync('.cache', { recursive: true });
const CACHE = '.cache/sketchfab.json';
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE)) : {};
const REFUSES = 'scripts/catalogue/modeles3d_refuses.json';
const refuses = fs.existsSync(REFUSES) ? JSON.parse(fs.readFileSync(REFUSES)) : {};
// Bons modèles que leur nom ne permet pas de rattacher seuls à la bonne fiche.
const CHOISIS = { 'volkswagen-golf-8': '9d0bd38185c1455aa345bd6611dc7979' };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const plat = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const voitures = [];
for (const f of fs.readdirSync('src/catalogue')) {
  const { marque, modeles } = JSON.parse(fs.readFileSync(`src/catalogue/${f}`));
  for (const m of modeles) voitures.push({ slug: m.slug, marque, nom: m.nom, debut: m.debut, fin: m.fin });
}
for (const f of fs.readdirSync('src/content/modeles')) {
  const m = JSON.parse(fs.readFileSync(`src/content/modeles/${f}`));
  voitures.push({ slug: f.replace('.json', ''), marque: m.marque, nom: `${m.modele} ${m.generation.split(',')[0]}`, debut: m.debut, fin: m.fin });
}

const ROMAIN = /\s(i{1,3}|iv|vi{0,3}|ix|xi{0,3}|xiv)$/;
const VALEUR = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10, xi: 11, xii: 12, xiii: 13, xiv: 14 };
for (const v of voitures) {
  const paren = v.nom.match(/\((.*?)\)/)?.[1] ?? '';
  let base = plat(v.nom.replace(/\(.*?\)/g, ''));
  const r = base.match(ROMAIN);
  if (r) { v.generation = VALEUR[r[1]]; base = base.replace(ROMAIN, ''); }
  v.codes = plat(paren).split(' ').filter((x) => /^[a-z]{1,2}\d{1,3}$/.test(x));
  v.base = base;
  const serie = base.match(/^serie (\w+)$/), classe = base.match(/^classe (\w+)(.*)$/);
  v.formes = serie ? [`${serie[1]} series`, `series ${serie[1]}`, `serie ${serie[1]}`] : classe ? [`${classe[1]} class${classe[2]}`, `${classe[1]} klasse${classe[2]}`, `classe ${classe[1]}${classe[2]}`, ...(classe[1].length > 1 ? [classe[1] + classe[2]] : [])] : base.endsWith(' electrique') ? [base.replace('electrique', 'e tech'), base.replace('electrique', 'electric'), base.replace('electrique', 'ev')] : [base];
}
const MARQUES = { Volkswagen: ['volkswagen', 'vw'], 'Mercedes-Benz': ['mercedes benz', 'mercedes', 'mb'], 'Rolls-Royce': ['rolls royce'], Chevrolet: ['chevrolet', 'chevy'], 'Land Rover': ['land rover', 'range rover'] };
const alias = (m) => MARQUES[m] ?? [plat(m)];
const contient = (t, m) => ` ${t} `.includes(` ${m} `);
const parMarque = Map.groupBy(voitures, (v) => v.marque);

const NON = /\b(concept|prototype|wheels?|rims?|tyres?|tires?|engine|interior only|steering|seats?|key ?card|key|logo|badge|emblem|low ?poly|lowpoly|lego|toy|toon|cartoon|voxel|pixel|scan|scanned|photogrammetry|point cloud|police|polizei|taxi|ambulance|race car|racing|rally|rallye|wrc|gt3|gt4|gte|dtm|cup|nascar|drift|widebody|wide body|liberty walk|mansory|brabus|tuned|tuning|custom|modified|stance|slammed|crash|damaged|wreck|abandoned|rust|rusty|burnt|destroyed|post apocalyptic|zombie|pack|collection|cars|kit|bumper|spoiler|headlights?|chassis|frame|body only|part|parts|gear|dashboard|game ready pack|print|printable|stl|minecraft|roblox|garage|showroom|scene|limo|limousine|hearse|convertible conversion|unfinished|wip|test|vision|formula|f1|rally1|btcc|wtcc|imsa|lms|dtm|camper|transparency|truck bed|rocket bunny|veilside|lbworks|hoonitron|cyberbody|catalytic|hover|stylized|racecar)\b/;

const requetes = new Map();
for (const v of voitures) for (const f of v.formes.slice(0, 2)) requetes.set(`${alias(v.marque)[0]} ${f}`, Math.max(requetes.get(`${alias(v.marque)[0]} ${f}`) ?? 0, v.fin ?? 9999));
const file = [...requetes].sort((a, b) => b[1] - a[1]).map((x) => x[0]).filter((q) => !cache[q]);
console.log(file.length, 'recherches à faire');
let faits = 0;
async function ouvrier() {
  for (let q; (q = file.shift());) {
    const u = new URL('https://api.sketchfab.com/v3/search');
    u.search = new URLSearchParams({ type: 'models', q, count: 24, sort_by: '-likeCount', categories: 'cars-vehicles' });
    for (let essai = 0; essai < 8; essai++) {
      const r = await fetch(u, { headers: { authorization: `Token ${cle}` }, signal: AbortSignal.timeout(30000) }).catch(() => undefined);
      if (r?.ok) {
        cache[q] = (await r.json()).results.map((m) => ({ uid: m.uid, nom: m.name, faces: m.faceCount, likes: m.likeCount, auteur: m.user.displayName || m.user.username, page: m.viewerUrl, licence: m.license?.label ?? undefined, adulte: m.isAgeRestricted, image: m.thumbnails.images.filter((i) => i.width >= 200).sort((a, b) => a.width - b.width)[0]?.url }));
        break;
      }
      await pause(Math.max(Number(r?.headers.get('retry-after')) || 0, 3 * (essai + 1)) * 1000);
    }
    if (++faits % 50 === 0) { fs.writeFileSync(CACHE, JSON.stringify(cache)); console.log(faits); }
    await pause(250);
  }
}
await Promise.all([ouvrier(), ouvrier()]);
fs.writeFileSync(CACHE, JSON.stringify(cache));

const tous = new Map(Object.values(cache).flat().map((m) => [m.uid, m]));
const trouves = {};
for (const m of tous.values()) {
  const t = plat(m.nom);
  if (m.adulte || m.faces < 15000 || NON.test(t)) continue;
  for (const [marque, vs] of parMarque) {
    if (!alias(marque).some((a) => contient(t, a))) continue;
    // Le nom le plus long l'emporte : « C3 Aircross » n'est pas une C3.
    const touches = vs.map((v) => ({ v, l: Math.max(0, ...v.formes.filter((f) => contient(t, f)).map((f) => f.length)), code: v.codes.some((c) => contient(t, c)) })).filter((x) => x.l || x.code);
    const long = Math.max(0, ...touches.map((x) => x.l));
    const memes = touches.filter((x) => x.l === long || x.code);
    const ans = [...t.matchAll(/\b(19[5-9]\d|20[0-3]\d)\b/g)].map((x) => +x[1]);
    // « 2007-2014 » : le milieu de la période désigne la génération, pas ses bords.
    const periode = m.nom.match(/\b((?:19|20)\d\d) ?[-–] ?((?:19|20)\d\d)\b/);
    const annees = periode ? [(+periode[1] + +periode[2]) / 2] : ans;
    const gen = t.match(/\b(?:mk|gen|generation) ?(\d{1,2})\b/)?.[1] ?? t.match(/\bmk ?(i{1,3}|iv|vi{0,3})\b/)?.[1] ?? t.match(/\b(ii|iii|iv|vi{1,3})\b/)?.[1];
    const g = gen && (VALEUR[gen] ?? +gen);
    let ok = memes.filter((x) => x.code);
    if (!ok.length && ans.length) ok = memes.filter(({ v }) => annees.some((a) => a >= v.debut && a <= (v.fin ?? 2100)));
    else if (!ok.length && g) ok = memes.filter(({ v }) => v.generation === g);
    else if (!ok.length && memes.length === 1) ok = memes;
    if (ans.length && ok.length > 1) { const d = Math.max(...ok.map((x) => x.v.debut)); ok = ok.filter((x) => x.v.debut === d); }
    for (const { v } of ok) if (refuses[v.slug] !== 'tous' && !refuses[v.slug]?.includes(m.uid)) (trouves[v.slug] ??= []).push(m);
  }
}
const note = (m) => Math.log2(m.likes + 1) + (m.faces > 60000 ? 3 : 0) + (m.faces > 2500000 ? -3 : 0);
for (const s in trouves) trouves[s] = trouves[s].sort((a, b) => note(b) - note(a)).slice(0, 4);
for (const [s, uid] of Object.entries(CHOISIS)) if (tous.has(uid)) trouves[s] = [tous.get(uid)];
fs.writeFileSync('.cache/modeles3d.json', JSON.stringify(trouves));
const src = Object.fromEntries(Object.entries(trouves).sort().map(([s, [m]]) => [s, { uid: m.uid, nom: m.nom, auteur: m.auteur, page: m.page, ...(m.licence && { licence: m.licence }) }]));
fs.writeFileSync('src/modeles3d.json', JSON.stringify(src).replace(/\},"/g, '},\n"') + '\n');
console.log('FIN', Object.keys(src).length, 'voitures sur', voitures.length);
