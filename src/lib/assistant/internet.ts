/** Seul fichier de l'assistant qui sort de RevKit. Ne sert que si YOUTUBE_API_KEY est remplie. */
import { nomModele } from '../recherche';
import type { Modele } from './comprendre';
import { titreConvient, type VideoApprise } from './repondre';
import { theme, type IdTheme } from './themes';

const entites: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };
const decoder = (s: string) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, e: string) => entites[e]);

/** YouTube reçoit le modèle et le sujet, jamais la question de la personne. */
export async function chercherVideos(m: Modele, t: IdTheme, cle: string, appel: typeof fetch = fetch): Promise<VideoApprise[]> {
  const url = new URL('https://www.googleapis.com/youtube/v3/search');
  url.search = new URLSearchParams({
    part: 'snippet', type: 'video', maxResults: '10', regionCode: 'FR', relevanceLanguage: 'fr',
    q: `${m.marque} ${nomModele(m).split(',')[0]} ${theme(t).nom}`, key: cle,
  }).toString();
  const r = await appel(url, { signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error(`YouTube ${r.status}`);
  const j = (await r.json()) as { items?: { id: { videoId: string }; snippet: { title: string } }[] };
  return (j.items ?? [])
    .map((v) => ({ slug: m.slug, theme: t, titre: decoder(v.snippet.title), url: `https://www.youtube.com/watch?v=${v.id.videoId}` }))
    .filter((v) => titreConvient(v.titre, m, t))
    .slice(0, 3);
}
