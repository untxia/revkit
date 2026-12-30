import { describe, expect, test } from 'vitest';
import { genre, relieur, type Voiture } from '../../src/lib/videos';
import { videosDe } from '../../src/lib/videosFiche';

const v = (slug: string, marque: string, nom: string, debut: number, fin?: number, version?: boolean): Voiture => ({ slug, marque, nom, debut, fin, version });
const voitures = [
  v('clio-2', 'Renault', 'Clio II', 1998, 2012), v('clio-4', 'Renault', 'Clio IV', 2012, 2019), v('clio-5', 'Renault', 'Clio V', 2019, 2026), v('clio-4-rs', 'Renault', 'Clio IV RS', 2013, 2019, true),
  v('205', 'Peugeot', '205', 1983, 1998), v('205-gti', 'Peugeot', '205 GTI', 1984, 1994, true), v('206', 'Peugeot', '206', 1998, 2012), v('206-plus', 'Peugeot', '206+', 2009, 2012), v('2008-1', 'Peugeot', '2008 I', 2013, 2019), v('2008-2', 'Peugeot', '2008 II', 2019),
  v('c3-3', 'Citroën', 'C3 III', 2016, 2024), v('c3-aircross', 'Citroën', 'C3 Aircross (2017)', 2017, 2024),
  v('ix', 'BMW', 'iX', 2021), v('m5-e60', 'BMW', 'M5 (E60/E61)', 2005, 2010), v('s5-e60', 'BMW', 'Série 5 (E60)', 2003, 2010), v('911-930', 'Porsche', '911 Turbo (930)', 1975, 1989, true),
  v('classe-v', 'Mercedes-Benz', 'Classe V (Type 447)', 2014), v('classe-c-204', 'Mercedes-Benz', 'Classe C (Type 204)', 2007, 2014), v('classe-c-205', 'Mercedes-Benz', 'Classe C (Type 205)', 2014, 2021),
];
const marques = ['Renault', 'Peugeot', 'Citroën', 'BMW', 'Porsche', 'Mercedes-Benz'];
// Huit voitures au moins : la marque compte comme une grande marque.
const relier = relieur([...voitures, ...marques.flatMap((m) => Array.from({ length: 8 }, (_, i) => v(`x-${m}-${i}`, m, `Zzz${'abcdefgh'[i]}`, 2000)))]);

describe('vidéos reliées par leur titre', () => {
  test.each<[string, number, string[]]>([
    ['Changer les Plaquettes de Frein avant Clio 2', 2020, ['clio-2']],
    ['Comment remplacer un filtre à air sur RENAULT CLIO 4 (BH_)', 2020, ['clio-4']],
    ['Changer le filtre à air Renault Clio', 2020, []],
    ['Remplacer les freins Peugeot 206 1.4 HDi', 2015, ['206']],
    ['Changer les freins BMW 530d E60', 2016, ['s5-e60']],
    ['Mercedes Classe C W204 : changer les plaquettes', 2016, ['classe-c-204']],
  ])('tuto : %s', (titre, annee, slugs) => expect(relier(titre, annee, 'freins')).toEqual(slugs));
  test.each<[string, number, string[]]>([
    ['Essai Peugeot 205 GTI 1.9', 2021, ['205-gti']], ['Essai Peugeot 2008 (2020)', 2020, ['2008-2']], ['Essai Citroën C3 Aircross', 2018, ['c3-aircross']], ['Essai Citroën C3 PureTech', 2017, ['c3-3']],
    ['ESSAI BMW iX3 2026', 2026, []], ['Essai Porsche 911 Turbo S', 2021, []], ['Essai Mercedes Classe T (2022)', 2022, []], ['Essai Renault Clio ou Peugeot 208', 2020, []], ['Essai Nouvelle Renault Clio RS', 2013, ['clio-4-rs']],
  ])('essai : %s', (titre, annee, slugs) => expect(relier(titre, annee, 'essai')).toEqual(slugs));
  test('genre', () => {
    expect(genre('Changer les Plaquettes de Frein avant Clio 2')).toBe('freins');
    expect(genre('Essai Renault Clio 5')).toBe('essai');
    expect(genre('Euro NCAP Crash Test of Renault Clio')).toBe('crash');
    expect(genre('Audi Q8 e-tron : il change de nom et ses batteries')).toBeUndefined();
  });
  test('titres nettoyés sur les fiches', () => {
    const c = videosDe('renault-clio-ii');
    expect(c.tutos.length).toBeGreaterThan(5);
    for (const t of c.tutos) expect(t.titre).not.toMatch(/AUTODOC|🚗/);
    expect(videosDe('inconnue')).toEqual({ essais: [], crash: [], tutos: [] });
  });
});
