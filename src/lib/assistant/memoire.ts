import { lireIdentifiant } from './identifiants';

/** Exécute une requête Postgres et rend les lignes. */
export type Sql = <T = Record<string, unknown>>(texte: string, valeurs?: unknown[]) => Promise<T[]>;
export type LienAppris = { url: string; titre: string; type: 'video' | 'web'; recherche: string };
export type Trace = { question: string; reponse: string; outils: string[]; recherches: string[]; /** Tous les liens cités. */ cites: string[]; /** Ceux à retenir : trouvés hors du catalogue. */ liens: LienAppris[] };

export const JOURS_DEMANDES = 90;
export const JOURS_WEB = 180;
/** Règle de YouTube : 30 jours au plus sans rafraîchir. https://developers.google.com/youtube/terms/developer-policies */
export const JOURS_VIDEO = 30;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS demandes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    le timestamptz NOT NULL DEFAULT now(),
    question text NOT NULL,
    reponse text NOT NULL,
    outils text[] NOT NULL,
    recherches text[] NOT NULL,
    liens text[] NOT NULL,
    utile boolean
  )`,
  `CREATE TABLE IF NOT EXISTS savoirs (
    url text PRIMARY KEY,
    titre text NOT NULL,
    type text NOT NULL,
    mots text[] NOT NULL,
    fois integer NOT NULL DEFAULT 1,
    utiles integer NOT NULL DEFAULT 0,
    inutiles integer NOT NULL DEFAULT 0,
    verifie_le timestamptz NOT NULL DEFAULT now()
  )`,
  'CREATE INDEX IF NOT EXISTS savoirs_mots ON savoirs USING gin (mots)',
];

/** Retire plaques, VIN, courriels et téléphones avant tout enregistrement. */
export function anonymiser(texte: string) {
  return texte
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[courriel]')
    .replace(/(?:\+33|0033|\b0)[\s.-]?[1-9](?:[\s.-]?\d{2}){4}\b/g, '[téléphone]')
    .replace(/\b[A-HJ-NPR-Z0-9](?:[\s-]?[A-HJ-NPR-Z0-9]){16}\b/gi, (s) => (/\d/.test(s) && lireIdentifiant(s)?.type === 'vin' ? '[numéro de série]' : s))
    .replace(/\b[A-Z]{2}[\s.-]?\d{3}[\s.-]?[A-Z]{2}\b/gi, (s) => (lireIdentifiant(s) ? '[plaque]' : s))
    .replace(/\b\d{1,4}[\s.-]?[A-Z]{2,3}[\s.-]?(?:\d{2}|2[AB]|97\d)\b/gi, (s) => (lireIdentifiant(s) ? '[plaque]' : s));
}

const VIDES = new Set('a au aux avec d de des du en et l la le les ma mon mes ou pour quel quelle sa son sur un une voiture'.split(' '));
export function motsCles(texte: string) {
  const mots = texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return [...new Set(mots.filter((m) => !VIDES.has(m)))].slice(0, 40);
}

export function creerMemoire(sql: Sql) {
  let pret: Promise<void> | undefined;
  let prochainEntretien = 0;
  const preparer = () =>
    (pret ??= (async () => { for (const s of SCHEMA) await sql(s); })().catch((e) => { pret = undefined; throw e; }));

  return {
    /** Ce qui a déjà servi à d'autres : au moins la moitié des mots en commun, les mieux notés d'abord. */
    async chercher(recherche: string) {
      await preparer();
      const mots = motsCles(recherche);
      if (!mots.length) return [];
      return sql<{ titre: string; url: string; type: string; utiles: number; inutiles: number }>(
        `SELECT titre, url, type, utiles, inutiles FROM (
           SELECT *, (SELECT count(*) FROM unnest(mots) m WHERE m = ANY($1::text[])) AS communs
           FROM savoirs
           WHERE mots && $1::text[] AND inutiles < utiles + 3
             AND verifie_le > now() - make_interval(days => CASE type WHEN 'video' THEN ${JOURS_VIDEO} ELSE ${JOURS_WEB} END)
         ) s
         WHERE communs * 2 >= cardinality($1::text[])
         ORDER BY communs DESC, utiles - inutiles DESC, fois DESC LIMIT 8`,
        [mots],
      );
    },

    /** Garde la demande sans donnée personnelle, et les liens cités dans la réponse. */
    async enregistrer(t: Trace) {
      await preparer();
      const [{ id }] = await sql<{ id: string }>(
        'INSERT INTO demandes (question, reponse, outils, recherches, liens) VALUES ($1, $2, $3, $4, $5) RETURNING id',
        [anonymiser(t.question), anonymiser(t.reponse), t.outils, t.recherches.map(anonymiser), t.cites],
      );
      for (const l of t.liens) {
        await sql(
          `INSERT INTO savoirs (url, titre, type, mots) VALUES ($1, $2, $3, $4)
           ON CONFLICT (url) DO UPDATE SET titre = excluded.titre, fois = savoirs.fois + 1, verifie_le = now(),
             mots = (SELECT array_agg(DISTINCT m) FROM unnest(savoirs.mots || excluded.mots) m)`,
          [l.url, l.titre.slice(0, 200), l.type, motsCles(anonymiser(`${l.recherche} ${l.titre}`))],
        );
      }
      return id;
    },

    /** Un seul avis par demande. */
    async noter(id: string, utile: boolean) {
      await preparer();
      const [d] = await sql<{ liens: string[] }>('UPDATE demandes SET utile = $2 WHERE id = $1 AND utile IS NULL RETURNING liens', [id, utile]);
      if (d?.liens.length) await sql(`UPDATE savoirs SET ${utile ? 'utiles = utiles + 1' : 'inutiles = inutiles + 1'} WHERE url = ANY($1::text[])`, [d.liens]);
    },

    /** Une fois par jour au plus : efface ce qui est trop vieux et revérifie les vidéos auprès de YouTube. */
    async entretenir(cleYoutube?: string, appel: typeof fetch = fetch, maintenant = Date.now()) {
      if (maintenant < prochainEntretien) return;
      prochainEntretien = maintenant + 24 * 60 * 60 * 1000;
      await preparer();
      if (cleYoutube) {
        const vieilles = await sql<{ url: string }>(`SELECT url FROM savoirs WHERE type = 'video' AND verifie_le < now() - interval '25 days' ORDER BY verifie_le LIMIT 50`);
        if (vieilles.length) {
          const id = (u: string) => new URL(u).searchParams.get('v')!;
          const q = new URLSearchParams({ part: 'snippet', id: vieilles.map((v) => id(v.url)).join(','), key: cleYoutube });
          const r = await appel(`https://www.googleapis.com/youtube/v3/videos?${q}`, { signal: AbortSignal.timeout(10_000) });
          if (r.ok) {
            const vues = new Map(((await r.json()) as { items: { id: string; snippet: { title: string } }[] }).items.map((v) => [v.id, v.snippet.title]));
            for (const { url } of vieilles) {
              const titre = vues.get(id(url));
              if (titre) await sql('UPDATE savoirs SET titre = $2, verifie_le = now() WHERE url = $1', [url, titre]);
              else await sql('DELETE FROM savoirs WHERE url = $1', [url]);
            }
          }
        }
      }
      await sql(`DELETE FROM savoirs WHERE verifie_le < now() - make_interval(days => CASE type WHEN 'video' THEN ${JOURS_VIDEO} ELSE ${JOURS_WEB} END)`);
      await sql(`DELETE FROM demandes WHERE le < now() - interval '${JOURS_DEMANDES} days'`);
    },
  };
}
export type Memoire = ReturnType<typeof creerMemoire>;
