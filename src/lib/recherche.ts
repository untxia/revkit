export type Moteur = { id: string; nom: string; energie: string; puissanceCh?: number; debut?: number; fin?: number };
/** L'auteur et la licence doivent toujours être affichés. */
export type Photo = { src: string; largeur: number; hauteur: number; page: string; auteur: string; licence: string; lienLicence?: string };
export type Vehicule = {
  marque: string;
  /** « Clio V », sans la marque. */
  nom: string;
  /** Adresse de la fiche : /modeles/… avec vidéos, /voitures/… sans vidéo pour l'instant. */
  lien: string;
  debut: number;
  /** Vide : encore produite. */
  fin?: number;
  moteurs: Moteur[];
  photo?: Photo;
};
export type Marque = { nom: string; slug: string };
export type Choix = { lien: string; annee: string; moteur: string; tache?: string };

export const slug = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** « Clio V » ; la phase reste réservée à la fiche technique. */
export const nomModele = (v: { modele: string; generation: string }) => `${v.modele} ${v.generation.split(',')[0]}`;

/** « 2012 à 2021 », « depuis 2024 ». */
export const periode = (v: Pick<Vehicule, 'debut' | 'fin'>) =>
  v.fin === undefined ? `depuis ${v.debut}` : v.fin === v.debut ? String(v.debut) : `${v.debut} à ${v.fin}`;

export const trier = <T extends { nom: string }>(xs: T[]) =>
  [...xs].sort((a, b) => a.nom.localeCompare(b.nom, 'fr', { numeric: true }));

/** Années de la plus récente à la plus ancienne. */
export const annees = (v: Pick<Vehicule, 'debut' | 'fin'>, maintenant = new Date().getFullYear()) => {
  const fin = v.fin ?? Math.max(maintenant, v.debut);
  return Array.from({ length: fin - v.debut + 1 }, (_, i) => fin - i);
};

/** Un moteur sans années connues reste proposé : mieux vaut trop de choix qu'un moteur manquant. */
export const moteurDisponible = (m: Pick<Moteur, 'debut' | 'fin'>, annee: number) =>
  (m.debut === undefined || annee >= m.debut) && (m.fin === undefined || annee <= m.fin);

export const moteursPour = (v: Vehicule, annee: string) => v.moteurs.filter((m) => moteurDisponible(m, Number(annee)));

export const choixPour = (v: Vehicule): Choix => ({ lien: v.lien, annee: String(annees(v)[0]), moteur: '' });

/** Change d'année ; un moteur devenu impossible repasse « au choix ». */
export function changerAnnee(v: Vehicule, avant: Choix, annee: string): Choix {
  const garde = moteursPour(v, annee).some((m) => m.id === avant.moteur);
  return { ...avant, annee, moteur: garde ? avant.moteur : '' };
}

export function lienFiche(c: Choix): string {
  const q = new URLSearchParams({ annee: c.annee });
  if (c.moteur) q.set('moteur', c.moteur);
  if (c.tache) q.set('tache', c.tache);
  return `${c.lien}?${q}`;
}
