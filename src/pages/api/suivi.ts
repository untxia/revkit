import { createHash, timingSafeEqual } from 'node:crypto';
import type { APIRoute } from 'astro';
import { CLE_SUIVI } from 'astro:env/server';
import { z } from 'astro/zod';
import { creerLimite } from '../../lib/assistant/limite';
import { lireJson, memoire, refus } from '../../lib/assistant/serveur';

export const prerender = false;
const Demande = z.object({ cle: z.string().max(200), oublier: z.object({ mot: z.string().max(40), theme: z.string().max(40) }).optional() });
const autoriser = creerLimite(30, 10 * 60 * 1000);
const empreinte = (s: string) => createHash('sha256').update(s).digest();

export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (!CLE_SUIVI) return refus(503, 'Le suivi n’est pas activé : ajoutez CLE_SUIVI dans le fichier .env.');
  if (!autoriser(clientAddress)) return refus(429, 'Trop d’essais. Réessayez dans dix minutes.');
  const lu = Demande.safeParse(await lireJson(request));
  if (!lu.success || !timingSafeEqual(empreinte(lu.data.cle), empreinte(CLE_SUIVI))) return refus(401, 'Mot de passe incorrect.');
  try {
    if (lu.data.oublier) await memoire().oublier(lu.data.oublier.mot, lu.data.oublier.theme);
    await memoire().menage();
    return Response.json(await memoire().bilan(), { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('Suivi :', (e as Error).message);
    return refus(503, 'La mémoire de l’assistant ne répond pas.');
  }
};
