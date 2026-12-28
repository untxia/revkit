import { betaZodTool } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import type { CollectionEntry } from 'astro:content';
import { nomModele } from '../recherche';
import { lireIdentifiant } from './identifiants';
import type { LienAppris, Memoire } from './memoire';

export type Modele = CollectionEntry<'modeles'>['data'] & { slug: string };
export type Cles = { youtube?: string; plaque?: string };
export type Lien = { url: string; titre: string };

const simple = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const CASES_CARTE_GRISE = 'D.1 marque, D.3 modèle, B date de première immatriculation, P.3 énergie, P.2 puissance en kW, E numéro de série';

export function chercherModele(modeles: Modele[], recherche: string) {
  const mots = simple(recherche).split(' ').filter(Boolean);
  return modeles
    .filter((m) => mots.includes(simple(m.modele)) || simple(`${m.marque} ${nomModele(m)}`).startsWith(mots.join(' ')))
    .map((m) => ({
      nom: `${m.marque} ${nomModele(m)}`,
      annees: `${m.debut} à ${m.fin}`,
      fiche: `/modeles/${m.slug}`,
      moteurs: m.moteurs.map(({ nom, energie, puissanceCh, debut, fin }) => ({ nom, energie, puissanceCh, debut, fin })),
      videos: m.videos.map((v) => ({
        titre: v.titre,
        type: v.type,
        moteurs: v.moteurs.map((id) => m.moteurs.find((x) => x.id === id)!.nom),
        url: `https://www.youtube.com/watch?v=${v.youtube}`,
      })),
    }));
}

export async function identifier(texte: string, cle: string | undefined, appel: typeof fetch = fetch) {
  const id = lireIdentifiant(texte);
  if (!id) return { erreur: 'Ni une plaque française, ni un VIN de 17 caractères. Demander de vérifier la saisie.' };
  const repli = {
    ...(id.type === 'vin' && { constructeurDapresLeVin: id.constructeur ?? 'inconnu' }),
    aDemander: `Les cases de la carte grise : ${CASES_CARTE_GRISE}.`,
  };
  if (!cle) return { format: `${id.type} valide`, identification: 'Service de plaques non activé sur RevKit.', ...repli };

  // Documentation : https://apiplaqueimmatriculation.com/documentation-de-lapi-de-plaque-immatriculation/
  const url = new URL(`https://api.apiplaqueimmatriculation.com/${id.type}`);
  url.search = new URLSearchParams(
    id.type === 'vin' ? { vin: id.valeur, token: cle } : { immatriculation: id.valeur, pays: 'FR', token: cle },
  ).toString();
  try {
    const r = await appel(url, { method: 'POST', headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10_000) });
    const j = (await r.json()) as { data?: Record<string, unknown>; code_erreur?: unknown };
    const d = j.data;
    // Clé expirée ou quota dépassé : ce n'est pas la plaque qui est en cause.
    if (r.status === 401 || Number(j.code_erreur) === 401) {
      console.error('Service de plaques : clé refusée ou quota dépassé');
      return { identification: 'Service de plaques momentanément indisponible.', ...repli };
    }
    if (!r.ok || Number(j.code_erreur) !== 200 || !d?.marque) return { identification: 'Véhicule non trouvé.', ...repli };
    // Le VIN complet n'est pas renvoyé : inutile pour répondre.
    const champs = ['marque', 'modele', 'version', 'date1erCir_fr', 'energieNGC', 'puisFiscReelCH', 'ccm', 'code_moteur', 'boite_vitesse', 'nb_portes', 'k_type'];
    return { vehicule: Object.fromEntries(champs.filter((c) => d[c]).map((c) => [c, d[c]])), aFaire: 'Faire confirmer le véhicule par la personne.' };
  } catch {
    return { identification: 'Service de plaques momentanément indisponible.', ...repli };
  }
}

const entites: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };
const decoder = (s: string) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, e: string) => entites[e]);

