import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { PIECES } from './lib/zones';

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
      moteurs: z
        .array(
          z.object({
            id: z.string().regex(/^[a-z0-9-]+$/),
            nom: z.string(),
            energie: z.enum(['Essence', 'Diesel', 'GPL', 'Hybride', 'Hybride rechargeable', 'Électrique']),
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

export const collections = { modeles };
