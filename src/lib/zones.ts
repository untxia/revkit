/** Parties de la voiture qu'on peut toucher. Couleurs : --color-zone-* dans theme.css. */
export const PIECES = ['moteur', 'freins', 'pneus', 'batterie', 'clim'] as const;
export type Piece = (typeof PIECES)[number];
export type Zone = 'voiture' | Piece;

type Triplet = [number, number, number];
interface Reglage {
  nom: string;
  /** Caméra : tour et hauteur en radians, distance relative, point visé. */
  vue: { tour: number; hauteur: number; distance: number; cible: Triplet };
  /** Emplacement du point à toucher sur la voiture. */
  point?: Triplet;
}

export const ZONES: Record<Zone, Reglage> = {
  voiture: { nom: 'Tout voir', vue: { tour: 0.72, hauteur: 0.26, distance: 1, cible: [0, 0.72, 0] } },
  moteur: { nom: 'Moteur', vue: { tour: 0.95, hauteur: 0.42, distance: 0.66, cible: [1, 0.62, 0] }, point: [1.9, 0.6, -0.1] },
  freins: { nom: 'Freins', vue: { tour: 0.5, hauteur: 0.14, distance: 0.6, cible: [1, 0.45, 0.3] }, point: [1.25, 0.34, 0.9] },
  pneus: { nom: 'Pneus', vue: { tour: 2.05, hauteur: 0.1, distance: 0.8, cible: [-0.4, 0.5, 0] }, point: [-1.25, 0.34, 0.9] },
  batterie: { nom: 'Batterie', vue: { tour: 1, hauteur: 0.42, distance: 0.62, cible: [1.15, 0.68, 0.3] }, point: [1.3, 0.95, 0.45] },
  clim: { nom: 'Clim', vue: { tour: 0.45, hauteur: 0.55, distance: 0.68, cible: [0.55, 0.75, 0] }, point: [0.3, 1.3, 0] },
};

export const estZone = (z: string | null | undefined): z is Zone => !!z && Object.hasOwn(ZONES, z);
