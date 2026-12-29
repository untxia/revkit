import { getCollection } from 'astro:content';
import { DATABASE_URL, DOSSIER_DONNEES } from 'astro:env/server';
import { parMarque } from '../vehicules';
import type { Voiture } from './catalogue';
import { ouvrirMemoire } from './base';

export const memoire = () => ouvrirMemoire(DOSSIER_DONNEES, DATABASE_URL);
export const lireModeles = async () => (await getCollection('modeles')).map((e) => ({ ...e.data, slug: e.id }));
let catalogue: Promise<Voiture[]> | undefined;
/** Toutes les voitures du site, lues une fois : elles ne changent qu'à la construction. */
export const lireCatalogue = () => (catalogue ??= parMarque().then((ms) => ms.flatMap((m) => m.vehicules.map(({ marque, nom, lien, debut, fin }) => ({ marque, nom, lien, debut, fin })))));
export const refus = (status: number, erreur: string) => Response.json({ erreur }, { status });

/** Un autre site ne peut pas envoyer du JSON sans l'accord du navigateur. */
export const lireJson = async (r: Request): Promise<unknown> =>
  r.headers.get('content-type')?.startsWith('application/json') ? r.json().catch(() => null) : null;
