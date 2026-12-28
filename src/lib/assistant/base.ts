import pg from 'pg';
import { creerMemoire, type Memoire } from './memoire';

let memoire: Memoire | undefined;

/** La mémoire de l'assistant, si une base Postgres (Neon, Supabase…) est configurée. */
export function ouvrirMemoire(adresse?: string): Memoire | undefined {
  if (!adresse) return undefined;
  if (!memoire) {
    const base = new pg.Pool({ connectionString: adresse, max: 3, connectionTimeoutMillis: 5000 });
    base.on('error', (e) => console.error('Base de données :', e.message));
    memoire = creerMemoire(async (texte, valeurs) => (await base.query(texte, valeurs)).rows);
  }
  return memoire;
}
