import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { beforeEach, describe, expect, test } from 'vitest';
import type { Modele } from '../../src/lib/assistant/comprendre';
import { lireIdentifiant } from '../../src/lib/assistant/identifiants';
import { chercherVideos } from '../../src/lib/assistant/internet';
import { creerLimite } from '../../src/lib/assistant/limite';
import { anonymiser, creerMemoire, type Memoire, type Sql } from '../../src/lib/assistant/memoire';
import { SAVOIR_VIDE, repondre, type Contexte, type Demande } from '../../src/lib/assistant/repondre';

const dossier = 'src/content/modeles/';
const modeles = readdirSync(dossier).map((f) => {
  const m = JSON.parse(readFileSync(dossier + f, 'utf8'));
  return { ...m, slug: f.replace('.json', ''), videos: m.videos.map((v: object) => ({ moteurs: [], generationAConfirmer: false, ...v })) } as Modele;
});
const clio = modeles.find((m) => m.modele === 'Clio')!;
const poser = (question: string, contexte: Contexte = {}, plus: Partial<Demande> = {}) => repondre({ question, contexte, ...plus }, modeles);
const id = (url: string) => url.slice(-11);

/** Question, type attendu, voiture, sujet. Ajouter ici chaque vraie question mal comprise. */
const QUESTIONS: [string, string, string?, string?][] = [
  ['Vidange Clio 5 TCe 100', 'reponse', 'renault-clio-5', 'vidange'],
  ['comment faire la vidange de ma clio 5 ?', 'reponse', 'renault-clio-5', 'vidange'],
  ['je veux changer l’huile de ma 208', 'reponse', 'peugeot-208-2', 'vidange'],
  ['vidnage clio', 'reponse', 'renault-clio-5', 'vidange'],
  ['changer les plaquetes de frein avant sur ma Peugeot 208', 'reponse', 'peugeot-208-2', 'freins'],
  ['disques sandero 3', 'reponse', 'dacia-sandero-3', 'freins'],
  ['liquide de frein golf 8', 'reponse', 'volkswagen-golf-8', 'liquide-frein'],
  ['j’ai le voyant service allumé sur ma golf', 'reponse', 'volkswagen-golf-8', 'service'],
  ['remise à zéro entretien VW Golf VIII', 'reponse', 'volkswagen-golf-8', 'service'],
  ['filtre à pollen sandero', 'reponse', 'dacia-sandero-3', 'filtre-habitacle'],
  ['Filtre à gasoil Clio 5 dci', 'reponse', 'renault-clio-5', 'filtre-gasoil'],
  ['quelle est la taille du coffre de la clio 5', 'reponse', 'renault-clio-5', 'coffre'],
  ['longueur golf 8', 'reponse', 'volkswagen-golf-8', 'dimensions'],
  ['combien de portes a la sandero ?', 'reponse', 'dacia-sandero-3', 'portes'],
  ['quels moteurs sur la 208 ?', 'reponse', 'peugeot-208-2', 'moteurs'],
  ['essai e-208', 'reponse', 'peugeot-208-2', 'essai'],
  ['avis sur la clio hybride', 'reponse', 'renault-clio-5', 'essai'],
  ['clio 5', 'reponse', 'renault-clio-5'],
  ['courroie de distribution 208 puretech', 'vide', 'peugeot-208-2', 'distribution'],
  ['batterie à plat clio 5', 'reponse', 'renault-clio-5', 'batterie'],
  ['batterie à plat golf 8', 'vide', 'volkswagen-golf-8', 'batterie'],
  ['pression des pneus clio 5', 'reponse', 'renault-clio-5', 'pneus'],
  ['réinitialiser la pression des pneus de ma 208', 'reponse', 'peugeot-208-2', 'pneus'],
  ['ampoule phare golf 8', 'vide', 'volkswagen-golf-8', 'eclairage'],
  ['vidange clio 4', 'vide', undefined, 'vidange'],
  ['essai golf 7', 'vide', undefined, 'essai'],
  ['vidange', 'choix', undefined, 'vidange'],
  ['ma renault', 'choix'],
  ['changer le filtre sur ma clio 5', 'choix', 'renault-clio-5'],
  ['AB-123-CD', 'choix'],
  ['ma plaque est ab 123 cd', 'choix'],
  ['VF1DZ0N0641118804', 'choix'],
  ['patins clio 5', 'inconnu', 'renault-clio-5'],
  ['recette de la tarte aux pommes', 'inconnu'],
  ['bonjour', 'reponse'],
  ['où trouver le numéro de série ?', 'reponse'],
  ['prix des pièces', 'reponse'],
];

