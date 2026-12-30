import donnees from '../caracteristiques.json';

type Plage = [number, number];
export type DetailMoteur = {
  norme: 'WLTP' | 'NEDC'; boites?: string[]; consoL?: Plage; consoKwh?: Plage; autonomieKm?: Plage; co2?: Plage; poidsKg?: Plage; chevauxFiscaux?: Plage; cylindreeCm3?: Plage;
};
/** Généré par scripts/catalogue/caracteristiques.mjs. Tout est facultatif : une valeur absente n'a pas été trouvée. */
export type Caracteristiques = {
  /** Titre de l'article Wikipédia d'où viennent les valeurs (sauf `details`). */
  article?: string;
  longueur?: Plage; largeur?: Plage; hauteur?: Plage; empattement?: Plage; poids?: Plage; vitesse?: Plage; acceleration?: Plage;
  coffre?: string; carrosserie?: string; puissance?: string; couple?: string; autonomie?: string; conso?: string; transmission?: string; boite?: string; suspension?: string; freins?: string;
  ncap?: number; ncapAnnee?: string; moteurs?: string[]; pneus?: string[]; phares?: string[];
  /** Chiffres officiels, par identifiant de moteur. */
  details?: Record<string, DetailMoteur>;
};
export const caracteristiques = (slug: string): Caracteristiques => (donnees as unknown as Record<string, Caracteristiques>)[slug] ?? {};

const fr = (n: number, d = 0) => n.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: Math.max(d, 1) });
/** « 4,05 m », « 1 220 à 1 495 kg ». */
export const plage = ([a, b]: Plage, unite: string, d = 0) => (a === b ? `${fr(a, d)} ${unite}` : `${fr(a, d)} à ${fr(b, d)} ${unite}`);
export const metres = ([a, b]: Plage) => { const m = (n: number) => (n / 1000).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return a === b || m(a) === m(b) ? `${m(a)} m` : `${m(a)} à ${m(b)} m`; };
/** Ajoute l'unité quand le texte de Wikipédia n'en a pas : « 145 à 325 » → « 145 à 325 ch ». */
export const avecUnite = (texte: string, unite: string) => (/^(\([^)]*\) )?(de )?[\d\s,.]+((à|-|–) [\d\s,.]+)?$/i.test(texte) ? `${texte} ${unite}` : texte);

/** Pose l'unité derrière chaque valeur d'un texte, une seule fois par intervalle. */
function poserUnite(net: string, unite: string) {
  // Un nombre n'est pas un volume quand il compte des portes ou des places, ou quand il fait partie d'un nom (C4, 4x4, 308 :, z4).
  return net.replace(/(?<![\w,.])\d+(?:[.,]\d+)?(?!\w|[.,]\d|\/\d+ ?(?:p|portes|places)\b| ?(?:%|:|p\b|portes|places))/g, (n, i: number) => {
    const avant = net.slice(0, i), apres = net.slice(i + n.length);
    if (/(?:Phase|Quest|C\d|z4Mr mini) $/i.test(avant) && Number(n) < 10) return n;
    const beau = n.includes('.') || n.includes(',') ? n.replace('.', ',') : Number(n).toLocaleString('fr-FR').replace(/\s/g, ' ');
    // « 380 à 425 L » : l'unité une seule fois, à la fin.
    return /^ ?(?:à|ou|et|\/|-|–|\+) ?\d+(?![\w.,])(?! ?(?:%|:|portes|places))/.test(apres) ? beau : `${beau} ${unite}`;
  });
}
/** Volume de coffre écrit par Wikipédia, toujours en litres : « Berline : 352 dm » → « Berline : 352 L » (1 dm³ = 1 L). */
export function enLitres(texte: string) {
  const net = texte.replace(/=/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/(\d)[  .](?=\d{3}(?!\d))/g, '$1')
    .replace(/(\d) ?(?:dm³|dm3|dm|litres?|l)(?![\w³])(?! ?(?:Living|:))/gi, '$1')
    .replace(/\) (?:dm³|dm3|dm)(?!\w)/g, ')').replace(/frunk/gi, 'Coffre avant').replace(/\(([^)]*)$/, '($1)');
  const avec = poserUnite(net, 'L');
  // « 270 L (920 L) » : l'infobox donne entre parenthèses le volume banquette rabattue.
  return avec.replace(/^([^()]*\d L) \((?:de )?([\d /à]+ L)\)$/, '$1, $2 sièges rabattus').replace(/^(?:de|De) (?=\d)/, '');
}

/** Autonomie écrite par Wikipédia : « 420 à 500 » → « 420 à 500 km ». */
export const enKm = (texte: string) => poserUnite(texte.replace(/\s+/g, ' ').replace(/(\d) (?=\d{3}(?!\d))/g, '$1').replace(/(\d) ?km\b/gi, '$1').trim(), 'km');

/** Réservoir supposé quand on ne connaît pas le vrai. */
export const RESERVOIR_SUPPOSE = 50;
/** Kilomètres avec un plein, arrondis à la dizaine. La consommation la plus forte donne le plus petit chiffre. */
export const kmParPlein = ([a, b]: Plage, litres: number): Plage => [Math.round((10 * litres) / b) * 10, Math.round((10 * litres) / a) * 10];
/** « 5,4 - 6,5 » → [5.4, 6.5]. Rien si le texte dit autre chose, ou si le chiffre est celui d'une rechargeable. */
export function lireConso(texte = ''): Plage | undefined {
  const m = texte.match(/^(?:de )?(\d+(?:[.,]\d+)?)(?: ?(?:à|-|–|ou) ?(\d+(?:[.,]\d+)?))?(?: ?L\/100 ?km)?$/i);
  if (!m) return;
  const n = [m[1], m[2] ?? m[1]].map((x) => Number(x.replace(',', '.'))).sort((x, y) => x - y) as Plage;
  return n[0] >= 3 && n[1] <= 40 ? n : undefined;
}
/** Consommation à utiliser pour un moteur, ou rien quand le calcul serait faux (électrique, rechargeable). */
export function consoPlein(energie: string, conso?: Plage): Plage | undefined {
  if (!conso || conso[0] < 3 || energie === 'Électrique' || energie === 'Hybride rechargeable') return;
  // Les fichiers officiels mélangent essence et GPL ; on roule au GPL avec la plus forte des deux.
  return energie === 'GPL' ? [conso[1], conso[1]] : conso;
}

/** « 205/55 R16 » expliqué. */
export function lirePneu(taille: string) {
  const [, l, h, d] = taille.match(/(\d+)\/(\d+) R(\d+)/)!;
  return { largeur: l, flanc: h, jante: d };
}
