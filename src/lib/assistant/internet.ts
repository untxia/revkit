/** Seul fichier de RevKit qui interroge YouTube. Ne sert que si YOUTUBE_API_KEY est remplie. */
import { nomModele } from '../recherche';
import { nomCherche, slugVoiture, titreDeVoiture, type Voiture } from './catalogue';
import { comprendre, type Modele } from './comprendre';
import { titreConvient, type VideoApprise } from './repondre';
import { theme, type IdTheme } from './themes';

const entites: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };
const decoder = (s = '') => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, e: string) => entites[e]);

/**
 * YouTube reçoit la voiture et le sujet, jamais la question de la personne.
 * Une recherche coûte autant avec 5 ou 50 résultats : on en demande assez pour trier sur le titre.
 */
async function chercher(slug: string, nom: string, t: IdTheme, cle: string, convient: (titre: string) => boolean, appel: typeof fetch): Promise<VideoApprise[]> {
  const url = new URL('https://www.googleapis.com/youtube/v3/search');
  url.search = new URLSearchParams({
    part: 'snippet', type: 'video', maxResults: '25', regionCode: 'FR', relevanceLanguage: 'fr', videoEmbeddable: 'true', safeSearch: 'strict',
    q: `${nom} ${theme(t).nom}`, key: cle,
  }).toString();
  const r = await appel(url, { signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error(`YouTube ${r.status}`);
  const j = (await r.json()) as { items?: { id: { videoId: string }; snippet: { title: string; channelTitle?: string } }[] };
  return (j.items ?? [])
    .map((v) => ({ slug, theme: t, titre: decoder(v.snippet.title), chaine: decoder(v.snippet.channelTitle), url: `https://www.youtube.com/watch?v=${v.id.videoId}` }))
    .filter((v) => convient(v.titre))
    .slice(0, 6);
}

/** Une des voitures avec vidéos choisies à la main. */
export const chercherVideos = (m: Modele, t: IdTheme, cle: string, appel: typeof fetch = fetch) =>
  chercher(m.slug, `${m.marque} ${nomModele(m).split(',')[0]}`, t, cle, (titre) => titreConvient(titre, m, t), appel);

/** Une voiture du catalogue complet. */
export const chercherVideosVoiture = (v: Voiture, t: IdTheme, cle: string, catalogue: Voiture[], appel: typeof fetch = fetch) =>
  chercher(slugVoiture(v), nomCherche(v), t, cle, (titre) => comprendre(titre, []).themes.includes(t) && titreDeVoiture(titre, v, catalogue), appel);