describe('compréhension', () => {
  test.each(QUESTIONS)('%s', (q, type, slug, sujet) => {
    const { reponse } = poser(q);
    expect({ type: reponse.type, slug: reponse.contexte.slug, theme: reponse.contexte.theme }).toEqual({ type, slug, theme: sujet });
  });
  test('chaque vidéo du catalogue se retrouve en demandant son titre', () => {
    for (const m of modeles) for (const v of m.videos.filter((x) => x.type !== 'essai')) {
      const { liens } = poser(v.titre, {}, { slug: m.slug }).reponse;
      expect(liens.map((l) => id(l.url)), v.titre).toContain(v.youtube);
    }
  });
  test('le moteur filtre les vidéos', () => {
    const diesel = poser('vidange clio 5 diesel').reponse;
    expect(diesel.contexte.moteurs).toEqual(['dci-85', 'dci-115']);
    expect(diesel.texte.join()).toContain('rien pour votre moteur');
    expect(poser('essai golf 8 tsi 150').reponse.liens.map((l) => l.titre)).toEqual(expect.arrayContaining(['Golf 8 TSI 150 : meilleure que la Golf 7 ?']));
    expect(poser('essai golf 8 tsi 150').reponse.liens.map((l) => l.titre)).not.toContain('Golf 8 2020 : essai du TSI 130 essence');
  });
  test('garde le fil de la conversation', () => {
    const a = poser('vidange').reponse;
    expect(a.boutons.map((b) => b.slug)).toHaveLength(4);
    const b = poser('Renault Clio', a.contexte, { slug: 'renault-clio-5' }).reponse;
    expect(b).toMatchObject({ type: 'reponse', contexte: { slug: 'renault-clio-5', theme: 'vidange' } });
    expect(poser('et le coffre ?', b.contexte).reponse.texte[0]).toContain('391 litres');
    expect(poser('et sur la 208 ?', b.contexte).reponse).toMatchObject({ type: 'reponse', contexte: { slug: 'peugeot-208-2', theme: 'vidange' } });
    expect(poser('et la référence ?', b.contexte).reponse.liens[0].url).toContain('google.com/search?q=Renault+Clio+V+Vidange');
    expect(poser('pour la clio 4', b.contexte).reponse.type).toBe('vide');
  });
  test('sécurité, année, pièces', () => {
    expect(poser('freins clio 5').reponse.texte.join()).toContain('professionnel');
    expect(poser('vidange clio 5 de 2015').reponse.texte[0]).toContain('pas 2015');
    expect(poser('acheter plaquettes clio 5').reponse).toMatchObject({ type: 'reponse', contexte: { theme: 'freins' } });
    const ref = poser('référence plaquettes clio 5, plaque AB-123-CD', {}, { slug: clio.slug }).reponse;
    expect(ref.texte.join()).toContain('préfère ne pas en inventer');
    const lien = ref.liens.find((l) => l.url.startsWith('https://www.google.com/search?'))!;
    expect(new URL(lien.url).searchParams.get('q')).toBe('Renault Clio V Plaquettes et disques de frein référence pièce');
  });
});

