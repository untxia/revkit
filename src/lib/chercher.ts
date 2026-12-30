/** Barre de recherche de l'accueil : retrouve une voiture par son nom, dans n'importe quel ordre (« gti 205 », « golf 8 », « r5 turbo 2 »). */
import { slug } from './recherche';

/** Nom complet, adresse, années, autres noms courants. */
export type Entree = [nom: string, lien: string, periode: string, autres?: string];

const ROMAINS = ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];
const ABREGES: Record<string, string> = { vw: 'volkswagen', merco: 'mercedes', mercedes: 'mercedes', alfa: 'alfa', chevy: 'chevrolet', lambo: 'lamborghini' };
const mots = (s: string) => slug(s).split('-').filter(Boolean);

/** Les façons d'écrire un mot tapé : « 8 » vaut « viii », « r5 » vaut « renault 5 ». */
function variantes(mot: string): string[][] {
  const r = mot.match(/^r(\d{1,2})$/)?.[1];
  return [[ABREGES[mot] ?? mot], ...(ROMAINS[Number(mot)] ? [[ROMAINS[Number(mot)]]] : []), ...(r ? [['renault', r]] : [])];
}
function note(mot: string, noms: string[], colle: string) {
  if (noms.includes(mot)) return 3;
  if (/^[ivx]+$/.test(mot)) return 0;
  if (noms.some((n) => n.startsWith(mot))) return 2;
  return mot.length > 2 && colle.includes(mot) ? 1 : 0;
}

const separer = (s: string) => s.replace(/(\p{L}{3,})(\d)/gu, '$1 $2');

export function chercher(question: string, entrees: Entree[], max = 8): Entree[] {
  // « clio5 » se lit « clio 5 ».
  const demandes = mots(separer(question)).map(variantes);
  if (!demandes.length) return [];
  return entrees
    .map((e) => {
      const nom = `${e[0]} ${e[3] ?? ''}`, noms = [...new Set([...mots(nom), ...mots(separer(nom))])], colle = mots(nom).join('');
      const notes = demandes.map((v) => Math.max(...v.map((ms) => Math.min(...ms.map((m) => note(m, noms, colle))))));
      return { e, total: notes.includes(0) ? 0 : notes.reduce((a, b) => a + b, 0), longueur: noms.length };
    })
    .filter((x) => x.total)
    .sort((a, b) => b.total - a.total || a.longueur - b.longueur)
    .slice(0, max)
    .map((x) => x.e);
}
