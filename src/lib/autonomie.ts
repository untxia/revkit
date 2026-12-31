/** Autonomie d'une voiture, toutes énergies. Électrique : chiffre publié. Essence, diesel, GPL, hybride : calcul, plein ÷ consommation. */
import { RESERVOIR_SUPPOSE, consoPlein, enKm, kmParPlein, lireConso, plage, type Caracteristiques } from './caracteristiques';
import type { Moteur } from './recherche';

type Source = { nom: string; url: string };
/** Réservoirs relevés à la main (29/12/2026), par adresse de fiche. */
export const RESERVOIRS: Record<string, { litres: number; note: string; source: Source }> = {
  'renault-clio-vi': { litres: 39, note: 'version essence TCe 115', source: { nom: 'Auto-data', url: 'https://www.auto-data.net/fr/renault-clio-vi-phase-i-1.2-tce-115hp-55625' } },
  'peugeot-208-2': { litres: 44, note: 'versions PureTech', source: { nom: 'L’argus', url: 'https://www.largus.fr/fiche-technique/Peugeot/208/II/2020/Berline/12+PureTech+100ch+S&S+Allure+Pack+EAT8-2339438.html' } },
  'peugeot-208-ii-depuis-2023': { litres: 44, note: 'versions PureTech', source: { nom: 'L’argus', url: 'https://www.largus.fr/fiche-technique/Peugeot/208/II/2020/Berline/12+PureTech+100ch+S&S+Allure+Pack+EAT8-2339438.html' } },
  'dacia-sandero-3': { litres: 50, note: 'versions essence', source: { nom: 'Fiches-auto', url: 'https://www.fiches-auto.fr/fiche-technique-dacia/specs-671-technique-dacia-sandero-3.php' } },
  'volkswagen-golf-8': { litres: 50, note: 'moteurs de 150 ch ; 45 L sur les 1.5 eTSI 116 et 130', source: { nom: 'AutoScout24', url: 'https://www.autoscout24.be/fr/voiture/caracteristiques-techniques/volkswagen/golf/golf-1-5-etsi-r-line-dsg-berline-essence-sans-plomb-21127/' } },
};
/** Autonomies électriques WLTP absentes de Wikipédia, relevées à la main (29/12/2026). */
const PUBLIEES: Record<string, { km: string; note: string; source: Source }> = {
  'renault-5-electrique': { km: '305 à 430 km', note: 'selon la batterie, norme WLTP', source: { nom: 'Renault', url: 'https://www.renault.fr/faq-vehicules/r5-e-tech-electrique/autonomie.html' } },
  'alpine-a290': { km: '364 à 380 km', note: '380 km en 180 ch, 364 km en 220 ch, norme WLTP', source: { nom: 'Automobile Propre', url: 'https://www.automobile-propre.com/voitures/alpine-a290-electrique/fiche-technique/' } },
};

export type Autonomie = {
  /** À montrer en haut de la fiche. */
  court?: string;
  publiee?: { km: string; note?: string; source?: Source };
  /** Un moteur (ou toute la voiture) et sa consommation, pour le calcul. */
  calculs: { id: string; nom: string; energie: string; conso: [number, number]; km: string }[];
  electriques: { nom: string; km: string }[];
  reservoir: { litres: number; note?: string; source?: Source };
};

export function autonomie(slug: string, c: Caracteristiques, moteurs: Moteur[], electrique: boolean): Autonomie {
  const reservoir = RESERVOIRS[slug] ?? { litres: RESERVOIR_SUPPOSE };
  const km = (conso: [number, number]) => `≈ ${plage(kmParPlein(conso, reservoir.litres), 'km')}`;
  const calculs = moteurs.flatMap((m) => {
    const conso = consoPlein(m.energie, c.details?.[m.id]?.consoL);
    return conso ? [{ id: m.id, nom: m.nom, energie: m.energie, conso, km: km(conso) }] : [];
  });
  const conso = !calculs.length && !electrique ? lireConso(c.conso) : undefined;
  if (conso) calculs.push({ id: '', nom: 'Toutes versions', energie: '', conso, km: km(conso) });
  const electriques = moteurs.flatMap((m) => { const a = c.details?.[m.id]?.autonomieKm; return a ? [{ nom: m.nom, km: plage(a, 'km') }] : []; });
  const publiee = PUBLIEES[slug] ?? (c.autonomie ? { km: enKm(c.autonomie) } : undefined);
  const bornes = calculs.length ? ([Math.min(...calculs.map((x) => x.conso[0])), Math.max(...calculs.map((x) => x.conso[1]))] as [number, number]) : undefined;
  const officielles = moteurs.flatMap((m) => c.details?.[m.id]?.autonomieKm ?? []);
  const court = publiee && publiee.km.length < 28 ? publiee.km
    : electrique && officielles.length ? plage([Math.min(...officielles), Math.max(...officielles)], 'km')
    : bornes && km(bornes);
  return { court, publiee, calculs, electriques, reservoir };
}
