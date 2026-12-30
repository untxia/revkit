import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { PIECES } from './lib/zones';

const energie = z.enum(['Essence', 'Diesel', 'GPL', 'Hybride', 'Hybride rechargeable', 'Électrique']);
const idMoteur = z.string().regex(/^[a-z0-9-]+$/);

/** Vraie photo du modèle, sur Wikimedia Commons. L'auteur et la licence doivent toujours être affichés. */
const photo = z.object({
  src: z.url({ hostname: /^upload\.wikimedia\.org$/ }),
  largeur: z.number().int(),
  hauteur: z.number().int(),
  page: z.url(),
  auteur: z.string().min(1),
  licence: z.string().min(1),
  lienLicence: z.url().optional(),
});

/** Toutes les autres voitures, un fichier par marque. Généré par scripts/catalogue : ne pas modifier à la main. */
const catalogue = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/catalogue' }),
  schema: z.object({
    marque: z.string(),
    modeles: z.array(
      z.object({
        slug: z.string().regex(/^[a-z0-9-]+$/),
        nom: z.string(),
        debut: z.number().int(),
        /** Vide : encore produite selon Wikipédia. */
        fin: z.number().int().optional(),
        /** `fin` est celle de la génération : celle de cette version n'est pas confirmée. */
        finIncertaine: z.boolean().optional(),
        /** Version d'un modèle (GTI, RS…) : `wikipedia` est l'article du modèle entier. */
        version: z.boolean().optional(),
        /** Titre de l'article qui donne les années. Vide : années relevées dans les fichiers officiels. */
        wikipedia: z.string().optional(),
        /** Vrai si le modèle figure dans un fichier officiel français (2001-2015, ADEME). */
        france: z.boolean(),
        photo: photo.optional(),
        moteurs: z.array(z.object({ id: idMoteur, nom: z.string(), energie, puissanceCh: z.number().int().optional() })),
      }),
    ),
  }),
});

const modeles = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/modeles' }),
  schema: z
    .object({
      marque: z.string(),
      modele: z.string(),
      generation: z.string(),
      debut: z.number().int(),
      fin: z.number().int(),
      portes: z.number().int(),
      dimensions: z.object({
        longueurMm: z.number(),
        largeurMm: z.number(),
        hauteurMm: z.number(),
        coffreL: z.number(),
      }),
      photo: photo.optional(),
      moteurs: z
        .array(
          z.object({
            id: idMoteur,
            nom: z.string(),
            energie,
            puissanceCh: z.number().int(),
            /** À remplir seulement quand une source donne les années de ce moteur. */
            debut: z.number().int().optional(),
            fin: z.number().int().optional(),
          }),
        )
        .min(1),
      videos: z.array(
        z.object({
          youtube: z.string().regex(/^[\w-]{11}$/),
          titre: z.string(),
          type: z.enum(['essai', 'entretien', 'reparation']),
          /** Partie de la voiture concernée ; vide pour un essai. */
          zone: z.enum(PIECES).optional(),
          /** Vide : la vidéo vaut pour tous les moteurs. */
          moteurs: z.array(z.string()).default([]),
          generationAConfirmer: z.boolean().default(false),
        }),
      ),
      sources: z.array(z.object({ nom: z.string(), url: z.url() })).min(1),
    })
    .superRefine((m, ctx) => {
      const ids = new Set(m.moteurs.map((x) => x.id));
      if (ids.size !== m.moteurs.length) ctx.addIssue({ code: 'custom', message: 'Deux moteurs ont le même id' });
      for (const v of m.videos)
        for (const id of v.moteurs)
          if (!ids.has(id)) ctx.addIssue({ code: 'custom', message: `Vidéo ${v.youtube} : moteur inconnu « ${id} »` });
    }),
});

export const collections = { modeles, catalogue };
