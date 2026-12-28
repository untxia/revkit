/** Lit une couleur de theme.css, pour ce qui ne passe pas par le CSS (manifeste, balises meta). */
export function couleur(css: string, nom: string): string {
  const valeur = css.match(new RegExp(`--rk-${nom}:\\s*(#[0-9a-fA-F]{6})`))?.[1];
  if (!valeur) throw new Error(`Couleur --rk-${nom} absente de theme.css ou pas en hexadécimal`);
  return valeur;
}
