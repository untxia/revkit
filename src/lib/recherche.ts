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

export const CHOIX_VIDE: Choix = { marque: '', slug: '', annee: '', moteur: '' };

export const nomModele = (v: Pick<Vehicule, 'modele' | 'generation'>) => `${v.modele} ${v.generation}`;

export const marques = (vs: Vehicule[]) =>
  [...new Set(vs.map((v) => v.marque))].sort((a, b) => a.localeCompare(b, 'fr'));

export const modelesDe = (vs: Vehicule[], marque: string) => vs.filter((v) => v.marque === marque);

/** Années de la plus récente à la plus ancienne. */
export const annees = (v: Vehicule) => Array.from({ length: v.fin - v.debut + 1 }, (_, i) => v.fin - i);

/** Un moteur sans années connues reste proposé : mieux vaut trop de choix qu'un moteur manquant. */
export const moteurDisponible = (m: Moteur, annee: number) =>
  (m.debut === undefined || annee >= m.debut) && (m.fin === undefined || annee <= m.fin);

export const moteursPour = (v: Vehicule, annee: string) =>
  annee ? v.moteurs.filter((m) => moteurDisponible(m, Number(annee))) : v.moteurs;

/** Applique un choix et efface ceux qui en dépendent et ne sont plus valables. */
export function choisir(vs: Vehicule[], avant: Choix, champ: keyof Choix, valeur: string): Choix {
  if (champ === 'marque') {
    const dispo = modelesDe(vs, valeur);
    return { ...CHOIX_VIDE, marque: valeur, slug: dispo.length === 1 ? dispo[0].slug : '' };
  }
  if (champ === 'slug') return { ...CHOIX_VIDE, marque: avant.marque, slug: valeur };
  const apres = { ...avant, [champ]: valeur };
  const v = vs.find((x) => x.slug === apres.slug);
  if (champ === 'annee' && v && !moteursPour(v, valeur).some((m) => m.id === apres.moteur)) apres.moteur = '';
  return apres;
}

export function lienFiche(c: Choix): string | null {
  if (!c.slug) return null;
  const q = new URLSearchParams();
  if (c.annee) q.set('annee', c.annee);
  if (c.moteur) q.set('moteur', c.moteur);
  return `/modeles/${c.slug}${q.size ? `?${q}` : ''}`;
}
