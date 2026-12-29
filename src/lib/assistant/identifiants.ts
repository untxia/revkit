/** Plaques et numéros de série (VIN) : lecture sans aucun service extérieur. */

/**
 * Trois premiers caractères du VIN (constructeur).
 * Source : https://en.wikibooks.org/wiki/Vehicle_Identification_Numbers_(VIN_codes)/World_Manufacturer_Identifier_(WMI)
 */
const CONSTRUCTEURS: Record<string, string> = {
  VF1: 'Renault', VF3: 'Peugeot', VR3: 'Peugeot', VF7: 'Citroën', VR7: 'Citroën', VR1: 'DS Automobiles',
  UU1: 'Dacia', WVW: 'Volkswagen', WAU: 'Audi', TMB: 'Škoda', WDB: 'Mercedes-Benz', WDD: 'Mercedes-Benz',
  W1K: 'Mercedes-Benz', W0L: 'Opel', W0V: 'Opel', WF0: 'Ford', ZFA: 'Fiat', YV1: 'Volvo', VNK: 'Toyota',
  SB1: 'Toyota', KNA: 'Kia', U5Y: 'Kia', KMH: 'Hyundai', TMA: 'Hyundai', SJN: 'Nissan', WP0: 'Porsche',
  LRW: 'Tesla', '5YJ': 'Tesla', XP7: 'Tesla',
};

export type Identifiant = { type: 'plaque'; valeur: string } | { type: 'vin'; valeur: string; constructeur?: string };

/** « ma 208 ne démarre pas » a la forme d'une plaque : un petit mot, une Peugeot, un autre mot. */
export const estPhrase = (texte: string) =>
  /^(ma|la|sa|ta|de|du|un|en|et|ou|le|ce)\s+(10[4-8]|20[3-8]|30[1-9]|40[1-8]|50[4-8]|60[4-7]|80[67])\s+[a-z]{2}$/i.test(texte) && texte !== texte.toUpperCase();

/** Rend l'identifiant mis en forme, ou null si ce n'est ni une plaque française ni un VIN. */
export function lireIdentifiant(texte: string): Identifiant | null {
  const brut = texte.toUpperCase().replace(/[\s._/\-‐-―]/g, '');
  // Un VIN n'a jamais de I, O ou Q, pour éviter la confusion avec 1 et 0.
  if (/^[A-HJ-NPR-Z0-9]{17}$/.test(brut)) return { type: 'vin', valeur: brut, constructeur: CONSTRUCTEURS[brut.slice(0, 3)] };
  // Format depuis 2009 : AA-123-AA, sans I, O ni U.
  const siv = brut.match(/^([A-HJ-NP-TV-Z]{2})(\d{3})([A-HJ-NP-TV-Z]{2})$/);
  if (siv) return { type: 'plaque', valeur: siv.slice(1).join('-') };
  // Ancien format : 1234 AB 64, Corse et outre-mer compris.
  const fni = brut.match(/^(\d{1,4})([A-Z]{2,3})(\d{2}|2[AB]|97\d)$/);
  if (fni) return { type: 'plaque', valeur: fni.slice(1).join('-') };
  return null;
}
