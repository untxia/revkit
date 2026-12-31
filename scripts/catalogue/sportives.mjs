/**
 * Ajoute au catalogue les sportives de toutes les marques et de toutes les époques, et quelques voitures oubliées. À lancer après ecrire.py, qui réécrit tout src/catalogue.
 * 1. Les voitures que Wikipédia décrit comme sportives (l'encadré donne les années) ; à exclure : sportives_ecartees.txt.
 * 2. Les versions sans article à elles (309 GTI…) : sportives_versions.txt, une ligne par version.
 * 3. Les voitures récentes que Wikidata ne donne pas sous leur titre français (Cupra Born…) : oubliees.txt.
 * Écrit aussi src/sportives.json : « sportive » ou « supercar », pour les filtres ; corrections à la main : sportives_genres.txt. Photos imposées : photos_choisies.json.
 * Reprend où il s'est arrêté (.cache/sportives-*.json). Lancement : node scripts/catalogue/sportives.mjs
 * Avec --vite : sans la recherche de photos de Commons, très lente car limitée ; relancer sans l'option pour les photos restantes.
 */
import fs from 'node:fs';

const AGENT = { 'user-agent': 'vehicle-catalogue-script/1.0' }, ICI = 'scripts/catalogue/', CATALOGUE = 'src/catalogue/', NOW = 2026;
const lire = (f, sinon) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : sinon);
const ecrire = (f, x) => fs.writeFileSync(f, JSON.stringify(x));
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const lots = (l, n) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));
const slug = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('+', ' plus').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
fs.mkdirSync('.cache', { recursive: true });

/** Règlement des robots de Wikimedia (https://w.wiki/4wJS) : une demande à la fois, moins de 5 par seconde, 5 s de pause après une réponse lente. Ne pas lancer deux scripts Wikimedia ensemble. */
async function api(hote, params) {
  for (let essai = 0; essai < 80; essai++) {
    const depart = Date.now();
    const r = await fetch(`https://${hote}/w/api.php`, { method: 'POST', headers: AGENT, body: new URLSearchParams({ format: 'json', formatversion: 2, action: 'query', ...params }), signal: AbortSignal.timeout(40000) }).catch(() => undefined);
    if (r?.ok) { const j = await r.json(); await pause(Date.now() - depart > 1000 ? 5000 : 250); if (!j.error) return j.query ?? {}; if (/too-busy/.test(j.error.code)) continue; }
    await pause((Number(r?.headers.get('retry-after')) || 6) * 1000);
  }
  throw new Error('Wikimedia ne répond plus');
}

// ---- Articles français de tous les modèles automobiles (Wikidata) et leur introduction
const LISTE = '.cache/sportives-liste.json', TEXTES = '.cache/sportives-textes.json';
let liste = lire(LISTE);
if (!liste) {
  liste = {};
  for (const classe of ['Q3231690', 'Q59773381', 'Q274586']) {
    const q = `SELECT ?fr ?img WHERE { ?m wdt:P31 wd:${classe}. ?art schema:about ?m; schema:isPartOf <https://fr.wikipedia.org/>; schema:name ?fr. OPTIONAL { ?m wdt:P18 ?img } }`;
    const r = await fetch(`https://query.wikidata.org/sparql?query=${encodeURIComponent(q)}`, { headers: { ...AGENT, accept: 'application/sparql-results+json' } });
    if (!r.ok) throw new Error(`Wikidata ${r.status}`);
    for (const x of (await r.json()).results.bindings) liste[x.fr.value] ??= x.img?.value ?? '';
  }
  ecrire(LISTE, liste);
}
const textes = lire(TEXTES, {});
const lignes = (f) => fs.readFileSync(ICI + f, 'utf8').split('\n').filter((l) => l.trim() && l[0] !== '#').map((l) => l.trim().split('|'));
const OUBLIEES = lignes('oubliees.txt');
for (const lot of lots([...Object.keys(liste), ...OUBLIEES.map((l) => l[2])].filter((t) => !(t in textes) && !t.startsWith('en:')), 50)) {
  const { pages } = await api('fr.wikipedia.org', { titles: lot.join('|'), prop: 'revisions', rvprop: 'content', rvslots: 'main', rvsection: 0 });
  for (const p of pages) textes[p.title] = p.revisions?.[0].slots.main.content ?? '';
  ecrire(TEXTES, textes);
}

