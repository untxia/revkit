/**
 * Cherche sur Wikimedia Commons, pour chaque voiture, une photo de l'avant, de l'arrière, du côté, de l'intérieur, du coffre et portes ouvertes.
 * Part de la catégorie où est rangée la photo déjà choisie : même modèle, même génération. Le nom du fichier dit ce qu'il montre ;
 * une vue introuvable reste vide. Écrit src/vues.json. Reprend où il s'est arrêté (.cache/vues.json).
 * Avec --chercher : complète ensuite par une recherche de noms de fichiers. La voiture est reconnue par les règles des vidéos (src/lib/videos.ts) ; dans le doute, rien.
 * Lancement : node scripts/catalogue/vues.mjs [--chercher] [fiche…]
 */
import fs from 'node:fs';

const CHERCHER = process.argv.includes('--chercher'), choix = process.argv.slice(2).filter((x) => !x.startsWith('--'));
const CACHE = '.cache/vues.json';
fs.mkdirSync('.cache', { recursive: true });
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE)) : { categories: {}, fichiers: {}, infos: {} };
const garder = () => fs.writeFileSync(CACHE, JSON.stringify(cache));
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(params) {
  const u = new URL('https://commons.wikimedia.org/w/api.php');
  u.search = new URLSearchParams({ action: 'query', format: 'json', formatversion: 2, maxlag: 5, ...params });
  for (let essai = 0; essai < 40; essai++) {
    const depart = Date.now();
    try {
      const r = await fetch(u, { headers: { 'user-agent': 'vehicle-catalogue-script/1.0' }, signal: AbortSignal.timeout(40000) });
      const j = r.ok ? await r.json() : undefined;
      if (j && !j.error) { await pause(Date.now() - depart > 1000 ? 5000 : 250); return j; } // règlement des robots : https://w.wiki/4wJS
      await pause(Math.max(Number(r.headers.get('retry-after')) || 0, 5) * 1000);
    } catch { await pause(5000 * (essai + 1)); }
  }
  throw new Error('Wikimedia ne répond plus');
}
const lots = (xs, n) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));
const plat = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const voitures = [];
for (const f of fs.readdirSync('src/catalogue')) {
  const { marque, modeles } = JSON.parse(fs.readFileSync(`src/catalogue/${f}`));
  for (const m of modeles) if (m.photo) voitures.push({ slug: m.slug, marque, nom: m.nom, debut: m.debut, fin: m.fin, version: m.version, photo: m.photo });
}
for (const f of fs.readdirSync('src/content/modeles')) {
  const m = JSON.parse(fs.readFileSync(`src/content/modeles/${f}`));
  if (m.photo) voitures.push({ slug: f.replace('.json', ''), marque: m.marque, nom: `${m.modele} ${m.generation.split(',')[0]}`, debut: m.debut, fin: m.fin, photo: m.photo });
}
const accueil = fs.readFileSync('src/lib/vitrine.ts', 'utf8');
voitures.sort((a, b) => accueil.includes(`'${b.slug}'`) - accueil.includes(`'${a.slug}'`) || b.debut - a.debut);
const liste = choix.length ? voitures.filter((v) => choix.includes(v.slug)) : voitures;
const titre = (v) => decodeURIComponent(v.photo.page.split('/wiki/')[1]).replace(/_/g, ' ');

// 1. Catégories de la photo déjà choisie.
for (const lot of lots([...new Set(liste.map(titre))].filter((t) => !cache.categories[t]), 50)) {
  let suite = {};
  do {
    const j = await api({ titles: lot.join('|'), prop: 'categories', cllimit: 500, clshow: '!hidden', ...suite });
    const noms = new Map((j.query.normalized ?? []).map((n) => [n.to, n.from]));
    for (const p of j.query.pages) (cache.categories[noms.get(p.title) ?? p.title] ??= []).push(...(p.categories ?? []).map((c) => c.title.slice(9)));
    suite = j.continue;
  } while (suite);
  garder();
}