describe('identifiants', () => {
  test.each([['ab 123 cd', 'AB-123-CD'], ['1234 AB 64', '1234-AB-64'], ['vf1dz0n0641118804', 'VF1DZ0N0641118804']])('%s', (s, valeur) => expect(lireIdentifiant(s)).toMatchObject({ valeur }));
  test.each(['', 'clio 5', 'AI-123-CD', 'VF1DZ0N064111880'])('refuse « %s »', (s) => expect(lireIdentifiant(s)).toBeNull());
  test('anonymise sans abîmer le reste', () => {
    expect(anonymiser('ab123cd, 1234 AB 64, VF1DZ0N0641118804, a.b@c.fr, 06 12 34 56 78')).toBe('[plaque], [plaque], [numéro de série], [courriel], [téléphone]');
    for (const x of ['AB - 123 - CD', 'AB_123_CD', 'AB/123/CD', 'AB–123–CD', 'VF1.RFA00066123456', '06/12/34/56/78', '+33 (0)6 12 34 56 78', '06  12  34  56  78', '06 123 456 78', '+32 470 12 34 56', 'jean(at)exemple.fr', 'éloïse@exemple.fr'])
      expect(anonymiser(`voici ${x} merci`), x).toMatch(/^voici \[[^\]]+\] merci$/);
    for (const x of ['ma 208 ne démarre pas', 'la 206 de ma mère, vidange']) expect(anonymiser(x)).toBe(x);
    const normal = 'Clio 5 1.0 TCe 100 de 2020, 208 1.2 PureTech, référence 7701208265';
    expect(anonymiser(normal)).toBe(normal);
  });
});

describe('apprentissage', () => {
  let sql: Sql, memoire: Memoire;
  beforeEach(() => {
    const base = new PGlite();
    sql = async (t, v) => (await base.query(t, v)).rows as never;
    memoire = creerMemoire(sql);
  });
  const demander = async (question: string) => {
    const r = repondre({ question, contexte: {} }, modeles, await memoire.savoir());
    const c = r.reponse.contexte;
    return { ...r.reponse, id: await memoire.enregistrer({ question, type: r.reponse.type, slug: c.slug, theme: c.theme, liens: r.reponse.liens.map((l) => l.url), inconnus: r.inconnus, viaAppris: r.viaAppris }) };
  };

  test('le compteur compte chaque visiteur une seule fois', async () => {
    expect(await memoire.visite()).toBe(0);
    expect(await memoire.visite('a')).toBe(1);
    expect(await memoire.visite('a')).toBe(1);
    expect(await memoire.visite('b')).toBe(2);
    expect(await memoire.visite()).toBe(2);
    expect((await memoire.bilan()).visiteurs).toEqual({ total: 2, semaine: 2, jour: 2 });
    // L'empreinte s'efface, le nombre reste.
    await sql("UPDATE visiteurs SET le = now() - interval '40 days'");
    await memoire.menage();
    expect(await sql('SELECT * FROM visiteurs')).toHaveLength(0);
    expect(await memoire.visite()).toBe(2);
  });

  test('un mot inconnu est compris après trois confirmations, pour toutes les voitures', async () => {
    for (let i = 0; i < 3; i++) {
      const r = await demander('patins clio 5');
      expect(r.type).toBe('inconnu');
      await memoire.preciser(r.id, 'freins', `p${i}`);
      await memoire.preciser(r.id, 'freins', `q${i}`); // le même clic ne compte qu'une fois
    }
    expect(await demander('patins 208')).toMatchObject({ type: 'reponse', contexte: { slug: 'peugeot-208-2', theme: 'freins' } });
    // Un avis négatif fait douter : on redemande.
    await memoire.noter((await demander('patins 208')).id, false, 'p9');
    expect((await demander('patins 208')).type).toBe('inconnu');
  });
  test('un mot que les gens emploient pour deux sujets reste ambigu', async () => {
    for (const [i, t] of (['freins', 'pneus', 'freins', 'pneus', 'freins'] as const).entries()) await memoire.preciser((await demander('patins clio 5')).id, t, `p${i}`);
    expect((await demander('patins clio 5')).type).toBe('inconnu');
  });
  test('une réponse déjà comprise ne peut pas être détournée', async () => {
    const r = await demander('vidange clio 5');
    await memoire.preciser(r.id, 'pneus', 'p');
    expect(await sql('SELECT * FROM mots_appris')).toEqual([]);
  });
  test('une seule personne ne peut ni apprendre un mot ni cacher une vidéo', async () => {
    for (let i = 0; i < 4; i++) await memoire.preciser((await demander('zorglub clio 5')).id, 'freins', 'seule');
    expect((await demander('zorglub clio 5')).type).toBe('inconnu');
    for (let i = 0; i < 4; i++) await memoire.noter((await demander('vidange clio 5')).id, false, 'seule');
    expect(Math.min(...(await sql<{ note: number }>('SELECT note FROM notes')).map((n) => n.note))).toBe(-1);
  });
  test('les avis classent les vidéos puis écartent les mauvaises', async () => {
    const mauvaise = (await demander('vidange clio 5')).liens[0].url;
    await sql('INSERT INTO notes VALUES ($1, -1)', [mauvaise]);
    expect((await demander('vidange clio 5')).liens[0].url).not.toBe(mauvaise);
    await sql('UPDATE notes SET note = -3');
    expect((await demander('vidange clio 5')).liens.map((l) => l.url)).not.toContain(mauvaise);
  });
  test('suivi, vie privée et ménage', async () => {
    await demander('courroie distribution clio 5, plaque AB-123-CD');
    await demander('courroie distribution clio 5');
    const b = await memoire.bilan();
    expect(b.resume).toMatchObject({ demandes: 2 });
    expect(b.manques).toEqual([{ slug: 'renault-clio-5', theme: 'distribution', fois: expect.any(Number) }]);
    expect(JSON.stringify(await sql('SELECT * FROM demandes'))).not.toMatch(/AB-123-CD/i);
    await sql("UPDATE demandes SET le = now() - interval '91 days'");
    await memoire.menage();
    expect(await sql('SELECT id FROM demandes')).toEqual([]);
  });
  test('recherche sur internet : seules les vidéos du bon sujet sont apprises', async () => {
    const titres = ['Remplacer la courroie de distribution Clio 5', 'Courroie distribution Golf 7', 'Clio 5 : vidange', 'Distribution Clio 4'];
    let appelee = '';
    const appel = (async (u: URL) => { appelee = String(u); return Response.json({ items: titres.map((title, i) => ({ id: { videoId: `video${i}` }, snippet: { title } })) }); }) as unknown as typeof fetch;
    const videos = await chercherVideos(clio, 'distribution', 'cle', appel);
    expect(videos.map((v) => v.titre)).toEqual([titres[0]]);
    expect(appelee).toContain('Renault+Clio+V+Distribution');
    await memoire.apprendreVideos(videos);
    expect(await demander('courroie clio 5')).toMatchObject({ type: 'reponse', liens: [{ titre: titres[0] }, {}] });
    expect([await memoire.peutChercher(clio.slug, 'pneus'), await memoire.peutChercher(clio.slug, 'pneus')]).toEqual([true, false]);
  });
});

