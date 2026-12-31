/**
 * Vidéos officielles des crash-tests, lues sur le site d'Euro NCAP (une page par voiture testée, depuis 2016 environ).
 * Écrit src/crashtests.json : page Euro NCAP, marque, modèle, année du test et vidéo YouTube. Le lien avec nos voitures se fait dans src/lib/crashtests.ts.
 * Reprend où il s'est arrêté : une page déjà lue n'est pas relue. Lancement : node scripts/catalogue/crashtests.mjs
 */
import fs from 'node:fs';

const SORTIE = 'src/crashtests.json', AGENT = { 'user-agent': 'vehicle-catalogue-script/1.0' };
const faits = fs.existsSync(SORTIE) ? JSON.parse(fs.readFileSync(SORTIE)) : [];
// Vidéos disparues de YouTube : la page est relue, au cas où Euro NCAP aurait remis la vidéo.
const refusees = fs.readFileSync('scripts/catalogue/videos_refusees.txt', 'utf8');
const plan = await (await fetch('https://www.euroncap.com/sitemap.xml', { headers: AGENT })).text();
const pages = [...plan.matchAll(/<loc>(https:\/\/www\.euroncap\.com\/assessments\/([^/<]+)\/([^/<]+)\/([^/<]+)\/)<\/loc>/g)].map(([, page, marque, modele]) => ({ page, marque, modele: decodeURIComponent(modele.replaceAll('+', ' ')) }));
const lues = new Set(faits.filter((x) => !x.youtube || !refusees.includes(x.youtube)).map((x) => x.page)), file = pages.filter((p) => !lues.has(p.page));
const fin = Date.now() + 100_000;

/** Une page pèse plus d'un mégaoctet, mais la vidéo et le titre sont au début : on arrête de lire dès qu'on les a. */
async function lire(p) {
  const arret = new AbortController(), r = await fetch(p.page, { headers: AGENT, signal: arret.signal });
  if (!r.ok) return;
  let t = '', d = new TextDecoder();
  for await (const bout of r.body) {
    t += d.decode(bout, { stream: true });
    if (/img\.youtube\.com\/vi\/[\w-]{11}/.test(t) && /<\/title>/.test(t) && /<h1[\s\S]*?<\/h1>/.test(t)) break;
  }
  arret.abort();
  const video = t.match(/img\.youtube\.com\/vi\/([\w-]{11})/)?.[1];
  const titre = `${t.match(/<title[^>]*>([^<]*)/)?.[1] ?? ''} ${t.match(/<h1[\s\S]*?<\/h1>/)?.[0].replace(/<[^>]+>/g, ' ') ?? ''}`.replace(/\s+/g, ' ').trim();
  return { ...p, titre, annee: Number(titre.match(/\b(20[0-3]\d) Safety/)?.[1] ?? t.replace(/<[^>]+>/g, ' ').match(/\b(20[0-3]\d)\s+(?:Standard|With)/)?.[1] ?? titre.replace(' 2008', '').match(/\b20[0-3]\d\b/)?.[0]) || undefined, youtube: video };
}
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let p; Date.now() < fin && (p = file.shift()); ) { const x = await lire(p).catch(() => undefined); if (x) { const i = faits.findIndex((y) => y.page === x.page); if (x.youtube && refusees.includes(x.youtube)) delete x.youtube; if (i < 0) faits.push(x); else faits[i] = x; } }
}));
faits.sort((a, b) => (a.page < b.page ? -1 : 1));
fs.writeFileSync(SORTIE, `[\n${faits.map((x) => JSON.stringify(x)).join(',\n')}\n]\n`);
console.log(faits.length, 'pages lues sur', pages.length, ',', faits.filter((x) => x.youtube).length, 'avec vidéo,', faits.filter((x) => x.annee).length, 'avec année');
