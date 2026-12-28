export type Moteur = { id: string; nom: string; energie: string; puissanceCh: number; debut?: number; fin?: number };
export type Vehicule = {
  slug: string;
  marque: string;
  modele: string;
  generation: string;
  debut: number;
  fin: number;
  moteurs: Moteur[];
};
export type Choix = { marque: string; slug: string; annee: string; moteur: string };

/** « Clio V » ; la phase reste réservée à la fiche technique. */
export const nomModele = (v: Pick<Vehicule, 'modele' | 'generation'>) => `${v.modele} ${v.generation.split(',')[0]}`;

export const marques = (vs: Vehicule[]) =>
  [...new Set(vs.map((v) => v.marque))].sort((a, b) => a.localeCompare(b, 'fr'));

export const modelesDe = (vs: Vehicule[], marque: string) => vs.filter((v) => v.marque === marque);

/** Années de la plus récente à la plus ancienne. */
export const annees = (v: Vehicule) => Array.from({ length: v.fin - v.debut + 1 }, (_, i) => v.fin - i);

/** Un moteur sans années connues reste proposé : mieux vaut trop de choix qu'un moteur manquant. */
export const moteurDisponible = (m: Pick<Moteur, 'debut' | 'fin'>, annee: number) =>
  (m.debut === undefined || annee >= m.debut) && (m.fin === undefined || annee <= m.fin);

export const moteursPour = (v: Vehicule, annee: string) =>
  annee ? v.moteurs.filter((m) => moteurDisponible(m, Number(annee))) : v.moteurs;

const choixPour = (v: Vehicule): Choix => ({ marque: v.marque, slug: v.slug, annee: String(v.fin), moteur: '' });

export const choixInitial = (vs: Vehicule[]) => choixPour(modelesDe(vs, marques(vs)[0])[0]);

/** Applique un choix. La phrase reste toujours complète : ce qui dépend du choix est ajusté. */
export function choisir(vs: Vehicule[], avant: Choix, champ: keyof Choix, valeur: string): Choix {
  if (champ === 'marque') return choixPour(modelesDe(vs, valeur)[0]);
  const v = vs.find((x) => x.slug === (champ === 'slug' ? valeur : avant.slug))!;
  if (champ === 'slug') return choixPour(v);
  const apres = { ...avant, [champ]: valeur };
  if (champ === 'annee' && !moteursPour(v, valeur).some((m) => m.id === apres.moteur)) apres.moteur = '';
  return apres;
}

export function lienFiche(c: Choix): string {
  const q = new URLSearchParams({ annee: c.annee });
  if (c.moteur) q.set('moteur', c.moteur);
  return `/modeles/${c.slug}?${q}`;
}
