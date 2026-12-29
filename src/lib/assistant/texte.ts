const VIDES = new Set((
  'a ai ait alors as au aux avec avoir bien c ca car ce cela ces cet cette chez comme comment connaitre d dans de des dois doit donc du elle en es est et etre eu ' +
  'fait faire faut fois il ils j je l la le les leur lui m ma mais me mes moi mon n ne nos notre nous on ou par pas peu peut peux plus pour pourquoi pourrais ' +
  'qu quand que quel quelle quelles quels qui quoi s sa sais savoir se ses si son sont sur svp stp t ta te tes toi ton tout tres trop tu un une va vais vers voudrais vous veux y ' +
  'aimerais besoin chercher cherche changer changement remplacer remplacement refaire trouver trouve voir montrer montre tuto tutoriel video videos voiture vehicule auto modele ' +
  'acheter prendre mettre fais ete cest jai quelqu avant arriere neuf neuve bon bonne'
).split(' '));
/** Mots trop courants pour compter seuls, mais utiles dans une expression connue. */
export const estVide = (m: string) => VIDES.has(m) || m.length < 2;

/** Minuscules, sans accents, singulier : « Plaquettes » devient « plaquette ». */
export const mots = (texte: string): string[] =>
  (texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[a-z0-9]+/g) ?? [])
    .map((m) => (m.length > 3 && /[a-z][sx]$/.test(m) && !/(ss|[^e]us|is)$/.test(m) ? m.slice(0, -1) : m));

/** Distance de frappe, lettres inversées comprises. */
function distance(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}

/** Mots courants à une lettre d'une voiture ou d'une pièce : « capteur » n'est pas « Captur ». */
const EXACTS = new Set(['voyant', 'volant', 'capteur', 'culasse', 'classe']);

/** Une cylindrée (« 1.6 ») ou une taille de pneu (« 205/55 R16 ») n'est ni un modèle ni une génération. */
export const sansMesures = (texte: string) => texte.replace(/\b\d{3}[\s/]+\d{2}[\s/]*z?r\s*\d{2}\b/gi, ' ').replace(/\b\d[.,]\d\b/g, ' ');

/** Même mot, à une faute près dès 5 lettres et deux dès 9. La première lettre doit être bonne. */
export function proche(a: string, b: string) {
  if (a === b) return true;
  const court = Math.min(a.length, b.length);
  if (court < 5 || EXACTS.has(a) || EXACTS.has(b) || a[0] !== b[0] || /\d/.test(a + b)) return false;
  const max = court >= 9 ? 2 : 1;
  return Math.abs(a.length - b.length) <= max && distance(a, b) <= max;
}

/** Numéros de génération : « Clio V », « Golf VIII ». */
export const ROMAINS: Record<string, string> = { i: '1', ii: '2', iii: '3', iv: '4', v: '5', vi: '6', vii: '7', viii: '8', ix: '9' };
