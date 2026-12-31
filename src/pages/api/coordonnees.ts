import type { APIRoute } from 'astro';
import { EDITEUR_ADRESSE, EDITEUR_TELEPHONE } from 'astro:env/server';

export const prerender = false;

/** Adresse et téléphone de l'éditeur, donnés à la demande : absents des pages, du code et des moteurs de recherche. */
export const GET: APIRoute = () => {
  const complet = EDITEUR_ADRESSE && EDITEUR_TELEPHONE;
  return new Response(complet ? `${EDITEUR_ADRESSE}\n${EDITEUR_TELEPHONE}` : 'Coordonnées à renseigner avant la mise en ligne.', {
    status: complet ? 200 : 503,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
  });
};
