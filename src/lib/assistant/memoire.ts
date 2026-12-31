import { estPhrase, lireIdentifiant } from './identifiants';
import type { Savoir, VideoApprise } from './repondre';
import { IDS_THEMES, type IdTheme } from './themes';

/** Exécute une requête Postgres et rend les lignes. */
export type Sql = <T = Record<string, unknown>>(texte: string, valeurs?: unknown[]) => Promise<T[]>;

export const JOURS_DEMANDES = 90;
/** Règle de YouTube : 30 jours au plus sans rafraîchir. https://developers.google.com/youtube/terms/developer-policies */
export const JOURS_VIDEO = 30;
/** Une empreinte de visiteur change chaque mois : inutile de la garder plus longtemps. */
export const JOURS_VISITEUR = 31;
/** YouTube permet 100 recherches par jour, comptées de minuit à minuit en Californie. https://developers.google.com/youtube/v3/determine_quota_cost */
export const RECHERCHES_PAR_JOUR = 90;
/** Un mot nouveau n'est utilisé qu'après ce nombre de confirmations. */
export const CONFIRMATIONS = 3;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS demandes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    le timestamptz NOT NULL DEFAULT now(),
    question text NOT NULL,
    type text NOT NULL,
    slug text,
    theme text,
    liens text[] NOT NULL,
    inconnus text[] NOT NULL,
    via_appris text[] NOT NULL,
    utile boolean,
    precisee boolean NOT NULL DEFAULT false
  )`,
  `CREATE TABLE IF NOT EXISTS mots_appris (
    mot text NOT NULL,
    theme text NOT NULL,
    fois integer NOT NULL DEFAULT 1,
    le timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (mot, theme)
  )`,
  'CREATE TABLE IF NOT EXISTS notes (url text PRIMARY KEY, note integer NOT NULL)',
  // Ancienne table : une vidéo n'y servait qu'à une voiture. Son contenu se retrouve par une recherche.
  'DROP TABLE IF EXISTS videos_apprises',
  `CREATE TABLE IF NOT EXISTS videos_youtube (
    slug text NOT NULL,
    theme text NOT NULL,
    url text NOT NULL,
    titre text NOT NULL,
    chaine text NOT NULL,
    rang integer NOT NULL,
    le timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (slug, theme, url)
  )`,
  // Une personne ne compte qu'une fois par mot et par vidéo. `qui` est une empreinte, jamais une adresse.
  'CREATE TABLE IF NOT EXISTS voix (qui text, sur text, le timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (qui, sur))',
  'CREATE TABLE IF NOT EXISTS recherches (slug text, theme text, le timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (slug, theme))',
  // Compteur de visiteurs : `visiteurs` évite de compter deux fois, `visites` garde seulement un nombre par jour.
  'CREATE TABLE IF NOT EXISTS visiteurs (qui text PRIMARY KEY, le timestamptz NOT NULL DEFAULT now())',
  'CREATE TABLE IF NOT EXISTS visites (jour date PRIMARY KEY, n integer NOT NULL)',
];

/** Retire plaques, VIN, courriels et téléphones avant tout enregistrement. */
export function anonymiser(texte: string) {
  const s = '[\\s._/\\-‐-―]*';
  const plaque = (x: string) => (lireIdentifiant(x)?.type === 'plaque' && !estPhrase(x) ? '[plaque]' : x);
  return texte
    .replace(/[\p{L}\p{N}._%+-]+\s?(?:@|\(at\)|\[at\])\s?[\p{L}\p{N}-]+(?:\s?\.\s?[\p{L}\p{N}-]+)+/giu, '[courriel]')
    .replace(new RegExp(`\\b[A-HJ-NPR-Z0-9](?:${s}[A-HJ-NPR-Z0-9]){16}\\b`, 'gi'), (x) => (/\d/.test(x) && lireIdentifiant(x)?.type === 'vin' && (/^\S+$/.test(x) || (x.match(/\d/g)!.length >= 5 && !/[a-z]{4}/i.test(x))) ? '[numéro de série]' : x))
    .replace(/(?:\+|\b00)\d{1,3}(?:[\s._/()-]*\d){6,12}\b/g, '[téléphone]')
    .replace(/(?<![\d.])0[\s._/-]*[1-9](?:[\s._/-]*\d){8}\b/g, '[téléphone]')
    .replace(new RegExp(`\\b[A-Z]{2}${s}\\d{3}${s}[A-Z]{2}\\b`, 'gi'), plaque)
    .replace(new RegExp(`\\b\\d{1,4}${s}[A-Z]{2,3}${s}(?:\\d{2}|2[AB]|97\\d)\\b`, 'gi'), plaque);
}

const connu = (t: string): t is IdTheme => (IDS_THEMES as string[]).includes(t);

export type Trace = { question: string; type: string; slug?: string; theme?: IdTheme; liens: string[]; inconnus: string[]; viaAppris: string[] };

export function creerMemoire(sql: Sql) {
  let pret: Promise<void> | undefined;
  let prochainMenage = 0;
  const preparer = () =>
    (pret ??= (async () => { for (const s of SCHEMA) await sql(s); })().catch((e) => { pret = undefined; throw e; }));

  /** Vrai la première fois que cette personne se prononce sur ce sujet. */
  const premiereVoix = async (qui: string, sur: string) =>
    (await sql('INSERT INTO voix (qui, sur) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING qui', [qui, sur])).length > 0;

  return {
    /** Tout ce qui a été appris et qui est assez sûr pour servir. `slugs` limite les vidéos à ces voitures. */
    async savoir(slugs: string[] | null = null): Promise<Savoir> {
      await preparer();
      const appris = await sql<{ mot: string; theme: string; fois: number }>('SELECT mot, theme, fois FROM mots_appris ORDER BY mot, fois DESC');
      const surs = new Map<string, IdTheme>();
      appris.forEach((a, i) => {
        // Si les gens hésitent entre deux sujets, le mot reste ambigu : on continue de demander.
        const second = appris[i + 1]?.mot === a.mot ? appris[i + 1].fois : 0;
        if (appris[i - 1]?.mot !== a.mot && a.fois >= CONFIRMATIONS && a.fois >= second * 2 && connu(a.theme)) surs.set(a.mot, a.theme);
      });
      const notes = await sql<{ url: string; note: number }>('SELECT url, note FROM notes');
      const videos = await sql<VideoApprise>(`SELECT slug, theme, titre, chaine, url FROM videos_youtube
        WHERE le > now() - interval '${JOURS_VIDEO} days' AND ($1::text[] IS NULL OR slug = ANY($1)) ORDER BY slug, theme, rang`, [slugs]);
      return { appris: surs, notes: new Map(notes.map((n) => [n.url, n.note])), videos: videos.filter((v) => connu(v.theme)) };
    },

    async enregistrer(t: Trace) {
      await preparer();
      const [{ id }] = await sql<{ id: string }>(
        'INSERT INTO demandes (question, type, slug, theme, liens, inconnus, via_appris) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id',
        [
          anonymiser(t.question), t.type, t.slug ?? null, t.theme ?? null, t.liens,
          // Au plus trois mots, sans chiffre : au-delà, on ne saurait pas lequel compte.
          t.inconnus.length > 3 ? [] : t.inconnus.filter((m) => /^[a-z]{3,24}$/.test(m)), t.viaAppris,
        ],
      );
      return id;
    },

    /** La personne a choisi un sujet après une question mal comprise : ses mots désignent ce sujet. Une fois par question. */
    async preciser(id: string, theme: IdTheme, qui: string) {
      await preparer();
      const [d] = await sql<{ inconnus: string[] }>(
        `UPDATE demandes SET precisee = true, theme = $2 WHERE id = $1 AND NOT precisee AND type IN ('choix', 'inconnu') AND le > now() - interval '1 hour' RETURNING inconnus`,
        [id, theme],
      );
      for (const mot of d?.inconnus ?? [])
        if (await premiereVoix(qui, `mot:${mot}`)) await sql('INSERT INTO mots_appris (mot, theme) VALUES ($1, $2) ON CONFLICT (mot, theme) DO UPDATE SET fois = mots_appris.fois + 1, le = now()', [mot, theme]);
    },

    /** Avis Oui/Non, un seul par question. Un Non fait aussi douter des mots appris qui ont mené là. */
    async noter(id: string, utile: boolean, qui: string) {
      await preparer();
      const [d] = await sql<{ liens: string[]; via_appris: string[]; theme: string | null }>(
        'UPDATE demandes SET utile = $2 WHERE id = $1 AND utile IS NULL RETURNING liens, via_appris, theme', [id, utile]);
      if (!d) return;
      const n = utile ? 1 : -1;
      for (const url of d.liens) if (await premiereVoix(qui, `video:${url}`)) await sql('INSERT INTO notes (url, note) VALUES ($1, $2) ON CONFLICT (url) DO UPDATE SET note = notes.note + $2', [url, n]);
      for (const mot of d.via_appris)
        if (await premiereVoix(qui, `avis:${mot}`)) await sql('UPDATE mots_appris SET fois = fois + $3 WHERE mot = $1 AND theme = $2', [mot, d.theme, n]);
    },

    /** Vidéos trouvées pour une voiture et un sujet, dans l'ordre de YouTube, sans celles que les visiteurs ont écartées. */
    async videosDe(slug: string, theme: IdTheme) {
      await preparer();
      return sql<VideoApprise>(`SELECT v.slug, v.theme, v.titre, v.chaine, v.url FROM videos_youtube v LEFT JOIN notes n ON n.url = v.url
        WHERE v.slug = $1 AND v.theme = $2 AND v.le > now() - interval '${JOURS_VIDEO} days' AND coalesce(n.note, 0) > -3 ORDER BY v.rang`, [slug, theme]);
    },

    /** Vrai une seule fois par semaine pour un même besoin, et tant que la limite du jour n'est pas atteinte. */
    async peutChercher(slug: string, theme: IdTheme) {
      await preparer();
      const r = await sql(
        `INSERT INTO recherches (slug, theme) SELECT $1, $2
         WHERE (SELECT count(*) FROM recherches WHERE le >= date_trunc('day', now() AT TIME ZONE 'America/Los_Angeles') AT TIME ZONE 'America/Los_Angeles') < ${RECHERCHES_PAR_JOUR}
         ON CONFLICT (slug, theme) DO UPDATE SET le = now() WHERE recherches.le < now() - interval '7 days' RETURNING slug`, [slug, theme]);
      return r.length > 0;
    },

    /** YouTube n'a pas répondu : la même recherche pourra être refaite. */
    async annulerRecherche(slug: string, theme: IdTheme) {
      await preparer();
      await sql('DELETE FROM recherches WHERE slug = $1 AND theme = $2', [slug, theme]);
    },

    async apprendreVideos(videos: VideoApprise[]) {
      await preparer();
      for (const [rang, v] of videos.entries())
        await sql(`INSERT INTO videos_youtube (slug, theme, url, titre, chaine, rang) VALUES ($1, $2, $3, $4, $5, $6)
          ON CONFLICT (slug, theme, url) DO UPDATE SET titre = excluded.titre, chaine = excluded.chaine, rang = excluded.rang, le = now()`, [v.slug, v.theme, v.url, v.titre, v.chaine, rang]);
    },

    /** Compte un visiteur, une fois par empreinte, et rend le total. Sans empreinte : le total seulement. */
    async visite(qui?: string) {
      await preparer();
      if (qui) await sql(`WITH nouveau AS (INSERT INTO visiteurs (qui) VALUES ($1) ON CONFLICT DO NOTHING RETURNING qui)
        INSERT INTO visites (jour, n) SELECT (now() AT TIME ZONE 'Europe/Paris')::date, 1 FROM nouveau ON CONFLICT (jour) DO UPDATE SET n = visites.n + 1`, [qui]);
      return (await sql<{ total: number }>('SELECT coalesce(sum(n), 0)::int AS total FROM visites'))[0].total;
    },

    /** Pour la page de suivi. */
    async bilan() {
      await preparer();
      const [resume] = await sql(`SELECT count(*)::int AS demandes, (count(*) FILTER (WHERE type = 'reponse'))::int AS repondues,
        (count(*) FILTER (WHERE utile))::int AS utiles, (count(*) FILTER (WHERE NOT utile))::int AS inutiles FROM demandes WHERE le > now() - interval '30 days'`);
      const [visiteurs] = await sql(`SELECT coalesce(sum(n), 0)::int AS total, coalesce(sum(n) FILTER (WHERE jour > (now() AT TIME ZONE 'Europe/Paris')::date - 7), 0)::int AS semaine,
        coalesce(sum(n) FILTER (WHERE jour = (now() AT TIME ZONE 'Europe/Paris')::date), 0)::int AS jour FROM visites`);
      return {
        visiteurs,
        resume,
        manques: await sql(`SELECT slug, theme, count(*)::int AS fois FROM demandes WHERE type = 'vide' AND theme IS NOT NULL AND slug IS NOT NULL GROUP BY slug, theme ORDER BY fois DESC LIMIT 20`),
        incomprises: await sql(`SELECT question, count(*)::int AS fois FROM demandes WHERE type = 'inconnu' OR utile = false GROUP BY question ORDER BY fois DESC, max(le) DESC LIMIT 30`),
        appris: await sql('SELECT mot, theme, fois FROM mots_appris ORDER BY fois DESC, mot LIMIT 100'),
      };
    },
    async oublier(mot: string, theme: string) {
      await preparer();
      await sql('DELETE FROM mots_appris WHERE mot = $1 AND theme = $2', [mot, theme]);
    },

    /** Une fois par jour au plus : efface ce qui est trop vieux. */
    async menage(maintenant = Date.now()) {
      if (maintenant < prochainMenage) return;
      prochainMenage = maintenant + 24 * 60 * 60 * 1000;
      await preparer();
      await sql(`DELETE FROM demandes WHERE le < now() - interval '${JOURS_DEMANDES} days'`);
      await sql(`DELETE FROM voix WHERE le < now() - interval '${JOURS_DEMANDES} days'`);
      await sql(`DELETE FROM visiteurs WHERE le < now() - interval '${JOURS_VISITEUR} days'`);
      await sql(`DELETE FROM videos_youtube WHERE le < now() - interval '${JOURS_VIDEO} days'`);
      await sql(`DELETE FROM recherches WHERE le < now() - interval '${JOURS_VIDEO} days'`);
      await sql(`DELETE FROM mots_appris WHERE fois < 1 OR (fois < ${CONFIRMATIONS} AND le < now() - interval '${JOURS_DEMANDES} days')`);
    },
  };
}
export type Memoire = ReturnType<typeof creerMemoire>;
