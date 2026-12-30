import type { Memoire } from './memoire';
import type { VideoApprise } from './repondre';
import type { IdTheme } from './themes';

/** Vidéos déjà trouvées, sinon une recherche YouTube si elle est possible. Sans `chercher`, rien ne sort de RevKit. */
export async function videosPour(memoire: Memoire, slug: string, theme: IdTheme, chercher?: () => Promise<VideoApprise[]>): Promise<VideoApprise[]> {
  const deja = await memoire.videosDe(slug, theme);
  if (deja.length || !chercher || !(await memoire.peutChercher(slug, theme))) return deja;
  try {
    await memoire.apprendreVideos(await chercher());
  } catch (e) {
    await memoire.annulerRecherche(slug, theme);
    throw e;
  }
  return memoire.videosDe(slug, theme);
}
