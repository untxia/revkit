import type { Photo } from './recherche';
import TOUTES from '../vues.json';

/** Clé dans `src/vues.json`, titre affiché, mots de la recherche d'images. */
export const VUES = [
  ['avant', 'Face avant', 'face avant'], ['arriere', 'Face arrière', 'face arrière'], ['cote', 'Vue de côté', 'vue de profil'],
  ['interieur', 'Intérieur', 'intérieur tableau de bord'], ['coffre', 'Coffre', 'coffre ouvert'], ['portes', 'Portes ouvertes', 'portes ouvertes'],
] as const;
export type Vue = (typeof VUES)[number][0];

export const vues = (slug: string): Partial<Record<Vue, Photo>> => (TOUTES as Record<string, Partial<Record<Vue, Photo>>>)[slug] ?? {};
