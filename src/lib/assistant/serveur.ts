import { createHmac, randomBytes } from 'node:crypto';
import { getCollection } from 'astro:content';
import { CLE_SUIVI, DATABASE_URL, DOSSIER_DONNEES } from 'astro:env/server';
import { parMarque } from '../vehicules';
import type { Voiture } from './catalogue';
import { ouvrirMemoire } from './base';
import { creerLimite } from './limite';

export const memoire = () => ouvrirMemoire(DOSSIER_DONNEES, DATABASE_URL);
export const lireModeles = async () => (await getCollection('modeles')).map((e) => ({ ...e.data, slug: e.id }));
let catalogue: Promise<Voiture[]> | undefined;
/** Toutes les voitures du site, lues une fois : elles ne changent qu'à la construction. */
export const lireCatalogue = () => (catalogue ??= parMarque().then((ms) => ms.flatMap((m) => m.vehicules.map(({ marque, nom, lien, debut, fin }) => ({ marque, nom, lien, debut, fin })))));
/** Recherches YouTube lancées par une même adresse : personne ne doit pouvoir épuiser seul la limite du jour. */
const autoriserRecherche = creerLimite(15, 60 * 60 * 1000);
/** À donner à `videosPour`. Sans clé, aucune recherche ; le passage n'est compté que si YouTube est vraiment interrogé. */
export const rechercheLimitee = <T>(adresse: string, cle: string | undefined, chercher: (cle: string) => Promise<T>) =>
  cle ? async () => {
    if (!autoriserRecherche(adresse)) throw new Error('trop de recherches pour une même adresse');
    return chercher(cle);
  } : undefined;
export const refus = (status: number, erreur: string) => Response.json({ erreur }, { status });

/** Un autre site ne peut pas envoyer du JSON sans l'accord du navigateur. */
export const lireJson = async (r: Request): Promise<unknown> =>
  r.headers.get('content-type')?.startsWith('application/json') ? r.json().catch(() => null) : null;

// Tiré au premier besoin : Cloudflare refuse le hasard au chargement du fichier.
let hasard: Buffer | undefined;
/**
 * Empreinte d'un visiteur, pour ne compter sa voix qu'une fois. Elle change chaque mois.
 * CLE_SUIVI la garde identique d'un serveur à l'autre : sur Vercel, chaque visite peut tomber sur un nouveau serveur.
 */
export const empreinte = (adresse: string) =>
  createHmac('sha256', CLE_SUIVI ?? (hasard ??= randomBytes(32))).update(`voix|${new Date().toISOString().slice(0, 7)}|${adresse}`).digest('hex').slice(0, 24);
