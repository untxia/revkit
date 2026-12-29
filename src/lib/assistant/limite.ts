/** Compteur en mémoire : freine les abus sur un serveur, mais repart de zéro à chaque redémarrage. */
export function creerLimite(max: number, dureeMs: number) {
  const passages = new Map<string, { n: number; fin: number }>();
  return (cle: string, maintenant = Date.now()) => {
    if (passages.size > 5000) for (const [k, p] of passages) if (p.fin <= maintenant) passages.delete(k);
    const p = passages.get(cle);
    if (!p || p.fin <= maintenant) {
      passages.set(cle, { n: 1, fin: maintenant + dureeMs });
      return true;
    }
    return ++p.n <= max;
  };
}