test('limite de débit', () => {
  const ok = creerLimite(2, 1000);
  expect([ok('a', 0), ok('a', 1), ok('a', 2), ok('b', 2), ok('a', 1000)]).toEqual([true, true, false, true, true]);
  expect(SAVOIR_VIDE.videos).toEqual([]);
});

describe('catalogue complet', () => {
  const catalogue = readdirSync('src/catalogue').flatMap((f) => {
    const j = JSON.parse(readFileSync(`src/catalogue/${f}`, 'utf8'));
    return j.modeles.map((m: { nom: string; slug: string; debut: number; fin?: number }) => ({ marque: j.marque, nom: m.nom, lien: `/voitures/${m.slug}`, debut: m.debut, fin: m.fin }));
  });
  // Comme sur le site : les voitures avec vidéos sont aussi dans le catalogue.
  catalogue.push(...modeles.map((m) => ({ marque: m.marque, nom: `${m.modele} ${m.generation.split(',')[0]}`, lien: `/modeles/${m.slug}`, debut: m.debut, fin: m.fin })));
  const demander = (question: string) => repondre({ question, contexte: {} }, modeles, SAVOIR_VIDE, catalogue);

  test.each([
    ['vidange Peugeot 308 II', 'Peugeot 308 II'],
    ['plaquettes mégane 3', 'Renault Mégane III'],
    ['vidange golf 6', 'Volkswagen Golf VI'],
    ['vidange clio 4', 'Renault Clio IV'],
    ['bougies peugeot 2008 de 2015', 'Peugeot 2008 I'],
    ['vidange toyota rav4', 'Toyota RAV4'],
    ['courroie espace 4', 'Renault Espace IV'],
    ['pneus 206', 'Peugeot 206'],
    ['ma 207 ne démarre pas', 'Peugeot 207'],
    ['clio 1.5 dci 90 de 2012', 'Renault Clio IV'],
    ['renault clio 2010 freins', 'Renault Clio III'],
    ['Peugeot 208 de 2014 vidange', 'Peugeot 208 I'],
    ['vidange golf plus', 'Volkswagen Golf Plus'],
    ['C3 vidange', 'Citroën C3'],
    ['ds3 batterie', 'Citroën DS3'],
    ['zoe batterie', 'Renault Zoe'],
    ['opel corsa freins', 'Opel Corsa'],
    ['opel corsa d freins', 'Opel Corsa D'],
    ['opel astra 2012 freins', 'Opel Astra J'],
    ['volkswagen passat vidange', 'Volkswagen Passat'],
    ['range rover evoque batterie', 'Land Rover Range Rover Evoque'],
    ['vidange mercedes classe a', 'Mercedes-Benz Classe A'],
    ['vidange bmw serie 3 2008', 'BMW Série 3 (E90)'],
  ])('%s', (question, titre) => {
    const { reponse, inconnus } = demander(question);
    expect(reponse.liens.map((l) => l.titre).some((t) => t.startsWith(titre)), JSON.stringify(reponse)).toBe(true);
    expect(reponse.texte.join(' ')).toContain('pas encore de vidéo');
    expect(inconnus).toEqual([]);
  });

  test('propose les pièces de la tâche, sauf si elle n’existe pas sur cette voiture', () => {
    expect(demander('vidange Peugeot 308 II').reponse.atelier).toEqual({ voiture: 'Peugeot 308 II', tache: 'vidange' });
    expect(demander('changer les freins de ma clio 5').reponse.atelier).toEqual({ voiture: 'Renault Clio V', tache: 'freins' });
    expect(demander('freins tesla model y').reponse.atelier?.tache).toBe('freins');
    expect(demander('vidange tesla model y').reponse.atelier).toBeUndefined();
    expect(demander('taille du coffre clio 5').reponse.atelier).toBeUndefined();
  });

  test('sans modèle, la marque suffit pour donner la liste', () => {
    expect(demander('vidange toyota').reponse.liens).toEqual([{ titre: 'Tous les modèles Toyota', url: '/marques/toyota' }]);
  });

  test('ne prend pas un mot courant, une année ou une puissance pour une voiture', () => {
    for (const q of ['bonjour', 'pression des pneus', 'je cherche un espace de rangement', 'voiture de 2008', 'moteur 110 ch', 'où est le numéro de série de ma mégane', 'premier entretien', 'capteur de recul', 'bruit dans les virages', 'vidange rapide', 'joint de culasse à 200 euros', 'changer les pneus en 205 55 r16', 'ampoule h7'])
      expect(demander(q).reponse.liens.filter((l) => l.url.startsWith('/voitures/')), q).toEqual([]);
  });

  test('une cylindrée n’est pas une génération', () => {
    expect(demander('vidange golf 1.6 tdi 105').reponse.contexte.slug).toBe('volkswagen-golf-8');
    expect(demander('megane 1.5 dci vidange').reponse.type).toBe('choix');
  });
  test('le sujet reste quand la voiture arrive ensuite', () => {
    const { reponse } = repondre({ question: 'mégane 3', contexte: { theme: 'freins' } }, modeles, SAVOIR_VIDE, catalogue);
    expect(reponse).toMatchObject({ type: 'vide', contexte: { theme: 'freins' } });
    expect(reponse.texte.join(' ')).toMatch(/frein.*professionnel/);
  });
  test('les questions déjà comprises gardent la même réponse', () => {
    for (const [q, type] of QUESTIONS) if (type === 'reponse') expect(demander(q).reponse.type, q).toBe('reponse');
  });
});