const VUES = {
  portes: /\b(open doors?|doors? open(ed)?|with doors open|portes? ouvertes?|offenen? turen|scissor doors?|gullwing doors? open)\b/,
  coffre: /\b(trunk|boot|boot space|luggage|cargo (area|space)|kofferraum|coffre|bagagliaio|maletero|frunk)\b/,
  interieur: /\b(interiors?|interieurs?|innenraum|dashboards?|cockpit|cabin|armaturenbrett|tableau de bord|interni|binnenkant)\b/,
  cote: /\b(side|side view|profile?|seitenansicht|seite|vue laterale|lateral)\b/,
  arriere: /\b(rear|heck|arriere|back|rueckansicht|ruckansicht|hinten)\b/,
  avant: /\b(front|avant|frontansicht|vorne)\b/,
};
const NON = /\b(concept|prototype|police|polizei|polizia|gendarmerie|taxi|ambulance|feuerwehr|rally|rallye|racing|race|wrc|gt3|gt4|cup|crash|accident|wreck|burn(ed|t)|toy|scale|miniature|logo|badge|emblem|engine|motor|moteur|wheels?|rims?|felge|key|headlights?|headlamps?|tail ?lights?|taillamp|seats?|sitze|steering|gear|speedometer|instrument|window|plate|door handle|charging|charger|battery|tuning|tuned|limousine conversion|cutaway|chassis|drawing|advert|brochure|bumper|grille|under)\b/;
const NON_CATEGORIE = /\b(by|in|at|on|with|of|automobiles?|cars|vehicles?|photographs?|taken|files?|media|license|plates?|show|motor|salon|museum|auto|coupes|suvs|hatchbacks|sedans|people|street|parking|\d{4}s?)\b/;

/** Les catégories du modèle, la plus sûre d'abord : elles contiennent un mot du nom ou le code entre parenthèses (« F70 »). */
function categories(v) {
  const court = plat(v.nom.replace(/\(.*?\)/g, '')).split(' ').filter(Boolean);
  const mots = [...court, ...plat(v.nom.match(/\((.*?)\)/)?.[1] ?? '').split(' ').filter((x) => /^[a-z]+\d+$/.test(x))];
  const marque = plat(v.marque).split(' ')[0];
  const notes = (cache.categories[titre(v)] ?? []).map((c) => {
    const p = plat(c.replace(/\(.*?\)/g, '')).split(' ');
    const communs = mots.filter((m) => p.includes(m)).length;
    if (!communs && !p.some((x) => mots[0] && (x.startsWith(mots[0]) || mots[0].startsWith(x)) && x.length > 1)) return [c, 0];
    return [c, communs * 3 + (p.includes(marque) ? 2 : 0) - (NON_CATEGORIE.test(plat(c.replace(/\(.*?\)/g, ''))) ? 4 : 0) - p.length * 0.1];
  }).filter((x) => x[1] > 1).sort((a, b) => b[1] - a[1]);
  const noms = notes.slice(0, 2).map((x) => x[0]);
  // « Alpine A290 GTS » : la catégorie au-dessus, tant qu'elle contient encore tout le nom du modèle.
  const haut = noms[0]?.split(' ').slice(0, -1).join(' ');
  if (haut && [marque, ...court].every((m) => plat(haut).split(' ').includes(m))) noms.push(haut);
  return [...new Set(noms)];
}

async function membres(c) {
  if (cache.fichiers[c]) return cache.fichiers[c];
  const j = await api({ list: 'categorymembers', cmtitle: `Category:${c}`, cmtype: 'file|subcat', cmlimit: 500 });
  const m = j.query.categorymembers;
  return cache.fichiers[c] = { fichiers: m.filter((x) => x.ns === 6).map((x) => x.title), sous: m.filter((x) => x.ns === 14).map((x) => x.title.slice(9)) };
}

