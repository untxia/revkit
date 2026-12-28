import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, test } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { Demande, creerLimite } from '../../src/lib/assistant/demande';
import { lireIdentifiant } from '../../src/lib/assistant/identifiants';
import { repondre, type Evenement } from '../../src/lib/assistant/agent';
import { anonymiser, creerMemoire, type Memoire, type Sql } from '../../src/lib/assistant/memoire';
import { chercherModele, chercherVideos, identifier, type Modele } from '../../src/lib/assistant/outils';

const dossier = 'src/content/modeles/';
const modeles = readdirSync(dossier).map((f) => {
  const m = JSON.parse(readFileSync(dossier + f, 'utf8'));
  return { ...m, slug: f.replace('.json', ''), videos: m.videos.map((v: object) => ({ moteurs: [], ...v })) } as Modele;
});
const reponse = (corps: unknown, status = 200) => (async () => Response.json(corps, { status })) as unknown as typeof fetch;

describe('identifiants', () => {
  test.each([
    ['ab 123 cd', 'plaque', 'AB-123-CD'],
    ['1234 AB 64', 'plaque', '1234-AB-64'],
    ['12 ABC 2A', 'plaque', '12-ABC-2A'],
    ['vf1dz0n0641118804', 'vin', 'VF1DZ0N0641118804'],
  ])('%s', (saisie, type, valeur) => expect(lireIdentifiant(saisie)).toMatchObject({ type, valeur }));
  test('constructeur du VIN', () => {
    expect(lireIdentifiant('VR3DZ0N0641118804')).toMatchObject({ constructeur: 'Peugeot' });
    expect(lireIdentifiant('ZZZDZ0N0641118804')).toMatchObject({ constructeur: undefined });
  });
  test.each(['', 'clio 5', 'AI-123-CD', 'VF1DZ0N064111880', 'VF1DZ0N064111880O'])('refuse « %s »', (s) => expect(lireIdentifiant(s)).toBeNull());
});

describe('outils', () => {
  test('modèle du catalogue', () => {
    expect(chercherModele(modeles, 'renault clio').map((m) => m.fiche)).toEqual(['/modeles/renault-clio-5']);
    expect(chercherModele(modeles, 'Peugeot 208 PureTech')).toHaveLength(1);
    expect(chercherModele(modeles, 'Tesla Model 3')).toEqual([]);
  });
  test('sans service de plaques, demande la carte grise', async () => {
    expect(await identifier('AB-123-CD', undefined)).toMatchObject({ format: 'plaque valide', aDemander: expect.stringContaining('D.3') });
  });
  test('avec service : ni VIN ni plaque ne ressortent', async () => {
    const r = await identifier('AB-123-CD', 'cle', reponse({ code_erreur: 200, data: { marque: 'RENAULT', modele: 'CLIO V', vin: 'VF1DZ0N0641118804', immat: 'AB-123-CD' } }));
    expect(r).toMatchObject({ vehicule: { marque: 'RENAULT', modele: 'CLIO V' } });
    expect(JSON.stringify(r)).not.toMatch(/VF1DZ|AB-123/);
  });
  test('service en panne', async () => {
    expect(await identifier('AB-123-CD', 'cle', (async () => { throw new TypeError('réseau'); }) as typeof fetch)).toMatchObject({ identification: expect.stringContaining('indisponible') });
  });
  test('clé de plaques refusée : pas « véhicule non trouvé »', async () => {
    expect(await identifier('AB-123-CD', 'cle', reponse({ data: [], code_erreur: 401 }, 401))).toMatchObject({ identification: expect.stringContaining('indisponible') });
  });
  test('YouTube', async () => {
    const items = [{ id: { videoId: 'abc' }, snippet: { title: 'Vidange d&#39;une Clio', channelTitle: 'Garage', publishedAt: '2024-02-03T00:00:00Z' } }];
    expect(await chercherVideos('x', 'cle', reponse({ items }))).toEqual({ videos: [{ titre: "Vidange d'une Clio", chaine: 'Garage', date: '2024-02-03', url: 'https://www.youtube.com/watch?v=abc' }] });
    expect(await chercherVideos('x', 'cle', reponse({}, 403))).toHaveProperty('erreur');
  });
});

describe('demande', () => {
  const u = { role: 'user', content: 'a' }, a = { role: 'assistant', content: 'b' };
  test('alternance et taille', () => {
    expect(Demande.safeParse({ messages: [u, a, u] }).success).toBe(true);
    for (const messages of [[], [a], [u, a], [u, u, u], [{ ...u, content: 'x'.repeat(1001) }], [{ role: 'system', content: 'x' }]])
      expect(Demande.safeParse({ messages }).success).toBe(false);
  });
  test('limite par heure', () => {
    const ok = creerLimite(2, 1000);
    expect([ok('a', 0), ok('a', 1), ok('a', 2), ok('b', 2), ok('a', 1000)]).toEqual([true, true, false, true, true]);
  });
});

