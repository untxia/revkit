import type { APIRoute } from 'astro';
import { refus } from '../../lib/assistant/serveur';
import { chercherAVenir, type AVenir } from '../../lib/avenir';

export const prerender = false;
const DUREE = 6 * 60 * 60 * 1000;
let gardee: { quand: number; reponse: Promise<AVenir> } | undefined;

/** Futures sorties, relues toutes les six heures au plus. */
export const GET: APIRoute = async () => {
  if (!gardee || Date.now() - gardee.quand > DUREE) gardee = { quand: Date.now(), reponse: chercherAVenir() };
  try {
    return Response.json(await gardee.reponse, { headers: { 'Cache-Control': 'public, max-age=900, s-maxage=21600, stale-while-revalidate=86400' } });
  } catch (e) {
    gardee = undefined;
    console.error('Futures sorties :', (e as Error).message);
    return refus(503, 'Les futures sorties ne répondent pas.');
  }
};
