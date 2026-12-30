import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { generationAVerifier, titreDeVoiture, type Voiture } from '../../src/lib/assistant/catalogue';
import { chercherVideosVoiture } from '../../src/lib/assistant/internet';
import { RECHERCHES_PAR_JOUR, creerMemoire, type Memoire, type Sql } from '../../src/lib/assistant/memoire';
import { SAVOIR_VIDE, repondre } from '../../src/lib/assistant/repondre';
import { videosPour } from '../../src/lib/assistant/videos';

const catalogue: Voiture[] = readdirSync('src/catalogue').flatMap((f) => {
  const j = JSON.parse(readFileSync(`src/catalogue/${f}`, 'utf8'));
  return j.modeles.map((m: { nom: string; slug: string; debut: number; fin?: number }) => ({ marque: j.marque, nom: m.nom, lien: `/voitures/${m.slug}`, debut: m.debut, fin: m.fin }));
});
const voiture = (nom: string) => catalogue.find((v) => `${v.marque} ${v.nom}` === nom)!;
const reponseYoutube = (titres: string[]) => async () =>
  Response.json({ items: titres.map((title, i) => ({ id: { videoId: `video-${String(i).padStart(5, '0')}` }, snippet: { title, channelTitle: 'Garage &amp; Co' } })) });

describe('le titre parle-t-il de cette voiture ?', () => {
  test.each([
    ['Peugeot 308 II', 'Changer les plaquettes Peugeot 308 II', true],
    ['Peugeot 308 II', 'Changer les plaquettes Peugeot 308 2', true],
    ['Peugeot 308 II', 'Changer les plaquettes Peugeot 308', true],
    ['Peugeot 308 II', 'Changer les plaquettes Peugeot 308 III', false],
    ['Peugeot 308 II', 'Changer les plaquettes Peugeot 3008', false],
    ['Peugeot 308 II', 'Changer les plaquettes Renault Clio 4', false],
    ['BMW Série 3 (F30)', 'BMW Série 3 F30 : vidange', true],
    ['BMW Série 3 (F30)', 'Vidange BMW F30 320d', true],
    ['BMW Série 3 (F30)', 'BMW Série 3 E90 : vidange', false],
    ['Mercedes-Benz Classe A (Type 176)', 'Vidange Mercedes Classe A W176', true],
    ['Mercedes-Benz Classe A (Type 176)', 'Vidange Mercedes Classe A W168', false],
    ['Mercedes-Benz Classe A (Type 176)', 'Vidange Mercedes Classe A 177 ch', true],
  ])('%s, « %s » : %s', (nom, titre, attendu) => {
    expect(titreDeVoiture(titre, voiture(nom), catalogue)).toBe(attendu);
  });
});

describe('la génération est-elle à vérifier ?', () => {
  test.each([
    ['Peugeot 308 II', 'Changer les Disques et Plaquettes avant sur Peugeot 308', true],
    ['Peugeot 308 II', 'Changer les Disques et Plaquettes avant Peugeot 308 2', false],
    ['Renault Clio IV', 'Vidange Clio 4 0.9 TCe', false],
    ['BMW Série 3 (F30)', 'vidange BMW série 3 316i', true],
    ['BMW Série 3 (F30)', 'vidange BMW 330d xd F30 F31 N57', false],
    ['Mercedes-Benz Classe A (Type 176)', 'Changer batterie MERCEDES CLASSE A W176', false],
    ['Renault Mégane III', 'Distribution calage 1.5 Dci megane clio', true],
    ['Peugeot 208 II (depuis 2023)', 'Freins Peugeot 208 2', false],
    // Une seule fiche pour tout le modèle : rien à préciser.
    ['Toyota RAV4', 'Essai Toyota RAV4 hybride', false],
    ['Peugeot 206', 'Remplacer le condenseur de climatisation sur 206', false],
  ])('%s, « %s » : %s', (nom, titre, attendu) => {
    expect(generationAVerifier(titre, voiture(nom), catalogue)).toBe(attendu);
  });
});

describe('recherche YouTube', () => {
  test('envoie la voiture et le sujet, garde les bons titres', async () => {
    let url!: URL;
    const appel = (async (u: URL) => {
      url = u;
      return reponseYoutube(['Peugeot 308 II : changer les plaquettes &amp; disques', 'Peugeot 308 II : la vidange', 'Freins Peugeot 208'])();
    }) as unknown as typeof fetch;
    const videos = await chercherVideosVoiture(voiture('Peugeot 308 II'), 'freins', 'cle', catalogue, appel);
    expect(videos).toEqual([{ slug: 'peugeot-308-ii', theme: 'freins', titre: 'Peugeot 308 II : changer les plaquettes & disques', chaine: 'Garage & Co', url: 'https://www.youtube.com/watch?v=video-00000' }]);
    expect(url.searchParams.get('q')).toBe('Peugeot 308 II Plaquettes et disques de frein');
    expect(url.searchParams.get('videoEmbeddable')).toBe('true');
  });
  test('garde le code du châssis, pas les autres précisions du catalogue', async () => {
    const q = async (nom: string) => {
      let url!: URL;
      await chercherVideosVoiture(voiture(nom), 'vidange', 'cle', catalogue, (async (u: URL) => { url = u; return Response.json({}); }) as unknown as typeof fetch);
      return url.searchParams.get('q');
    };
    expect(await q('BMW Série 3 (F30)')).toBe('BMW Série 3 F30 Vidange et filtre à huile');
    expect(await q('Mercedes-Benz Classe A (Type 176)')).toBe('Mercedes-Benz Classe A Type 176 Vidange et filtre à huile');
    expect(await q('Peugeot 208 II (depuis 2023)')).toBe('Peugeot 208 II Vidange et filtre à huile');
    expect(await q('Renault Kangoo II')).toBe('Renault Kangoo II Vidange et filtre à huile');
    expect(await q('Renault Kangoo III - Nissan Townstar')).toBe('Renault Kangoo III Vidange et filtre à huile');
  });
});