describe('mémoire', () => {
  let sql: Sql, memoire: Memoire;
  const video = { url: 'https://www.youtube.com/watch?v=vid1', titre: 'Vidange Clio 5 TCe 100', type: 'video' as const, recherche: 'vidange clio 5 tce 100' };
  const trace = { question: 'Vidange ? ma plaque AB-123-CD', reponse: 'Voici', outils: [], recherches: ['vidange clio 5 AB-123-CD'], cites: [video.url], liens: [video] };
  beforeAll(() => {
    const base = new PGlite();
    sql = async (t, v) => (await base.query(t, v)).rows as never;
    memoire = creerMemoire(sql);
  });
  test('anonymise', () => {
    expect(anonymiser('ab123cd, 1234 AB 64, VF1DZ0N0641118804, a.b@c.fr, 06 12 34 56 78')).toBe('[plaque], [plaque], [numéro de série], [courriel], [téléphone]');
    const normal = 'Clio 5 1.0 TCe 100 de 2020, 208 1.2 PureTech, référence 7701208265';
    expect(anonymiser(normal)).toBe(normal);
  });
  test('retient, retrouve et tient compte des avis', async () => {
    const ids = [];
    for (let i = 0; i < 3; i++) ids.push(await memoire.enregistrer(trace));
    expect(JSON.stringify(await sql('SELECT question, recherches FROM demandes'))).not.toContain('AB-123-CD');
    expect(await memoire.chercher('vidange Clio 5')).toMatchObject([{ url: video.url }]);
    expect(await memoire.chercher('plaquettes frein Golf 8')).toEqual([]);
    await memoire.noter(ids[0], false);
    await memoire.noter(ids[0], false); // compté une seule fois
    await memoire.noter(ids[1], false);
    expect(await memoire.chercher('vidange Clio 5')).toMatchObject([{ inutiles: 2 }]);
    await memoire.noter(ids[2], false);
    expect(await memoire.chercher('vidange Clio 5')).toEqual([]);
  });
  test('entretien : vidéo retirée, vidéo revérifiée, vieilles demandes', async () => {
    await sql('DELETE FROM savoirs');
    await memoire.enregistrer({ ...trace, cites: [], liens: [video, { ...video, url: 'https://www.youtube.com/watch?v=vid2' }] });
    await sql("UPDATE savoirs SET verifie_le = now() - interval '26 days'");
    await sql("UPDATE demandes SET le = now() - interval '91 days'");
    await memoire.entretenir('cle', reponse({ items: [{ id: 'vid1', snippet: { title: 'Nouveau titre' } }] }));
    expect(await sql('SELECT url, titre FROM savoirs')).toEqual([{ url: video.url, titre: 'Nouveau titre' }]);
    expect(await sql('SELECT id FROM demandes')).toEqual([]);
  });
});

test('l’assistant retient la page de pièces citée, pas les autres résultats', async () => {
  const base = new PGlite();
  const sql: Sql = async (t, v) => (await base.query(t, v)).rows as never;
  const memoire = creerMemoire(sql);
  const recherche = { type: 'server_tool_use', id: 's1', name: 'web_search', input: { query: 'plaquettes 208 AB-123-CD' } };
  const resultat = { type: 'web_search_tool_result', tool_use_id: 's1', content: [1, 2].map((n) => ({ type: 'web_search_result', url: `https://pieces.test/${n}`, title: `Plaquettes 208 n°${n}` })) };
  const texte = '[Plaquettes](https://pieces.test/1) et [autre](https://invente.test/)';
  const flux = {
    async *[Symbol.asyncIterator]() {
      yield { type: 'content_block_start', content_block: recherche };
      yield { type: 'content_block_start', content_block: resultat };
      yield { type: 'content_block_delta', delta: { type: 'text_delta', text: texte } };
    },
    finalMessage: async () => ({ stop_reason: 'end_turn', content: [recherche, resultat, { type: 'text', text: texte }] }),
  };
  const client = { beta: { messages: { toolRunner: async function* () { yield flux; } } } } as never;
  const evts: Evenement[] = [];
  for await (const e of repondre({ client, modeles, cles: {}, memoire, messages: [{ role: 'user', content: 'Plaquettes ?' }] })) evts.push(e);
  expect(evts.map((e) => e.t)).toEqual(['etape', 'liens', 'texte', 'liens', 'id']);
  expect(await sql('SELECT url, mots FROM savoirs')).toEqual([{ url: 'https://pieces.test/1', mots: ['plaquettes', '208', 'plaque', 'n', '1'] }]);
  expect(await sql('SELECT liens FROM demandes')).toEqual([{ liens: ['https://pieces.test/1'] }]);
});
