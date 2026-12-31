import type { APIRoute } from 'astro';
import { YOUTUBE_API_KEY } from 'astro:env/server';
import { z } from 'astro/zod';
import { generationAVerifier, slugVoiture } from '../../lib/assistant/catalogue';
import { chercherVideosVoiture } from '../../lib/assistant/internet';
import { creerLimite } from '../../lib/assistant/limite';
import { lireCatalogue, lireJson, memoire, rechercheLimitee, refus } from '../../lib/assistant/serveur';
import { videosPour } from '../../lib/assistant/videos';
import { IDS_SUJETS } from '../../lib/sujets';

export const prerender = false;
const Demande = z.object({ voiture: z.string().max(80), sujet: z.enum(IDS_SUJETS) });
const autoriser = creerLimite(120, 10 * 60 * 1000);

/** Vidéos d'une fiche du catalogue. En POST : ni un robot ni un lien ne peut lancer une recherche, elles sont comptées. */
export const POST: APIRoute = async ({ request, clientAddress }) => {
  const lu = Demande.safeParse(await lireJson(request));
  if (!lu.success) return refus(400, 'Demande incomplète.');
  if (!autoriser(clientAddress)) return refus(429, 'Trop de demandes pour le moment.');
  const { voiture, sujet } = lu.data;
  const catalogue = await lireCatalogue();
  const v = catalogue.find((x) => x.lien.startsWith('/voitures/') && slugVoiture(x) === voiture);
  if (!v) return refus(404, 'Voiture inconnue.');
  try {
    const videos = await videosPour(memoire(), voiture, sujet, rechercheLimitee(clientAddress, YOUTUBE_API_KEY, (cle) => chercherVideosVoiture(v, sujet, cle, catalogue)));
    return Response.json({ videos: videos.map(({ titre, chaine, url }) => ({ titre, chaine, id: new URL(url).searchParams.get('v'), aVerifier: generationAVerifier(titre, v, catalogue) })) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('Vidéos :', (e as Error).message);
    return refus(503, 'La recherche de vidéos ne répond pas.');
  }
};
