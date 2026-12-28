import type { APIRoute } from 'astro';
import { DATABASE_URL } from 'astro:env/server';
import { z } from 'zod';
import { ouvrirMemoire } from '../../lib/assistant/base';

export const prerender = false;

const Avis = z.object({ id: z.uuid(), utile: z.boolean() });

export const POST: APIRoute = async ({ request }) => {
  const memoire = ouvrirMemoire(DATABASE_URL);
  if (!memoire || !request.headers.get('content-type')?.startsWith('application/json')) return new Response(null, { status: 404 });
  const lu = Avis.safeParse(await request.json().catch(() => null));
  if (!lu.success) return new Response(null, { status: 400 });
  try {
    await memoire.noter(lu.data.id, lu.data.utile);
    return new Response(null, { status: 204 });
  } catch (e) {
    console.error('Avis :', (e as Error).message);
    return new Response(null, { status: 503 });
  }
};