// 2. Fichiers de la catégorie et de ses sous-catégories utiles, classés par vue.
const texte = (h) => (h ?? '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const sortie = fs.existsSync('src/vues.json') ? JSON.parse(fs.readFileSync('src/vues.json')) : {};
const ORDRE = ['avant', 'arriere', 'cote', 'interieur', 'coffre', 'portes'];
if (CHERCHER) await completer();
else for (const [rang, paquet] of lots(liste, 50).entries()) {
const candidats = {};
for (const v of paquet) {
  const cs = categories(v);
  if (cs.length) {
    const base = { fichiers: [], sous: [] };
    for (const c of cs) { const m = await membres(c); base.fichiers.push(...m.fichiers); base.sous.push(...m.sous.filter((s) => !cs.includes(s))); }
    const fichiers = base.fichiers.map((t) => [t, '']);
    const utiles = base.sous.filter((s) => { const p = plat(s); return VUES.interieur.test(p) || VUES.coffre.test(p) || VUES.arriere.test(p) || VUES.portes.test(p) || VUES.cote.test(p); });
    const modeles = base.fichiers.length < 25 ? base.sous.filter((s) => !utiles.includes(s) && !NON.test(plat(s)) && !NON_CATEGORIE.test(plat(s))) : [];
    for (const s of [...utiles.slice(0, 4), ...modeles.slice(0, 3)]) fichiers.push(...(await membres(s)).fichiers.map((t) => [t, utiles.includes(s) ? plat(s) : '']));
    const par = candidats[v.slug] = {};
    for (const [t, sousCategorie] of fichiers) {
      if (!/\.jpe?g$/i.test(t) || t === titre(v)) continue;
      const nom = plat(t.slice(5).replace(/\.\w+$/, ''));
      const vue = Object.keys(VUES).find((k) => VUES[k].test(nom)) ?? Object.keys(VUES).find((k) => VUES[k].test(sousCategorie));
      if (!vue || NON.test(vue === 'interieur' ? nom.replace(/\b(seats?|steering|instrument|speedometer|gear)\b/g, '') : nom)) continue;
      if (vue === 'cote' && /\b(front|rear)\b/.test(nom)) continue;
      (par[vue] ??= []).push(t);
    }
    for (const k in par) par[k] = par[k].slice(0, 3);
  }
}
garder();

// 3. Auteur, licence et taille.
await lireInfos(candidats);
for (const [slug, par] of Object.entries(candidats)) {
  const vues = { ...cache.trouvees?.[slug], ...choisir(par) }; // ce que --chercher a trouvé reste
  if (Object.keys(vues).length) sortie[slug] = vues;
  else delete sortie[slug];
}
ecrire();
console.log((rang + 1) * 50, '/', liste.length);
}

async function lireInfos(candidats) {
const aLire = [...new Set(Object.values(candidats).flatMap((p) => Object.values(p).flat()))].filter((t) => !cache.infos[t]);
for (const lot of lots(aLire, 50)) {
  const j = await api({ titles: lot.join('|'), prop: 'imageinfo', iiprop: 'url|size|extmetadata', iiurlwidth: 960, iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl' });
  for (const p of j.query.pages) cache.infos[p.title] = p.imageinfo?.[0] ?? {};
  garder();
}
}
function choisir(par) {
  const vues = {};
  for (const k of ORDRE) for (const t of par[k] ?? []) {
    const i = cache.infos[t], m = i?.extmetadata, auteur = texte(m?.Artist?.value), licence = texte(m?.LicenseShortName?.value);
    if (!i?.thumburl || i.width < 800 || i.width < i.height || !auteur || auteur.length > 80 || !licence) continue;
    vues[k] = { src: i.thumburl.split('?')[0].replace('//thumb.wikimedia.org/', '//upload.wikimedia.org/'), largeur: i.thumbwidth, hauteur: i.thumbheight, page: i.descriptionurl, auteur, licence, ...(m.LicenseUrl && { lienLicence: m.LicenseUrl.value.replace(/^http:/, 'https:') }) };
    break;
  }
  return vues;
}
function ecrire() { fs.writeFileSync('src/vues.json', JSON.stringify(Object.fromEntries(Object.entries(sortie).sort())).replace(/\}\},/g, '}},\n') + '\n'); }

/** 4. Une recherche par modèle pour l'intérieur et le coffre, une pour l'extérieur. Ne remplace jamais une vue déjà trouvée. */
async function completer() {
  const { createServer } = await import('vite');
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, watch: null, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
  const { relieur, enFrancais } = await vite.ssrLoadModule('/src/lib/videos.ts');
  await vite.close();
  const relier = relieur(voitures), parSlug = new Map(voitures.map((v) => [v.slug, v])), recherches = (cache.recherches ??= {});
  const famille = (v) => `${v.marque} ${v.nom.replace(/\(.*?\)/g, ' ').split(' - ')[0].replace(/ [IVX]+\b.*$/, '').trim()}`.replace(/\s+/g, ' ');
  const MOTS = { dedans: ['interior', 'dashboard', 'cockpit', 'innenraum', 'trunk', 'boot', 'kofferraum', 'coffre', 'intérieur'], dehors: ['rear', 'heck', 'side', 'front', 'arrière'] };
  const familles = [...Map.groupBy(liste, famille)];
  let n = 0;
  for (const [nom, vs] of familles) {
    const candidats = {};
    for (const [ou, cles] of [['dedans', ['interieur', 'coffre']], ['dehors', ['arriere', 'cote', 'avant']]]) {
      if (vs.every((v) => cles.every((k) => sortie[v.slug]?.[k]))) continue;
      const q = `${nom} (${MOTS[ou].join(' OR ')})`;
      const titres = recherches[q] ??= (await api({ list: 'search', srsearch: q, srnamespace: 6, srlimit: 200, srprop: '', srinfo: '' })).query.search.map((x) => x.title);
      for (const t of titres) {
        const brut = t.slice(5).replace(/\.\w+$/, '').replace(/_/g, ' '), p = plat(brut);
        if (!/\.jpe?g$/i.test(t) || (/\bmk\.? ?[\divx]/i.test(brut) && /^Ford/.test(nom))) continue; // les « Mk » de Ford ne suivent pas nos numéros
        const vue = Object.keys(VUES).find((k) => VUES[k].test(p));
        if (!vue || NON.test(vue === 'interieur' ? p.replace(/\b(seats?|steering|instrument|speedometer|gear)\b/g, '') : p) || (vue === 'cote' && /\b(front|rear)\b/.test(p))) continue;
        // « 2015 Renault Clio » : année du modèle. Partout ailleurs, c'est la date de la photo.
        const modele = /^((19|20)\d\d) /.exec(brut)?.[1], sans = brut.replace(/\b(19|20)\d\d([-. ]?\d\d){0,2}\b/g, ' ');
        const slugs = relier(enFrancais(modele ? `${sans} (${modele})` : sans), 2100, 'freins');
        if (slugs.length !== 1) continue;
        const v = parSlug.get(slugs[0]);
        if (/hybrid|electri|e-tense|e-tech/i.test(brut) && v.debut < 2008) continue;
        const sur = modele ? Number(modele) >= v.debut && Number(modele) <= (v.fin ?? 2100) : !v.fin || v.version || v.debut < 1995 || / [IVX]+$|\(/.test(v.nom);
        if (sur && t !== titre(v) && !sortie[v.slug]?.[vue]) ((candidats[v.slug] ??= {})[vue] ??= []).push(t);
      }
    }
    for (const par of Object.values(candidats)) for (const k in par) par[k] = par[k].slice(0, 3);
    if (Object.keys(candidats).length) {
      await lireInfos(candidats);
      for (const [slug, par] of Object.entries(candidats)) { const plus = choisir(par), v = { ...plus, ...sortie[slug] }; if (Object.keys(plus).length) (cache.trouvees ??= {})[slug] = { ...cache.trouvees?.[slug], ...plus }; if (Object.keys(v).length) sortie[slug] = Object.fromEntries(ORDRE.filter((k) => v[k]).map((k) => [k, v[k]])); }
    }
    if (++n % 50 === 0) { garder(); ecrire(); console.log(n, '/', familles.length, 'modèles'); }
  }
  garder(); ecrire();
}
const compte = {};
for (const v of Object.values(sortie)) for (const k in v) compte[k] = (compte[k] ?? 0) + 1;
console.log('FIN', Object.keys(sortie).length, 'voitures', compte);
if (choix.length) for (const v of liste) console.log(v.slug, '|', categories(v).join(' + '), '|', Object.entries(sortie[v.slug] ?? {}).map(([k, x]) => `${k}: ${decodeURIComponent(x.page.split('File:')[1])}`).join(' ; '));
