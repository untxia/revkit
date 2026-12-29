import { timingSafeEqual } from 'node:crypto';
import type { APIRoute } from 'astro';
import { CRON_SECRET } from 'astro:env/server';
import { memoire, refus } from '../../lib/assistant/serveur';

export const prerender = false;

/** Appelé une fois par jour par l'hébergeur (vercel.json) : efface les questions de plus de 90 jours, même sans visite. */
export const GET: APIRoute = async ({ request }) => {
  const recu = Buffer.from(request.headers.get('authorization') ?? '');
  const attendu = Buffer.from(`Bearer ${CRON_SECRET}`);
  if (!CRON_SECRET || recu.length !== attendu.length || !timingSafeEqual(recu, attendu)) return refus(401, 'Accès refusé.');
  try {
    await memoire().menage();
    return Response.json({ fait: true });
  } catch (e) {
    console.error('Ménage :', (e as Error).message);
    return refus(503, 'La mémoire de l’assistant ne répond pas.');
  }
};
