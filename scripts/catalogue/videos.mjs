/**
 * Essais et tutos en français pour chaque voiture : lit les titres des chaînes de chaines.txt et relie ceux qui nomment la voiture (règles dans src/lib/videos.ts).
 * Écrit src/videos.json. Une vidéo privée, trop courte ou interdite hors de YouTube est écartée. Le contenu n'est pas relu.
 * Demande YOUTUBE_API_KEY dans .env (gratuit : 10 000 lectures par jour, environ 2 000 utilisées la première fois, puis seulement les nouveautés).
 * À relancer chaque mois : les règles de YouTube demandent de rafraîchir les titres gardés. Mauvaise vidéo : l'ajouter à videos_refusees.txt.
 * Avec --chercher : utilise aussi les recherches YouTube (100 par jour, 90 ici) pour les voitures sans vidéo, les plus courantes en France d'abord. À relancer un autre jour pour continuer.
 * Lancement : node --env-file=.env scripts/catalogue/videos.mjs [--chercher] [--hors-ligne]
 */
import fs from 'node:fs';
import { createServer } from 'vite';

const ICI = 'scripts/catalogue/', TITRES = '.cache/videos-titres.json', DETAILS = '.cache/videos-details.json', RECHERCHES = '.cache/videos-recherches.json', CLE = process.env.YOUTUBE_API_KEY, HORS = process.argv.includes('--hors-ligne'), MOIS = 30 * 864e5;
const lire = (f, sinon) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : sinon);
const lignes = (f) => fs.readFileSync(ICI + f, 'utf8').split(/\r?\n/).map((l) => l.replace(/#.*/, '').trim()).filter(Boolean);
async function api(ressource, params) {
  const r = await fetch(`https://www.googleapis.com/youtube/v3/${ressource}?${new URLSearchParams(params)}`, { headers: { 'x-goog-api-key': CLE }, signal: AbortSignal.timeout(20_000) });
  if (r.ok) return r.json();
  if (r.status === 404) return { items: [] };
  throw new Error(`YouTube ${r.status} : ${(await r.json().catch(() => ({}))).error?.message ?? ''}`);
}
async function enParallele(liste, n, f) { const file = [...liste]; await Promise.all(Array.from({ length: n }, async () => { while (file.length) await f(file.shift()); })); }

const chaines = lignes('chaines.txt').map((l) => l.split('|').map((x) => x.trim())), refusees = new Set(lignes('videos_refusees.txt').map((l) => l.split(/\s/)[0]));
const titres = lire(TITRES, {});
if (!HORS) {
  if (!CLE) throw new Error('YOUTUBE_API_KEY manque dans .env');
  await enParallele(chaines, 6, async ([id]) => { try {
    const c = titres[id] ?? { videos: [] }, tout = !c.date || Date.now() - c.date > MOIS, connus = new Set(tout ? [] : c.videos.map((v) => v[0])), neufs = [];
    for (let page = ''; page !== undefined; ) {
      const j = await api('playlistItems', { part: 'snippet', maxResults: 50, playlistId: `UU${id.slice(2)}`, ...(page && { pageToken: page }) });
      const lot = j.items.map((x) => [x.snippet.resourceId.videoId, x.snippet.title, Number(x.snippet.publishedAt.slice(0, 4))]).filter((v) => !connus.has(v[0]));
      neufs.push(...lot);
      page = lot.length ? j.nextPageToken : undefined;
    }
    titres[id] = { date: tout ? Date.now() : c.date, videos: tout ? neufs : [...neufs, ...c.videos] };
  } catch (e) { console.log(id, e.message); } }); // quota atteint : les titres déjà lus restent
  fs.writeFileSync(TITRES, JSON.stringify(titres));
}
const vite = await createServer({ configFile: false, server: { middlewareMode: true, watch: null, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { relierVideos } = await vite.ssrLoadModule('/src/lib/videos.ts');
const voitures = [
  ...fs.readdirSync('src/catalogue').flatMap((f) => { const j = lire(`src/catalogue/${f}`); return j.modeles.map((m) => ({ slug: m.slug, marque: j.marque, nom: m.nom, debut: m.debut, fin: m.fin, version: m.version, france: m.france })); }),
  ...fs.readdirSync('src/content/modeles').map((f) => { const m = lire(`src/content/modeles/${f}`); return { slug: f.slice(0, -5), marque: m.marque, nom: `${m.modele} ${m.generation.split(',')[0]}`, debut: m.debut, fin: m.fin }; }),
];
const recherches = lire(RECHERCHES, {});
const toutes = () => [...chaines.flatMap(([id, chaine]) => (titres[id]?.videos ?? []).filter((v) => !refusees.has(v[0])).map(([youtube, titre, annee]) => ({ youtube, titre, annee, chaine }))), ...Object.values(recherches).flat().filter((v) => !refusees.has(v.youtube))];
/** Une vidéo trouvée deux fois ne compte qu'une fois. */
const relier = () => { const vus = new Set(); return relierVideos(voitures, toutes().filter((v) => !vus.has(v.youtube) && vus.add(v.youtube))); };
let liens = relier();
if (process.argv.includes('--chercher') && !HORS) {
  const a = Map.groupBy(liens, (l) => l.slug), COURANTES = ['Renault', 'Peugeot', 'Citroën', 'Dacia', 'Volkswagen', 'Toyota', 'Ford', 'Opel', 'Audi', 'BMW', 'Mercedes-Benz', 'Fiat', 'Nissan', 'Seat', 'Skoda', 'Mini', 'Hyundai', 'Kia', 'DS', 'Volvo', 'Suzuki', 'Honda', 'Mazda', 'Alfa Romeo', 'Porsche', 'Ferrari', 'Lamborghini'];
  const file = voitures.flatMap((v) => {
    const siens = a.get(v.slug) ?? [], rang = COURANTES.indexOf(v.marque), neuf = v.debut >= 2025, ancien = v.debut < 1980;
    if (rang < 0 || (!v.france && !v.version && v.debut >= 2001)) return [];
    const nom = `${v.marque} ${v.nom.replace(/[()]/g, ' ').replace(/\b(Type|depuis)\b/g, ' ')}`.replace(/\s+/g, ' ').trim();
    return [
      ...(siens.some((l) => l.genre === 'essai') ? [] : [{ cle: `${v.slug} essai`, q: `essai ${nom}`, note: 60 + rang * 2 + (ancien ? 25 : 0) }]),
      ...(neuf || ancien || v.version || siens.some((l) => l.genre !== 'essai') ? [] : [{ cle: `${v.slug} tuto`, q: `tuto changer remplacer ${nom}`, note: rang * 3 + (v.debut < 1995 || v.debut > 2020 ? 20 : 0) }]),
    ];
  }).filter((x) => !recherches[x.cle]).sort((x, y) => x.note - y.note);
  console.log(file.length, 'recherches utiles, 90 aujourd’hui');
  let plein = false;
  await enParallele(file.slice(0, 90), 4, async ({ cle, q }) => {
    if (plein) return;
    try {
      const j = await api('search', { part: 'snippet', type: 'video', maxResults: 50, regionCode: 'FR', relevanceLanguage: 'fr', videoEmbeddable: 'true', q });
      const decoder = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[e]);
      recherches[cle] = j.items.map((x) => ({ youtube: x.id.videoId, titre: decoder(x.snippet.title), annee: Number(x.snippet.publishedAt.slice(0, 4)), chaine: decoder(x.snippet.channelTitle) })).filter((v) => /essai|avis|volant|chang|remplac|comment|tuto|d[ée]mont|vidange|r[ée]par|nettoy|purge/i.test(v.titre));
    } catch (e) { plein = true; console.log(e.message); }
  });
  fs.writeFileSync(RECHERCHES, JSON.stringify(recherches));
  liens = relier();
}
await vite.close();

const details = lire(DETAILS, {}), aLire = [...new Set(liens.map((l) => l.video.youtube))].filter((v) => !details[v] || (!HORS && Date.now() - details[v].date > MOIS));
if (!HORS) {
  await enParallele(Array.from({ length: Math.ceil(aLire.length / 50) }, (_, i) => aLire.slice(i * 50, i * 50 + 50)), 6, async (lot) => {
    for (const v of lot) details[v] = { date: Date.now() };
    for (const x of (await api('videos', { part: 'contentDetails,status,statistics', id: lot.join(','), maxResults: 50 })).items) {
      const [, h, m, s] = (x.contentDetails.duration ?? '').match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/) ?? [], z = x.contentDetails.regionRestriction ?? {};
      details[x.id] = { date: Date.now(), secondes: (h ?? 0) * 3600 + (m ?? 0) * 60 + Number(s ?? 0), vues: Number(x.statistics?.viewCount ?? 0),
        lisible: x.status.embeddable && x.status.privacyStatus === 'public' && !z.blocked?.includes('FR') && (!z.allowed || z.allowed.includes('FR')) && x.contentDetails.contentRating?.ytRating !== 'ytAgeRestricted' };
    }
  });
  fs.writeFileSync(DETAILS, JSON.stringify(details));
}

/** Les plus vues d'abord, une par chaîne tant que possible. */
function choisir(liste, n) {
  const ok = liste.filter((v) => { const d = details[v.youtube]; return d?.lisible && d.secondes >= 100 && d.secondes <= 5400; }).sort((a, b) => details[b.youtube].vues - details[a.youtube].vues);
  const vues = new Set(), une = ok.filter((v) => !vues.has(v.chaine) && vues.add(v.chaine));
  return [...une, ...ok.filter((v) => !une.includes(v))].slice(0, n).map((v) => [v.youtube, v.titre, v.chaine]);
}
const sortie = {};
for (const [slug, siens] of Map.groupBy(liens, (l) => l.slug)) {
  const x = {};
  for (const [genre, ls] of Map.groupBy(siens, (l) => l.genre)) { const c = choisir(ls.map((l) => l.video), genre === 'essai' ? 6 : 3); if (c.length) x[genre] = c; }
  if (Object.keys(x).length) sortie[slug] = x;
}
fs.writeFileSync('src/videos.json', `{\n${Object.entries(sortie).sort().map(([s, x]) => `${JSON.stringify(s)}:${JSON.stringify(x)}`).join(',\n')}\n}\n`);
const v = Object.values(sortie);
console.log(toutes().length, 'titres lus,', v.length, 'voitures sur', voitures.length, ':', v.filter((x) => x.essai).length, 'avec essai,', v.filter((x) => Object.keys(x).some((g) => g !== 'essai' && g !== 'crash')).length, 'avec tuto,', v.filter((x) => x.crash).length, 'avec crash-test');
