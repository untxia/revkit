import type { APIRoute } from 'astro';
import { parMarque } from '../../lib/vehicules';

export const prerender = true;
/** Les modèles d'une marque, chargés par la recherche quand on choisit la marque. */
export const getStaticPaths = async () =>
  (await parMarque()).map(({ slug, vehicules }) => ({ params: { marque: slug }, props: { vehicules } }));

export const GET: APIRoute = ({ props }) => Response.json(props.vehicules);