export async function chercherVideos(recherche: string, cle: string, appel: typeof fetch = fetch) {
  const url = new URL('https://www.googleapis.com/youtube/v3/search');
  url.search = new URLSearchParams({
    part: 'snippet', type: 'video', maxResults: '6', regionCode: 'FR', relevanceLanguage: 'fr', q: recherche, key: cle,
  }).toString();
  try {
    const r = await appel(url, { signal: AbortSignal.timeout(10_000) });
    if (!r.ok) return { erreur: 'Recherche YouTube indisponible (quota du jour peut-être atteint).' };
    const j = (await r.json()) as { items?: { id: { videoId: string }; snippet: { title: string; channelTitle: string; publishedAt: string } }[] };
    return {
      videos: (j.items ?? []).map((v) => ({
        titre: decoder(v.snippet.title),
        chaine: decoder(v.snippet.channelTitle),
        date: v.snippet.publishedAt.slice(0, 10),
        url: `https://www.youtube.com/watch?v=${v.id.videoId}`,
      })),
    };
  } catch {
    return { erreur: 'Recherche YouTube momentanément indisponible.' };
  }
}

/** Les outils donnés à l'assistant. `noter` reçoit chaque lien trouvé : la page n'affiche que ceux-là. */
export function creerOutils(modeles: Modele[], cles: Cles, noter: (liens: (Lien & Partial<LienAppris>)[]) => void, memoire?: Memoire) {
  const outils = [
    betaZodTool({
      name: 'chercher_modele',
      description: 'Cherche un modèle dans le catalogue RevKit : années, moteurs, vidéos choisies et lien de la fiche. À utiliser en premier dès que le modèle est connu.',
      inputSchema: z.object({ recherche: z.string().max(80).describe('Marque et modèle, par exemple « Renault Clio »') }),
      eager_input_streaming: true,
      run: async ({ recherche }) => {
        const trouves = chercherModele(modeles, recherche);
        noter(trouves.flatMap((m) => [{ url: m.fiche, titre: m.nom }, ...m.videos.map(({ url, titre }) => ({ url, titre }))]));
        return JSON.stringify(trouves.length ? trouves : { resultat: 'Modèle absent du catalogue RevKit.', catalogue: modeles.map((m) => `${m.marque} ${nomModele(m)}`) });
      },
    }),
    betaZodTool({
      name: 'identifier_vehicule',
      description: 'Identifie une voiture à partir de sa plaque française ou de son numéro de série (VIN, case E de la carte grise). À utiliser dès que la personne en donne un.',
      inputSchema: z.object({ identifiant: z.string().max(40).describe('Plaque ou VIN, tel que donné') }),
      eager_input_streaming: true,
      run: async ({ identifiant }) => JSON.stringify(await identifier(identifiant, cles.plaque)),
    }),
  ];
  const cleYoutube = cles.youtube;
  return [
    ...outils,
    ...(memoire ? [betaZodTool({
      name: 'chercher_memoire',
      description: 'Cherche dans les vidéos et les pages de pièces déjà trouvées pour d’autres personnes, avec leurs avis. À appeler avant chercher_videos et web_search : si un résultat convient, inutile de chercher ailleurs.',
      inputSchema: z.object({ recherche: z.string().max(120).describe('Modèle, génération, moteur et pièce ou opération') }),
      eager_input_streaming: true,
      run: async ({ recherche }) => {
        const trouves = await memoire.chercher(recherche);
        noter(trouves.map((t) => ({ url: t.url, titre: t.titre, type: t.type as LienAppris['type'], recherche })));
        return JSON.stringify(trouves.length ? trouves : { resultat: 'Rien en mémoire sur ce sujet.' });
      },
    })] : []),
    ...(cleYoutube ? [betaZodTool({
      name: 'chercher_videos',
      description: 'Cherche des vidéos sur YouTube : essais, entretien, réparation. Les recherches sont limitées par jour : commencer par les vidéos de chercher_modele et n’en faire qu’une par question.',
      inputSchema: z.object({ recherche: z.string().max(120).describe('Modèle, génération, moteur et opération, en français') }),
      eager_input_streaming: true,
      run: async ({ recherche }) => {
        const r = await chercherVideos(recherche, cleYoutube);
        if ('videos' in r && r.videos) noter(r.videos.map((v) => ({ ...v, type: 'video' as const, recherche })));
        return JSON.stringify(r);
      },
    })] : []),
  ];
}
