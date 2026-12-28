import { getCollection } from 'astro:content';
import { DATABASE_URL, DOSSIER_DONNEES } from 'astro:env/server';
import { ouvrirMemoire } from './base';

export const memoire = () => ouvrirMemoire(DOSSIER_DONNEES, DATABASE_URL);
export const lireModeles = async () => (await getCollection('modeles')).map((e) => ({ ...e.data, slug: e.id }));
export const refus = (status: number, erreur: string) => Response.json({ erreur }, { status });

/** Un autre site ne peut pas envoyer du JSON sans l'accord du navigateur. */
export const lireJson = async (r: Request): Promise<unknown> =>
  r.headers.get('content-type')?.startsWith('application/json') ? r.json().catch(() => null) : null;
