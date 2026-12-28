import type { APIRoute } from 'astro';
import { z } from 'astro/zod';
import { lireJson, memoire } from '../../lib/assistant/serveur';

export const prerender = false;
const Avis = z.object({ id: z.uuid(), utile: z.boolean() });

export const POST: APIRoute = async ({ request }) => {
  const lu = Avis.safeParse(await lireJson(request));
  if (!lu.success) return new Response(null, { status: 400 });
  try {
    await memoire().noter(lu.data.id, lu.data.utile);
    return new Response(null, { status: 204 });
  } catch (e) {
    console.error('Avis :', (e as Error).message);
    return new Response(null, { status: 503 });
  }
};
