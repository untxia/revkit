import { describe, expect, test } from 'vitest';
import { acheter } from '../../src/lib/achat';
import { chercherAVenir, lireFlux, lireFuture } from '../../src/lib/avenir';
import { chercher, type Entree } from '../../src/lib/chercher';
import { relier } from '../../src/lib/crashtests';

describe('barre de recherche', () => {
  const liste: Entree[] = [
    ['Peugeot 208 II', '/208', ''], ['Peugeot 2008 II', '/2008', ''], ['Peugeot 205', '/205', ''], ['Peugeot 205 GTI', '/205gti', ''], ['Volkswagen Golf VIII', '/golf8', ''], ['Volkswagen Golf VII', '/golf7', ''],
    ['Renault 5 Turbo 2', '/r5t2', ''], ['Renault Supercinq GT Turbo', '/r5gt', '', '5 GT Turbo Super 5'], ['Audi R8 I', '/r8', ''], ['Renault Clio V', '/clio5', ''], ['Citroën C3 IV', '/c3', ''],
  ];
  const premier = (q: string) => chercher(q, liste)[0]?.[1];
  test('nom collé à son chiffre', () => { for (const q of ['rav4', 'rav 4', 'toyota rav4']) expect(chercher(q, [['Toyota RAV4', '/rav4', '1994']])).toHaveLength(1); });
  test.each([['205', '/205'], ['gti 205', '/205gti'], ['205gti', '/205gti'], ['208', '/208'], ['golf 8', '/golf8'], ['vw golf 7', '/golf7'], ['r5 turbo 2', '/r5t2'], ['Renault 5 GT Turbo', '/r5gt'], ['R8', '/r8'], ['clio5', '/clio5'], ['citroen c3', '/c3']])('%s', (q, lien) => expect(premier(q)).toBe(lien));
  test('rien pour une question vide ou inconnue', () => {
    for (const q of ['', '  ', '???', 'zzz']) expect(chercher(q, liste)).toEqual([]);
  });
});

test('crash-tests : la génération testée, jamais celle qui finit', () => {
  const v = (nom: string, debut: number, fin?: number) => ({ marque: 'Dacia', nom, lien: nom, debut, fin });
  const t = (annee: number, modele = 'duster') => ({ page: `p${annee}`, marque: 'dacia', modele, annee, youtube: 'abcdefghijk' });
  expect([...relier([v('Duster I', 2010, 2018), v('Duster II', 2018, 2024)], [t(2017)]).keys()]).toEqual(['Duster II']);
  expect(relier([v('Duster I', 2010, 2018)], [t(2017)]).size).toBe(0);
  expect(relier([v('Duster II', 2018)], [t(2021), t(2018)]).get('Duster II')?.annee).toBe(2018);
});

test('acheter : site officiel seulement si la voiture est encore vendue, Spoticar seulement si elle est récente', () => {
  const born = acheter({ marque: 'Cupra', nom: 'Born', debut: 2021 }, 2026);
  expect(born.neuve[0].url).toBe('https://www.cupra.com/fr-fr/');
  expect(born.occasion[0].url).toBe('https://www.spoticar.fr/voitures-occasion/cupra/born');
  const gti = acheter({ marque: 'Peugeot', nom: '205 GTI', debut: 1984, fin: 1998 }, 2026);
  expect(gti.neuve).toEqual([]);
  expect(gti.occasion.map((x) => x.nom)).toEqual(['Leboncoin', 'Le Parking']);
  expect(acheter({ marque: 'Peugeot', nom: '208 II (depuis 2023)', debut: 2023 }, 2026).occasion[0].url).toMatch(/peugeot\/208$/);
});

describe('futures sorties', () => {
  const article = (titre: string, lien = 'https://exemple.fr/a') => `<item><title><![CDATA[${titre}]]></title><link>${lien}</link><pubDate>Tue, 29 Dec 2026 11:00:18 +0000</pubDate></item>`;
  test('garde les annonces de nouvelles voitures', () => {
    const x = lireFlux([article('La nouvelle Toyota Corolla a fuité'), article('Nouvelle taxe sur les voitures Renault'), article('Contrôle technique en 2027'), article('Future Peugeot 208', 'javascript:alert(1)')].join(''), 'Test');
    expect(x.map((a) => a.titre)).toEqual(['La nouvelle Toyota Corolla a fuité']);
  });
  test('année prévue, et plus rien quand la voiture est sortie', () => {
    expect(lireFuture('Citroën 2CV (2028)', '| production = 2028 (to commence)\n', 2026)).toMatchObject({ nom: 'Citroën 2CV', annee: 2028 });
    expect(lireFuture('Rivian R3', '| production = TBA\n', 2026)).not.toHaveProperty('annee');
    expect(lireFuture('Audi Q9', '| production = 2026–present\n', 2026)).toBeUndefined();
  });
  test('la presse en panne n’empêche pas la liste ; Wikipédia en panne est une erreur', async () => {
    const page = { query: { pages: [{ title: 'Ineos Fusilier', revisions: [{ slots: { main: { content: '| production = TBA' } } }] }] } };
    const appel = (wiki: number) => (async (u: string) => (String(u).includes('wikipedia') ? Response.json(page, { status: wiki }) : new Response('', { status: 500 }))) as unknown as typeof fetch;
    expect(await chercherAVenir(appel(200))).toMatchObject({ voitures: [{ nom: 'Ineos Fusilier' }], annonces: [] });
    await expect(chercherAVenir(appel(500))).rejects.toThrow();
  });
});

test('crash-tests : une voiture chinoise vendue sous un autre nom en Europe', () => {
  const v = (marque: string, nom: string, debut: number) => ({ marque, nom, lien: `${marque} ${nom}`, debut });
  const t = (marque: string, modele: string) => ({ page: 'p', marque, modele, annee: 2025, youtube: 'abcdefghijk' });
  const liens = relier([v('BYD', 'Seagull', 2023), v('BYD', 'Dolphin', 2021), v('Omoda', '5', 2022), v('MG', '4', 2022)], [t('byd', 'dolphin surf'), t('chery', 'omoda5'), t('mg', 'mg4 ev urban')]);
  expect([...liens.keys()].sort()).toEqual(['BYD Seagull', 'Omoda 5']);
});
