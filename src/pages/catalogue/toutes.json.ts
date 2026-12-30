import type { APIRoute } from 'astro';
import type { Entree } from '../../lib/chercher';
import { periode } from '../../lib/recherche';
import { parMarque } from '../../lib/vehicules';

export const prerender = true;
/** Noms sous lesquels on cherche une voiture que Wikipédia appelle autrement. */
const AUTRES_NOMS: Record<string, string> = { '/voitures/renault-supercinq-gt-turbo': '5 GT Turbo Super 5', '/voitures/citroen-2-cv': '2CV deux chevaux',
  '/voitures/byd-seagull': 'Dolphin Surf', '/voitures/byd-sealion-07': 'Sealion 7', '/voitures/mg-4': 'MG4', '/voitures/mg-es5': 'MGS5', '/voitures/mg-s6-ev': 'MGS6', '/voitures/mg-hs-ii': 'EHS', '/voitures/lynk-co-z20': '02', '/voitures/geely-e2': 'EX2', '/voitures/geely-e5': 'EX5', '/voitures/chery-qq3': 'Taigo 3', '/voitures/ora-03': 'GWM Funky Cat', '/voitures/firefly-ev': 'Nio', '/voitures/deepal-s05': 'Changan', '/voitures/deepal-s07': 'Changan', '/voitures/nevo-q05': 'Changan' };

/** Toutes les voitures, les plus récentes d'abord, pour la barre de recherche. */
export const GET: APIRoute = async () =>
  Response.json((await parMarque()).flatMap((m) => m.vehicules).sort((a, b) => b.debut - a.debut)
    .map((v): Entree => [`${v.marque} ${v.nom}`, v.lien, periode(v), ...(AUTRES_NOMS[v.lien] ? [AUTRES_NOMS[v.lien]] as [string] : [] as unknown as [string])]));
