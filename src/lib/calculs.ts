/** Calculs repris dans le navigateur : sans les données, trop lourdes à envoyer (caracteristiques.ts). */
export type Plage = [number, number];
const fr = (n: number, d = 0) => n.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: Math.max(d, 1) });
/** « 4,05 m », « 1 220 à 1 495 kg ». */
export const plage = ([a, b]: Plage, unite: string, d = 0) => (a === b ? `${fr(a, d)} ${unite}` : `${fr(a, d)} à ${fr(b, d)} ${unite}`);
/** Kilomètres avec un plein, arrondis à la dizaine. La consommation la plus forte donne le plus petit chiffre. */
export const kmParPlein = ([a, b]: Plage, litres: number): Plage => [Math.round((10 * litres) / b) * 10, Math.round((10 * litres) / a) * 10];
