import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { ANTHROPIC_API_KEY, DATABASE_URL, PLAQUE_API_TOKEN, YOUTUBE_API_KEY } from 'astro:env/server';
import Anthropic from '@anthropic-ai/sdk';
import { repondre, type Evenement } from '../../lib/assistant/agent';
import { ouvrirMemoire } from '../../lib/assistant/base';
import { Demande, creerLimite } from '../../lib/assistant/demande';

export const prerender = false;

const autoriser = creerLimite(20, 60 * 60 * 1000);
const refus = (status: number, erreur: string) => Response.json({ erreur }, { status });

export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (!ANTHROPIC_API_KEY) return refus(503, 'L’assistant n’est pas encore activé sur ce site.');
  // Un autre site ne peut pas envoyer ce type sans l'accord du navigateur.
  if (!request.headers.get('content-type')?.startsWith('application/json')) return refus(415, 'Format non pris en charge.');
  const lu = Demande.safeParse(await request.json().catch(() => null));
  if (!lu.success) return refus(400, 'Message vide, trop long, ou conversation trop longue.');
  if (!autoriser(clientAddress)) return refus(429, 'Trop de questions pour le moment. Réessayez dans une heure.');

  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY });
  const modeles = (await getCollection('modeles')).map((e) => ({ ...e.data, slug: e.id }));
  const arret = new AbortController();
  const encodeur = new TextEncoder();

  const corps = new ReadableStream<Uint8Array>({
    async start(sortie) {
      const envoyer = (e: Evenement) => sortie.enqueue(encodeur.encode(`${JSON.stringify(e)}\n`));
      try {
        const evenements = repondre({
          client, modeles, messages: lu.data.messages, signal: arret.signal, memoire: ouvrirMemoire(DATABASE_URL),
          cles: { youtube: YOUTUBE_API_KEY, plaque: PLAQUE_API_TOKEN },
        });
        for await (const e of evenements) envoyer(e);
      } catch (e) {
        if (arret.signal.aborted) return;
        // Jamais le contenu des messages dans le journal : il peut contenir une plaque.
        console.error('Assistant :', e instanceof Anthropic.APIError ? `API ${e.status} ${e.type ?? ''}` : (e as Error).name);
        envoyer({ t: 'erreur', v: e instanceof Anthropic.RateLimitError ? 'L’assistant est très demandé. Réessayez dans une minute.' : 'L’assistant ne répond pas pour le moment. Réessayez plus tard.' });
      }
      sortie.close();
    },
    // La personne a fermé la page : on arrête de payer la réponse.
    cancel: () => arret.abort(),
  });
  return new Response(corps, { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' } });
};
