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

let marques: ReturnType<typeof parMarque> | undefined;
/** Les autres voitures de la marque, celles vendues en France et de la même époque d'abord. Calculé une seule fois pour toutes les fiches. */
export async function memeMarque(marque: string, lien: string): Promise<Vehicule[]> {
  const toutes = (await (marques ??= parMarque())).find((m) => m.nom === marque)?.vehicules ?? [];
  const debut = toutes.find((v) => v.lien === lien)?.debut ?? 0;
  // Même règle que la note des fiches : absente des fichiers officiels français.
  const ailleurs = new Set((await getCollection('catalogue')).find(({ data }) => data.marque === marque)?.data.modeles.filter((m) => !m.france && m.debut >= 2001).map((m) => `/voitures/${m.slug}`));
  const loin = (v: Vehicule) => Number(ailleurs.has(v.lien));
  return toutes.filter((v) => v.lien !== lien).sort((a, b) => loin(a) - loin(b) || Math.abs(a.debut - debut) - Math.abs(b.debut - debut) || b.debut - a.debut);
}
