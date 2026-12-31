/**
 * Coffre des voitures qui existent en 7 places, en litres, relevé à la main avec sa source (29/12/2026). Clé : adresse de la fiche.
 * Passe avant le volume de Wikipédia. Une configuration absente n'a pas été trouvée.
 */
import { enLitres } from './caracteristiques';

type Config = { places: string; litres: string };
type Releve = { configs: Config[]; note?: string; sources: { nom: string; url: string }[] };
const c = (places: string, litres: string): Config => ({ places, litres });
const wiki = (titre: string) => ({ nom: 'Wikipédia', url: `https://fr.wikipedia.org/wiki/${encodeURIComponent(titre.replaceAll(' ', '_'))}` });
const SEPT = '7 places occupées', CINQ = '5 places (3e rangée rabattue)', DEUX = '2 places (tout rabattu)';

export const COFFRES: Record<string, Releve> = {
  'peugeot-5008-iii': { configs: [c(SEPT, '259 L'), c(CINQ, '748 L'), c(DEUX, '1 815 L')], sources: [{ nom: 'La Tribune Auto', url: 'https://www.latribuneauto.com/evaluations-automobiles/PEUG-5008-TT-24-147894/espace' }, wiki('Peugeot 5008 III')] },
  'peugeot-5008-ii': { configs: [c(SEPT, '166 L'), c(CINQ, '780 L')], sources: [{ nom: 'Automobile Dimension', url: 'https://fr.automobiledimension.com/modele/peugeot/5008' }] },
  'dacia-jogger': { configs: [c(SEPT, '160 L'), c(CINQ, '565 L'), c('Version 5 places', '708 L'), c('Au maximum', '1 819 L')], sources: [{ nom: 'Dacia', url: 'https://www.dacia.ie/cars/jogger/dimensions-modularity.html' }, { nom: 'Vivacar', url: 'https://www.vivacar.fr/voitures/dacia/jogger/coffre-et-dimensions' }] },
  'dacia-lodgy': { configs: [c(SEPT, '207 L'), c(CINQ, '634 L'), c('Version 5 places', '827 L'), c('Au maximum', '2 617 L')], sources: [{ nom: 'La Tribune Auto', url: 'https://www.latribuneauto.com/evaluations-automobiles/DACI-LOD7-MO-17-91774/espace' }, { nom: 'Vivacar', url: 'https://www.vivacar.fr/voitures/dacia/lodgy/coffre-et-dimensions' }] },
  'skoda-kodiaq-i': { configs: [c(SEPT, '270 L'), c(CINQ, '630 L')], sources: [{ nom: 'La Tribune Auto', url: 'https://www.latribuneauto.com/evaluations-automobiles/SKOD-KOD7-TT-21-118607/espace' }] },
  'skoda-kodiaq-ii': { configs: [c(SEPT, '340 L'), c(CINQ, '845 L'), c('Au maximum', '2 105 L')], sources: [{ nom: 'BYmyCAR', url: 'https://www.bymycar.fr/webzine/dimensions-confort-interieur-du-skoda-kodiaq/' }, wiki('Škoda Kodiaq II')] },
  'volkswagen-touran': { configs: [c(SEPT, '137 L'), c(CINQ, '743 L')], note: 'Volumes du Touran vendu à partir de 2015.', sources: [{ nom: 'L’argus', url: 'https://www.largus.fr/geneve/volkswagen-touran-2015-nous-sommes-montes-a-bord-5979384.html' }] },
  'renault-espace-vi': { configs: [c(SEPT, '159 L'), c(CINQ, '477 à 677 L'), c('Version 5 places', '581 à 777 L')], note: 'Les deux valeurs dépendent de la position de la banquette coulissante.', sources: [{ nom: 'UFC-Que Choisir', url: 'https://www.quechoisir.org/actualite-renault-espace-2023-premieres-impressions-n108286/' }] },
  'tesla-model-y': { configs: [c(SEPT, '381 L'), c(CINQ, '894 L'), c('Version 5 places', '854 L'), c('Au maximum, version 7 places', '2 094 L')], note: 'La version 7 places est une option, pas proposée tous les ans.', sources: [{ nom: 'Presse-citron', url: 'https://www.presse-citron.net/model-y-tesla-vous-pouvez-enfin-acheter-variante-7-places-france/' }] },
  'mercedes-benz-classe-glb': { configs: [c(SEPT, '130 à 179 L'), c('5 places', '560 L'), c(DEUX, '1 755 L')], note: 'Pour 7 places, les sources donnent 130 L ou 179 L.', sources: [{ nom: 'La Tribune Auto', url: 'https://www.latribuneauto.com/evaluations-automobiles/MERC-GLB-TT-19-107754/pratique' }, { nom: 'Automobile Dimension', url: 'https://fr.automobiledimension.com/modele/mercedes-benz/glb' }] },
  'volvo-xc90': { configs: [c(SEPT, '310 à 314 L'), c(CINQ, '692 à 721 L')], note: 'Volumes du XC90 vendu à partir de 2015.', sources: [{ nom: 'Automobile Dimension', url: 'https://fr.automobiledimension.com/modele/volvo/xc90' }] },
  'kia-sorento': { configs: [c(SEPT, '187 L'), c(CINQ, '608 L')], note: 'Volumes du Sorento vendu à partir de 2020.', sources: [{ nom: 'Automobile Dimension', url: 'https://fr.automobiledimension.com/modele/kia/sorento' }] },
  'nissan-x-trail': { configs: [c(SEPT, '177 à 198 L'), c(CINQ, '485 L'), c('Version 5 places', '575 L')], note: 'Volumes du X-Trail vendu à partir de 2022.', sources: [{ nom: 'Automobile Dimension', url: 'https://fr.automobiledimension.com/modele/nissan/x-trail' }] },
  'seat-tarraco': { configs: [c('7 places', '230 L'), c('5 places', '700 L')], sources: [wiki('Seat Tarraco')] },
  'renault-triber': { configs: [c('7 places', '84 L'), c('5 places', '625 L')], sources: [wiki('Renault Triber')] },
  'mercedes-benz-eqs-suv': { configs: [c('7 places', '195 L'), c('5 places', '565 L'), c('2 places', '2 100 L')], sources: [wiki('Mercedes-Benz EQS SUV')] },
};

/** Pour le haut de la fiche : une valeur courte, ou rien. */
export function coffreCourt(slug: string, texte?: string, litres?: number) {
  const configs = COFFRES[slug]?.configs;
  const cinq = configs?.find((x) => x.places.startsWith('5 places')), sept = configs?.find((x) => x.places.startsWith('7 places'));
  if (cinq && sept) return `${cinq.litres} (5 pl.), ${sept.litres} (7 pl.)`;
  const net = litres ? `${litres} L` : texte && enLitres(texte).split(', ')[0];
  return net && net.length < 24 ? net : undefined;
}
