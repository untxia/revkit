import { getCollection } from 'astro:content';
import { nomModele, slug, trier, type Marque, type Vehicule } from './recherche';

/** Les fiches avec vidéos, faites à la main. */
export const avecVideos = async (): Promise<Vehicule[]> =>
  (await getCollection('modeles')).map(({ id, data: m }) => ({
    marque: m.marque, nom: nomModele(m), lien: `/modeles/${id}`, debut: m.debut, fin: m.fin, moteurs: m.moteurs, photo: m.photo,
  }));

/** Tout le catalogue, une entrée par marque. */
export async function parMarque(): Promise<(Marque & { vehicules: Vehicule[] })[]> {
  const videos = await avecVideos();
  return trier(
    (await getCollection('catalogue')).map(({ data: c }) => ({
      nom: c.marque,
      slug: slug(c.marque),
      vehicules: trier([
        ...videos.filter((v) => v.marque === c.marque),
        ...c.modeles.map((m) => ({ marque: c.marque, nom: m.nom, lien: `/voitures/${m.slug}`, debut: m.debut, fin: m.fin, moteurs: m.moteurs, photo: m.photo })),
      ]),
    })),
  );
}
