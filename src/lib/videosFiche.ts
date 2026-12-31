/** Vidéos trouvées pour une fiche (`src/videos.json`, écrit par scripts/catalogue/videos.mjs). À part de videos.ts pour que la fiche ne charge pas les règles de tri. */
import VIDEOS from '../videos.json';

type Ligne = [youtube: string, titre: string, chaine: string];
/** Les titres de YouTube sont pleins d'émojis et de mentions de marque. */
const propre = (s: string) => s.replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}]/gu, '').replace(/\[?(TUTORIEL )?AUTODOC\]?/g, '').replace(/\s+([,.])/g, '$1').replace(/\s+/g, ' ').trim();

export function videosDe(slug: string) {
  const { essai = [], crash = [], ...taches } = ((VIDEOS as unknown as Record<string, Record<string, Ligne[]>>)[slug] ?? {});
  const lire = ([youtube, titre, chaine]: Ligne) => ({ youtube, titre: propre(titre), chaine });
  return { essais: essai.map(lire), crash: crash.map(lire), tutos: Object.entries(taches).flatMap(([t, l]) => l.map((v) => ({ ...lire(v), themes: [t] }))) };
}
