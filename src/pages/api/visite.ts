import type { APIRoute } from 'astro';
import { creerLimite } from '../../lib/assistant/limite';
import { empreinte, memoire, refus } from '../../lib/assistant/serveur';

export const prerender = false;
const autoriser = creerLimite(60, 10 * 60 * 1000);
const ROBOT = /bot|crawl|spider|slurp|preview|headless|lighthouse/i;

/** Compte ce visiteur s'il est nouveau ce mois-ci, et rend le total. Robots et personnes qui refusent le suivi : total seulement. */
export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (!autoriser(clientAddress)) return refus(429, 'Trop de demandes.');
  const h = request.headers, appareil = h.get('user-agent') ?? '';
  // Un autre site ne peut pas envoyer ce type de contenu sans l'accord du navigateur.
  if (!h.get('content-type')?.startsWith('application/json')) return refus(400, 'Demande non reconnue.');
  const compter = appareil !== '' && !ROBOT.test(appareil) && h.get('sec-gpc') !== '1' && h.get('dnt') !== '1';
  try {
    return Response.json({ total: await memoire().visite(compter ? empreinte(`visite|${clientAddress}|${appareil}`) : undefined) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('Compteur :', (e as Error).message);
    return refus(503, 'Le compteur ne répond pas.');
  }
};
