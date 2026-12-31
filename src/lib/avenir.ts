/**
 * Futures sorties, toujours à jour : la liste « Upcoming car models » de Wikipédia et les annonces de la presse auto (flux RSS publics).
 * Lu par /api/a-venir à chaque visite, et par scripts/catalogue/avenir.mjs pour la copie de secours `src/a-venir.json`.
 */
export type Future = { nom: string; annee?: number; lien: string };
export type Annonce = { titre: string; lien: string; source: string; date: string };
export type AVenir = { voitures: Future[]; annonces: Annonce[]; date: string };

const AGENT = { 'user-agent': 'vehicle-catalogue-script/1.0' };
const FLUX = [
  { source: 'Auto Plus', url: 'https://www.autoplus.fr/feed' },
  { source: 'L’Auto-Journal', url: 'https://www.autojournal.fr/feed' },
  { source: 'Le Nouvel Automobiliste', url: 'https://lenouvelautomobiliste.fr/feed/' },
];
const MARQUE = /\b(Abarth|Alfa Romeo|Alpine|Aion|Aston Martin|Audi|Bentley|BMW|Bugatti|BYD|Changan|Chery|Citro[eë]n|Cupra|Dacia|Deepal|Denza|DS|Ferrari|Fiat|Ford|Forthing|Geely|Genesis|Honda|Hongqi|Hyundai|iCaur|Jaecoo|Jaguar|Jeep|Kia|Lamborghini|Lancia|Land Rover|Leapmotor|Lexus|Lotus|Lynk & Co|Maserati|Mazda|McLaren|Mercedes|MG|Mini|Mitsubishi|Nio|Nissan|Omoda|Opel|Peugeot|Polestar|Porsche|Renault|Rolls-Royce|Seat|Skoda|Škoda|Smart|Subaru|Suzuki|Tesla|Toyota|Volkswagen|Volvo|Xiaomi|Xpeng|Zeekr)\b/;
const NOUVEAU = /\bnouve(?:lle|au|autés?)\b|\bfutur(?:e|es|s)?\b|\bprochaine?s?\b|dévoil|révél|\bfuité|\barrive|\bretour\b|prépare|premières? (?:photos?|images?|infos?)|Salon de/i;
const HORS_SUJET = /préparateur|retour sur|fonctionnalité|occasion|taxe|malus|amende|rappel|Amazon|promo|bon plan|-\d+ ?%|usines?\b|vend(?:ues?|re)\b|ventes?\b|batteries?\b.*(?:démont|feu)|essai\b/i;

const ENTITES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '’', nbsp: ' ' };
const texte = (s = '') => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&#(x?)([\da-f]+);/gi, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10))).replace(/&(\w+);/g, (tout, e) => ENTITES[e] ?? tout).trim();

/** Garde les annonces de nouveaux modèles : une marque et un mot qui parle de nouveauté. */
export function lireFlux(xml: string, source: string): Annonce[] {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].flatMap(([, x]) => {
    const champ = (n: string) => texte(x.match(new RegExp(`<${n}>([\\s\\S]*?)</${n}>`))?.[1]);
    const titre = champ('title'), lien = champ('link'), date = new Date(champ('pubDate'));
    if (!lien.startsWith('https://') || Number.isNaN(date.getTime()) || !MARQUE.test(titre) || !NOUVEAU.test(titre) || HORS_SUJET.test(titre)) return [];
    return [{ titre, lien, source, date: date.toISOString() }];
  });
}

/** Une voiture déjà produite (« 2026–present ») n'est plus une future sortie. */
export function lireFuture(titre: string, wikitexte: string, maintenant = new Date().getFullYear()): Future | undefined {
  const production = (wikitexte.match(/\|\s*production\s*=([^\n]*)/)?.[1] ?? '').replace(/<!--.*?-->|<ref.*?<\/ref>|<ref[^>]*\/>/g, '');
  if (/\d{4}\s*[–-]\s*present/i.test(production)) return;
  const annee = Number(production.match(/\b20\d\d\b/)?.[0]);
  return { nom: titre.replace(/\s*\(.*\)$/, ''), ...(annee >= maintenant && { annee }), lien: `https://en.wikipedia.org/wiki/${encodeURIComponent(titre.replaceAll(' ', '_'))}` };
}

async function lireWikipedia(appel: typeof fetch): Promise<Future[]> {
  const voitures: Future[] = [];
  let suite: Record<string, string> = {};
  do {
    const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', generator: 'categorymembers', gcmtitle: 'Category:Upcoming car models', gcmnamespace: '0', gcmlimit: '50', prop: 'revisions', rvprop: 'content', rvslots: 'main', rvsection: '0', ...suite });
    const r = await appel(`https://en.wikipedia.org/w/api.php?${q}`, { headers: AGENT, signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`Wikipédia ${r.status}`);
    const j = (await r.json()) as { query?: { pages: { title: string; revisions?: { slots: { main: { content: string } } }[] }[] }; continue?: Record<string, string> };
    for (const p of j.query?.pages ?? []) { const v = lireFuture(p.title, p.revisions?.[0].slots.main.content ?? ''); if (v) voitures.push(v); }
    suite = j.continue ?? {};
  } while (suite.gcmcontinue);
  return voitures.sort((a, b) => (a.annee ?? 9999) - (b.annee ?? 9999) || a.nom.localeCompare(b.nom, 'fr'));
}

/** Une source en panne n'empêche pas les autres ; sans aucune réponse de Wikipédia, erreur : la copie de secours reste affichée. */
export async function chercherAVenir(appel: typeof fetch = fetch): Promise<AVenir> {
  const presse = Promise.all(FLUX.map(async ({ source, url }) => {
    try {
      const r = await appel(url, { headers: AGENT, signal: AbortSignal.timeout(8000) });
      return r.ok ? lireFlux(await r.text(), source) : [];
    } catch { return []; }
  }));
  const [voitures, annonces] = await Promise.all([lireWikipedia(appel), presse]);
  return { voitures, annonces: annonces.flat().sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 18), date: new Date().toISOString() };
}