describe('mémoire des vidéos', () => {
  let sql: Sql;
  let memoire: Memoire;
  const v = (slug: string, n = 0) => ({ slug, theme: 'freins' as const, titre: `Freins ${n}`, chaine: 'Garage', url: `https://www.youtube.com/watch?v=video-0000${n}` });
  beforeEach(async () => {
    const db = await PGlite.create();
    sql = async (t, x) => (await db.query(t, x)).rows as never;
    memoire = creerMemoire(sql);
  });

  test('une seule recherche, puis la réponse gardée, dans l’ordre de YouTube', async () => {
    const chercher = vi.fn(async () => [v('a', 2), v('a', 1)]);
    const un = await videosPour(memoire, 'a', 'freins', chercher);
    expect(un.map((x) => x.titre)).toEqual(['Freins 2', 'Freins 1']);
    expect(await videosPour(memoire, 'a', 'freins', chercher)).toEqual(un);
    expect(chercher).toHaveBeenCalledTimes(1);
  });
  test('la même vidéo peut servir à deux voitures', async () => {
    await memoire.apprendreVideos([v('a')]);
    await memoire.apprendreVideos([v('b')]);
    expect(await memoire.videosDe('a', 'freins')).toHaveLength(1);
    expect(await memoire.videosDe('b', 'freins')).toHaveLength(1);
  });
  test('après 30 jours, une vidéo n’est plus montrée et la recherche repart', async () => {
    await videosPour(memoire, 'a', 'freins', async () => [v('a')]);
    await sql("UPDATE videos_youtube SET le = now() - interval '31 days'");
    await sql("UPDATE recherches SET le = now() - interval '31 days'");
    expect(await memoire.videosDe('a', 'freins')).toEqual([]);
    expect(await videosPour(memoire, 'a', 'freins', async () => [v('a', 5)])).toMatchObject([{ titre: 'Freins 5' }]);
  });
  test('une vidéo jugée mauvaise par trois personnes n’est plus montrée', async () => {
    await memoire.apprendreVideos([v('a', 1), v('a', 2)]);
    await sql('INSERT INTO notes (url, note) VALUES ($1, -3)', [v('a', 1).url]);
    expect((await memoire.videosDe('a', 'freins')).map((x) => x.titre)).toEqual(['Freins 2']);
  });
  test('une panne de YouTube n’empêche pas de réessayer', async () => {
    await expect(videosPour(memoire, 'a', 'freins', async () => { throw new Error('YouTube 403'); })).rejects.toThrow('403');
    expect(await videosPour(memoire, 'a', 'freins', async () => [v('a')])).toHaveLength(1);
  });
  test('s’arrête avant la limite quotidienne de YouTube, et repart le lendemain', async () => {
    await memoire.videosDe('a', 'freins'); // crée les tables
    await sql(`INSERT INTO recherches (slug, theme) SELECT 'x' || i, 'freins' FROM generate_series(1, ${RECHERCHES_PAR_JOUR}) i`);
    expect(await memoire.peutChercher('a', 'freins')).toBe(false);
    await sql("UPDATE recherches SET le = now() - interval '25 hours'");
    expect(await memoire.peutChercher('a', 'freins')).toBe(true);
  });
  test('sans clé, rien n’est cherché ni compté', async () => {
    expect(await videosPour(memoire, 'a', 'freins')).toEqual([]);
    expect(await memoire.peutChercher('a', 'freins')).toBe(true);
  });
});

describe('assistant', () => {
  const demander = (question: string, videos = SAVOIR_VIDE.videos) => repondre({ question, contexte: {} }, [], { ...SAVOIR_VIDE, videos }, catalogue);
  test('dit quelle recherche faire pour une voiture du catalogue', () => {
    expect(demander('vidange Peugeot 308 II').cherche).toMatchObject({ voiture: { nom: '308 II' }, theme: 'vidange' });
    expect(demander('vidange Peugeot 308').cherche).toBeUndefined();
    expect(demander('Peugeot 308 II').cherche).toBeUndefined();
  });
  test('propose les vidéos trouvées, puis la fiche', () => {
    const { reponse } = demander('freins Peugeot 308 II', [{ slug: 'peugeot-308-ii', theme: 'freins', titre: 'Plaquettes 308 II', chaine: 'Garage', url: 'https://www.youtube.com/watch?v=abc' }]);
    expect(reponse.type).toBe('reponse');
    expect(reponse.liens.map((l) => l.titre)).toEqual(['Plaquettes 308 II', 'Peugeot 308 II']);
    expect(reponse.texte.join()).toContain('professionnel');
    expect(reponse.texte.join()).not.toContain('pas encore de vidéo');
    expect(reponse.liens[0].note).not.toContain('génération à vérifier');
  });
  test('prévient quand le titre ne donne pas la génération', () => {
    const video = { slug: 'peugeot-308-ii', theme: 'freins' as const, titre: 'Plaquettes Peugeot 308', chaine: 'Garage', url: 'https://www.youtube.com/watch?v=abc' };
    expect(demander('freins Peugeot 308 II', [video]).reponse.liens[0].note).toBe('Garage, trouvée sur YouTube, non vérifiée, génération à vérifier');
  });
});
