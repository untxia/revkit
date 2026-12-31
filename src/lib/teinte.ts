/** Teinte (0 à 360, repère OKLCH) la plus présente dans des pixels RGBA. Rien quand l'image est grise. */
export function teinteDominante(pixels: ArrayLike<number>): number | undefined {
  const cases = new Array<number>(24).fill(0), x = [...cases], y = [...cases];
  const lin = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  let total = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    const r = lin(pixels[i]), g = lin(pixels[i + 1]), b = lin(pixels[i + 2]);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    const c = Math.hypot(a, bb);
    if (c < 0.05) continue; // presque gris
    const h = (Math.atan2(bb, a) * 180) / Math.PI + 360;
    const k = Math.floor((h % 360) / 15);
    // Le milieu de la photo, où se trouve la voiture, n'est pas connu ici : une couleur vive compte plus qu'une couleur terne.
    const poids = c * c;
    cases[k] += poids; x[k] += poids * a / c; y[k] += poids * bb / c; total += poids;
  }
  if (total < pixels.length / 4 * 0.0012) return;
  const k = cases.indexOf(Math.max(...cases));
  return Math.round((Math.atan2(y[k], x[k]) * 180) / Math.PI + 360) % 360;
}
