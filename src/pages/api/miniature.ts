import type { APIRoute } from 'astro';
import { refus } from '../../lib/assistant/serveur';

export const prerender = false;

/** Image d'une vidéo, relayée par notre serveur : le navigateur du visiteur ne contacte pas YouTube avant un clic. */
export const GET: APIRoute = async ({ url }) => {
  const id = url.searchParams.get('v') ?? '';
  if (!/^[\w-]{11}$/.test(id)) return refus(400, 'Vidéo inconnue.');
  // Ces deux tailles existent pour toutes les vidéos : 480 px pour une carte, 320 px pour une liste.
  const r = await fetch(`https://i.ytimg.com/vi/${id}/${url.searchParams.has('petite') ? 'mqdefault' : 'hqdefault'}.jpg`, { signal: AbortSignal.timeout(6000) }).catch(() => undefined);
  if (r?.ok && r.headers.get('content-type') === 'image/jpeg') {
    return new Response(await r.arrayBuffer(), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400, s-maxage=604800' } });
  }
  return refus(404, 'Pas d’image pour cette vidéo.');
};
