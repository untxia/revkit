import type { APIRoute } from 'astro';
import { YOUTUBE_API_KEY } from 'astro:env/server';
import { z } from 'astro/zod';
import { slugVoiture } from '../../lib/assistant/catalogue';
import { chercherVideos, chercherVideosVoiture } from '../../lib/assistant/internet';
import { creerLimite } from '../../lib/assistant/limite';
import { SAVOIR_VIDE, repondre } from '../../lib/assistant/repondre';
import { empreinte, lireCatalogue, lireJson, lireModeles, memoire, rechercheLimitee, refus } from '../../lib/assistant/serveur';
import { IDS_THEMES, theme } from '../../lib/assistant/themes';
import { videosPour } from '../../lib/assistant/videos';

export const prerender = false;

const Theme = z.enum(IDS_THEMES);
const Demande = z.object({
  question: z.string().trim().min(1).max(300),
  /** Bouton choisi. */
  slug: z.string().max(80).optional(),
  theme: Theme.optional(),
  /** Question mal comprise que ce bouton vient préciser. */
  precise: z.uuid().optional(),
  contexte: z.object({ slug: z.string().max(80).optional(), moteurs: z.array(z.string().max(40)).max(20).optional(), theme: Theme.optional() }).default({}),
});
const autoriser = creerLimite(60, 10 * 60 * 1000);

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const lu = Demande.safeParse(await lireJson(request));
  if (!lu.success) return refus(400, 'Question vide ou trop longue.');
  if (!autoriser(clientAddress)) return refus(429, 'Trop de questions pour le moment. Réessayez dans dix minutes.');
  const d = lu.data;
  const [modeles, catalogue] = await Promise.all([lireModeles(), lireCatalogue()]);
  const m = memoire();

  // Une panne de la mémoire n'empêche jamais de répondre.
  const sansPanne = async <T>(action: () => Promise<T>, defaut: T) => {
    try { return await action(); } catch (e) { console.error('Assistant :', (e as Error).message); return defaut; }
  };

  let savoir = await sansPanne(() => m.savoir(modeles.map((x) => x.slug)), SAVOIR_VIDE);
  let r = repondre(d, modeles, savoir, catalogue);

  const { slug, theme: sujet } = r.reponse.contexte;
  const modele = modeles.find((x) => x.slug === slug);
  const besoin = r.cherche
    ? { slug: slugVoiture(r.cherche.voiture), sujet: r.cherche.theme, chercher: (c: string) => chercherVideosVoiture(r.cherche!.voiture, r.cherche!.theme, c, catalogue) }
    : r.reponse.type === 'vide' && modele && sujet && theme(sujet).genre === 'video'
      ? { slug: modele.slug, sujet, chercher: (c: string) => chercherVideos(modele, sujet, c) }
      : undefined;
  if (besoin) {
    const videos = await sansPanne(() => videosPour(m, besoin.slug, besoin.sujet, rechercheLimitee(clientAddress, YOUTUBE_API_KEY, besoin.chercher)), []);
    if (videos.length) {
      savoir = { ...savoir, videos: [...savoir.videos, ...videos] };
      r = repondre(d, modeles, savoir, catalogue);
    }
  }

  const id = await sansPanne(async () => {
    if (d.precise && d.theme) await m.preciser(d.precise, d.theme, empreinte(clientAddress));
    const n = await m.enregistrer({
      question: d.question, type: r.reponse.type, slug: r.reponse.contexte.slug, theme: r.reponse.contexte.theme,
      liens: r.reponse.liens.map((l) => l.url).filter((u) => u.startsWith('https://www.youtube.com/')), inconnus: r.inconnus, viaAppris: r.viaAppris,
    });
    await m.menage();
    return n;
  }, null);
  return Response.json({ ...r.reponse, id }, { headers: { 'Cache-Control': 'no-store' } });
};
