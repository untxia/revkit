import { creerMemoire, type Memoire, type Sql } from './memoire';

let memoire: Memoire | undefined;

/**
 * La mémoire de l'assistant. Par défaut, une base rangée dans un dossier du serveur, sans aucun service extérieur.
 * `adresse` (Postgres) sert seulement si l'hébergeur n'a pas de disque durable, comme Vercel.
 */
export function ouvrirMemoire(dossier: string, adresse?: string): Memoire {
  if (memoire) return memoire;
  let base: Promise<Sql> | undefined;
  const ouvrir = async (): Promise<Sql> => {
    // Cloudflare ne garde pas une connexion d'une visite à l'autre : une requête web par question à la base (Neon).
    if (adresse && globalThis.navigator?.userAgent === 'Cloudflare-Workers') {
      const { neon } = await import('@neondatabase/serverless');
      const requete = neon(adresse);
      return async (texte, valeurs) => (await requete.query(texte, valeurs)) as never;
    }
    if (adresse) {
      const { default: pg } = await import('pg');
      const pool = new pg.Pool({ connectionString: adresse, max: 3, connectionTimeoutMillis: 5000 });
      pool.on('error', (e) => console.error('Base de données :', e.message));
      return async (texte, valeurs) => (await pool.query(texte, valeurs)).rows;
    }
    const { mkdir } = await import('node:fs/promises');
    const { PGlite } = await import('@electric-sql/pglite');
    await mkdir(dossier, { recursive: true });
    const locale = await PGlite.create(dossier);
    return async (texte, valeurs) => (await locale.query(texte, valeurs)).rows as never;
  };
  return (memoire = creerMemoire(async (texte, valeurs) => (await (base ??= ouvrir()))(texte, valeurs)));
}
