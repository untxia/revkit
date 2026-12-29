import type { APIRoute } from 'astro';
import { z } from 'astro/zod';
import { creerLimite } from '../../lib/assistant/limite';
import { empreinte, lireJson, memoire } from '../../lib/assistant/serveur';

export const prerender = false;
const Avis = z.object({ id: z.uuid(), utile: z.boolean() });
const autoriser = creerLimite(60, 10 * 60 * 1000);

export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (!autoriser(clientAddress)) return new Response(null, { status: 429 });
  const lu = Avis.safeParse(await lireJson(request));
  if (!lu.success) return new Response(null, { status: 400 });
  try {
    await memoire().noter(lu.data.id, lu.data.utile, empreinte(clientAddress));
    return new Response(null, { status: 204 });
  } catch (e) {
    console.error('Avis :', (e as Error).message);
    return new Response(null, { status: 503 });
  }
};