const net = (s) => s.replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>|<!--[\s\S]*?-->/g, '').replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, '$1').replace(/\[\[|\]\]|'''?|<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const champ = (w, noms) => net(w.match(new RegExp(`\\|\\s*(?:${noms})\\s*=([^\\n]*(?:\\n(?!\\s*[|}])[^\\n]*)*)`, 'i'))?.[1] ?? '');
const intro = (w) => net(w.replace(/\{\{[^{}]*\}\}/g, '').replace(/\{\{[\s\S]*?\n\}\}/, '')).slice(-1500);
const SUPER = /supercar|hypercar|super-?sportive|super-?voiture/i;
const SPORT = /sportive|voiture de sport|grand tourisme|muscle car|pony car|\bGTI\b/i;
const MARQUES_SUPER = /^(Koenigsegg|Pagani|Rimac|Hennessey|SSC|Zenvo|Gumpert|Czinger|Aspark|McLaren|Gordon Murray)/;
function genre(titre, w) {
  if (/Infobox (Châssis|Monoplace)|voiture de course|monoplace|prototype|concept[- ]car/i.test(w.slice(0, 6000))) return;
  const classe = champ(w, 'classe|segment|type de véhicule|catégorie'), texte = intro(w);
  // « supercar » dans la première phrase : plus loin, le mot parle souvent d'une autre voiture.
  if (SUPER.test(classe) || SUPER.test(texte.slice(0, 260)) || MARQUES_SUPER.test(titre)) return 'supercar';
  if (/sport|\bGT\b|grand tourisme|muscle|coup[ée]|roadster|berlinette|barquette|spider/i.test(classe) || SPORT.test(texte)) return 'sportive';
}
function annees(w) {
  const v = champ(w, 'ann[ée]es? de production'), y = (v.match(/(?<!\d)(?:18[89]|19\d|20[0-3])\d(?!\d)/g) ?? []).map(Number);
  if (!y.length || Math.min(...y) > NOW) return;
  const ouvert = /depuis|à partir|aujourd|présent|en cours/i.test(v) || /\d{4}\s*(-|–|—|à)\s*(\.\.\.|…|\?)?\s*$/.test(v);
  return { debut: y[0], fin: ouvert ? undefined : Math.max(...y) };
}

// ---- Catalogue actuel, sans les ajouts d'un lancement précédent
const catalogue = new Map(), CHOISIES = lire(`${ICI}photos_choisies.json`, {}), AJOUTS = '.cache/sportives-ajouts.json', anciens = new Set(lire(AJOUTS, []));
for (const f of fs.readdirSync(CATALOGUE)) {
  const j = lire(CATALOGUE + f), restent = j.modeles.filter((m) => !anciens.has(m.slug));
  if (restent.length) catalogue.set(j.marque, restent);
}
const existants = [...catalogue.values()].flat(), pris = new Set(existants.map((m) => m.slug)), parArticle = new Map(existants.map((m) => [m.wikipedia, m]));

const COMPOSEES = ['Alfa Romeo', 'Aston Martin', 'De Tomaso', 'De La Chapelle', 'Facel Vega', 'Land Rover', 'Austin-Healey', 'Gordon Murray Automotive', 'Armstrong Siddeley', 'Red Bull', 'Italdesign', 'Ares Design', 'Proto Motors', 'Adams Brothers', 'Aion Hyper', 'Auto Union'];
const RENOMMEES = { 'Camaro Yenko': ['Chevrolet', 'Camaro Yenko'], 'Roadster MF3': ['Wiesmann', 'Roadster MF3'], 'OSI Ford 20M TS Coupé': ['OSI', 'Ford 20M TS Coupé'] };
function nommer(titre) {
  if (RENOMMEES[titre]) return RENOMMEES[titre];
  const connues = [...COMPOSEES, ...catalogue.keys()].sort((a, b) => b.length - a.length);
  const m = connues.find((x) => titre.toLowerCase().startsWith(x.toLowerCase() + ' ')) ?? titre.split(' ')[0];
  return [m, titre.slice(m.length + 1).replace(/\s*\((automobile|voiture|modèle)\)/, '')];
}

const ajouts = [];
function ajouter(marque, nom, reste, recherche) {
  const s = slug(`${marque} ${nom}`);
  if (!nom || pris.has(s)) return;
  pris.add(s);
  ajouts.push({ marque, recherche, fiche: { slug: s, nom, ...reste, france: false, photo: undefined, moteurs: [] } });
}
const ecartees = new Set(fs.readFileSync(`${ICI}sportives_ecartees.txt`, 'utf8').split('\n').filter((l) => l && l[0] !== '#').join(';').split(';'));
const genres = {}, imageDe = (w) => w.match(/\|\s*image\s*=\s*(?:\[\[)?(?:Fichier:|File:|Image:)?\s*([^\n|\]<{]+\.(?:jpe?g|png|webp))/i)?.[1].trim();
for (const [marque, nom, article, debut, fin, g] of OUBLIEES) {
  if (parArticle.has(article)) continue;
  ajouter(marque, nom, { debut: +debut, fin: +fin || undefined, wikipedia: article }, { fichiers: [imageDe(textes[article] ?? '')].filter(Boolean) });
  parArticle.set(article, { slug: slug(`${marque} ${nom}`) });
  if (g) genres[slug(`${marque} ${nom}`)] = g;
}
for (const [titre, w] of Object.entries(textes)) {
  if (!w || ecartees.has(titre)) continue;
  const g = genre(titre, w), deja = parArticle.get(titre);
  if (!g) continue;
  if (deja) { genres[deja.slug] ??= g; continue; }
  const a = annees(w);
  if (!a) continue;
  const [marque, nom] = nommer(titre), n = ajouts.length;
  const image = imageDe(w);
  ajouter(marque, nom, { ...a, wikipedia: titre }, { fichiers: [image, liste[titre] && decodeURIComponent(liste[titre].split('/').pop())].filter(Boolean) });
  if (ajouts.length > n) genres[ajouts[n].fiche.slug] = g;
}
for (const [marque, nom, article, debut, fin] of lignes('sportives_versions.txt')) {
  const incertaine = fin.startsWith('~'), generation = parArticle.get(article);
  ajouter(marque, nom, { debut: +debut, fin: incertaine ? (generation?.fin ?? +fin.slice(1)) : +fin || undefined, wikipedia: article, ...(incertaine && { finIncertaine: true }), version: true }, { mots: `${marque} ${nom}` });
  genres[slug(`${marque} ${nom}`)] = /037|Zonda|GTO$/.test(nom) ? 'supercar' : 'sportive';
}
for (const l of fs.readFileSync(`${ICI}sportives_genres.txt`, 'utf8').split('\n').filter((x) => /^[a-z]/.test(x))) {
  const [g, slugs] = l.split(': ');
  for (const s of slugs.trim().split(' ')) {
    if (!pris.has(s)) console.log('sportives_genres.txt : inconnue', s);
    if (g === 'aucune') delete genres[s]; else genres[s] = g;
  }
}

// ---- Photos : celle de l'article, sinon la meilleure de Wikimedia Commons dont le nom désigne la voiture
const PHOTOS = '.cache/sportives-photos.json', photos = lire(PHOTOS, {});
const INFO = { prop: 'imageinfo', iiprop: 'url|extmetadata|size', iiurlwidth: 960, iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl|Attribution', iiextmetadatalanguage: 'fr' };
const VITE = process.argv.includes('--vite');
const PAS = /interior|int[ée]rieur|innenraum|cockpit|dashboard|logo|engine|moteur|motor\b|badge|emblem|steering|wheel|jante|heck|rear|arri[èe]re|\bback\b|rallye?|race|racing|model car|miniature|1[-:]43|scale|brochure|advert/i;
const titreFichier = (f) => { const t = f.replaceAll('_', ' ').trim(); return `File:${t[0].toUpperCase()}${t.slice(1)}`; };
const texteHtml = (s = '') => s.replace(/<style[\s\S]*?<\/style>|<[^>]+>/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replaceAll('&amp;', '&').replaceAll('&nbsp;', ' ').replaceAll('&quot;', '"').replace(/\s+/g, ' ').trim();
function photo(p) {
  const i = p?.imageinfo?.[0];
  if (!i?.thumburl || !/\.(jpe?g|png|webp)$/i.test(p.title)) return;
  const x = i.extmetadata ?? {}, auteur = texteHtml(x.Attribution?.value || x.Artist?.value), licence = x.LicenseShortName?.value?.trim(), lien = x.LicenseUrl?.value;
  if (!auteur || !/^(CC|Public domain|Domaine public|Attribution|FAL|Copyrighted free use|No restrictions)/i.test(licence ?? '')) return;
  return { src: i.thumburl.split('?')[0].replace('//thumb.', '//upload.'), largeur: i.thumbwidth, hauteur: i.thumbheight, page: i.descriptionurl, auteur: auteur.length > 80 ? auteur.slice(0, 77).trimEnd() + '…' : auteur, licence, ...(lien && { lienLicence: lien.replace(/^\/\//, 'https://').replace('http://', 'https://') }) };
}
const aLire = [...new Set(ajouts.flatMap((a) => a.recherche.fichiers ?? []).map(titreFichier))].filter((t) => !(t in photos));
for (const lot of lots(aLire, 50)) {
  const q = await api('commons.wikimedia.org', { titles: lot.join('|'), redirects: 1, ...INFO });
  const de = new Map([...(q.normalized ?? []), ...(q.redirects ?? [])].map((x) => [x.to, x.from]));
  for (const p of q.pages) photos[lot.includes(p.title) ? p.title : (de.get(p.title) ?? p.title)] = photo(p) ?? null;
  for (const t of lot) photos[t] ??= null;
  ecrire(PHOTOS, photos);
}
const mots = (s) => slug(s).split('-');
async function chercher(a) {
  const q = a.recherche.mots ?? `${a.marque} ${a.fiche.nom}`.replace(/[()]/g, ' '), k = `? ${q}`;
  if (k in photos) return photos[k];
  // Une catégorie de Commons au nom de la voiture est plus sûre, et plus rapide, que la recherche.
  const vide = `sans catégorie ${q}`, categorie = photos[vide] ? {} : await api('commons.wikimedia.org', { generator: 'categorymembers', gcmtitle: `Category:${q}`, gcmtype: 'file', gcmlimit: 50, ...INFO });
  const dans = (categorie.pages ?? []).filter((p) => !PAS.test(p.title.replace(/rallye/gi, ''))).map((p) => ({ w: p.imageinfo?.[0], f: photo(p) })).filter((x) => x.f && x.f.largeur > x.f.hauteur * 1.2 && x.w.width >= 900);
  if (dans.length) { photos[k] = dans[0].f; ecrire(PHOTOS, photos); return photos[k]; }
  photos[vide] = true;
  if (VITE) return null;
  const r = await api('commons.wikimedia.org', { generator: 'search', gsrsearch: `${q.replace(/[()/]/g, ' ')} filetype:bitmap`, gsrnamespace: 6, gsrlimit: 30, ...INFO });
  const voulus = mots(q).filter((x) => !['classique'].includes(x));
  const bons = (r.pages ?? []).filter((p) => { const t = ` ${mots(p.title).join(' ')} `, colle = t.replaceAll(' ', ''); return voulus.every((m) => (m.length < 3 ? t.includes(` ${m} `) || colle.includes(voulus.slice(1).join('')) : colle.includes(m))) && !PAS.test(voulus.includes('rallye') ? p.title.replace(/rallye?/gi, '') : p.title); })
    .map((p) => ({ i: p.index, w: p.imageinfo?.[0], f: photo(p) })).filter((x) => x.f && x.f.largeur > x.f.hauteur * 1.2 && x.w.width >= 900);
  photos[k] = bons.sort((x, y) => x.i - y.i)[0]?.f ?? null;
  ecrire(PHOTOS, photos);
  return photos[k];
}
let faits = 0;
const file = [...ajouts];
for (let a; (a = file.shift()); ) {
  a.fiche.photo = CHOISIES[a.fiche.slug] ?? (a.recherche.fichiers ?? []).map((f) => photos[titreFichier(f)]).find(Boolean) ?? (await chercher(a)) ?? undefined;
  if (++faits % 100 === 0) console.log(faits, '/', ajouts.length);
}

// ---- Écriture
for (const a of ajouts) catalogue.set(a.marque, [...(catalogue.get(a.marque) ?? []), a.fiche]);
ecrire(AJOUTS, ajouts.map((a) => a.fiche.slug));
for (const [marque, modeles] of catalogue) {
  for (const m of modeles) m.photo ??= CHOISIES[m.slug];
  modeles.sort((a, b) => (a.slug < b.slug ? -1 : 1));
  fs.writeFileSync(`${CATALOGUE}${slug(marque)}.json`, `{\n  "marque": ${JSON.stringify(marque)},\n  "modeles": [\n${modeles.map((m) => '    ' + JSON.stringify(m)).join(',\n')}\n  ]\n}\n`);
}
fs.writeFileSync('src/sportives.json', JSON.stringify(Object.fromEntries(Object.entries(genres).sort())).replaceAll('","', '",\n"') + '\n');
const n = (g) => Object.values(genres).filter((x) => x === g).length;
console.log('FIN', ajouts.length, 'ajouts,', ajouts.filter((a) => !a.fiche.photo).length, 'sans photo,', catalogue.size, 'marques,', n('sportive'), 'sportives,', n('supercar'), 'supercars');
