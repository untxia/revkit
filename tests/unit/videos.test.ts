import { describe, expect, test } from 'vitest';
import { enFrancais, genre, relieur, type Voiture } from '../../src/lib/videos';
import { videosDe } from '../../src/lib/videosFiche';

const v = (slug: string, marque: string, nom: string, debut: number, fin?: number, version?: boolean): Voiture => ({ slug, marque, nom, debut, fin, version });
const voitures = [
  v('clio-2', 'Renault', 'Clio II', 1998, 2012), v('clio-4', 'Renault', 'Clio IV', 2012, 2019), v('clio-5', 'Renault', 'Clio V', 2019, 2026), v('clio-4-rs', 'Renault', 'Clio IV RS', 2013, 2019, true),
  v('205', 'Peugeot', '205', 1983, 1998), v('205-gti', 'Peugeot', '205 GTI', 1984, 1994, true), v('206', 'Peugeot', '206', 1998, 2012), v('206-plus', 'Peugeot', '206+', 2009, 2012), v('2008-1', 'Peugeot', '2008 I', 2013, 2019), v('2008-2', 'Peugeot', '2008 II', 2019),
  v('c3-3', 'Citroën', 'C3 III', 2016, 2024), v('c3-aircross', 'Citroën', 'C3 Aircross (2017)', 2017, 2024),
  v('ix', 'BMW', 'iX', 2021), v('m5-e60', 'BMW', 'M5 (E60/E61)', 2005, 2010), v('s5-e60', 'BMW', 'Série 5 (E60)', 2003, 2010), v('911-930', 'Porsche', '911 Turbo (930)', 1975, 1989, true),
  v('a4-b6', 'Audi', 'A4 II', 2000, 2005), v('a4-b7', 'Audi', 'A4 III', 2004, 2008), v('a4-b8', 'Audi', 'A4 IV', 2007, 2015), v('mondeo-2', 'Ford', 'Mondeo II', 2000, 2007), v('mondeo-3', 'Ford', 'Mondeo III', 2007, 2014), v('t5', 'Volkswagen', 'Transporter T5', 2003, 2015), v('mb-220', 'Mercedes-Benz', 'Type 220', 1951, 1955), v('a-169', 'Mercedes-Benz', 'Classe A (Type 169)', 2004, 2012), v('a-45', 'Mercedes-Benz', 'A 45 AMG (W176)', 2013, 2018, true),
  v('tucson', 'Hyundai', 'Tucson', 2004, 2009), v('prius', 'Toyota', 'Prius', 2001, 2015), v('capri', 'Ford', 'Capri', 1968, 1986), v('quattro', 'Audi', 'Quattro', 1980, 1991), v('a3-3', 'Audi', 'A3 III', 2012, 2020), v('c3-1', 'Citroën', 'C3 I', 2002, 2012), v('c4', 'Citroën', 'C4 I', 2004, 2010), v('golf-1', 'Volkswagen', 'Golf I', 1974, 1983), v('golf-4', 'Volkswagen', 'Golf IV', 1997, 2004), v('639', 'Mercedes-Benz', 'Classe V (Type 639)', 2003, 2014), v('308-1', 'Peugeot', '308 I', 2007, 2013), v('308-3', 'Peugeot', '308 III', 2021),
  v('classe-v', 'Mercedes-Benz', 'Classe V (Type 447)', 2014), v('classe-c-204', 'Mercedes-Benz', 'Classe C (Type 204)', 2007, 2014), v('classe-c-205', 'Mercedes-Benz', 'Classe C (Type 205)', 2014, 2021),
];
const marques = ['Toyota', 'Renault', 'Peugeot', 'Citroën', 'BMW', 'Porsche', 'Mercedes-Benz', 'Audi', 'Ford', 'Volkswagen'];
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
    ['Comment remplacer des disques de frein sur AUDI A4 (B7) Berline', 2020, ['a4-b7']],
    ['Changer les plaquettes Audi A4 B9', 2020, []],
    ['Changer les plaquettes FORD MONDEO MK3', 2020, ['mondeo-2']],
    ['Comment remplacer des plaquettes de frein sur VW T5 TRANSPORTER Van', 2020, ['t5']],
    ['Changer les freins MERCEDES-BENZ A W169', 2017, ['a-169']],
    ['Changer les freins Mercedes C 220 CDI', 2017, []],
    ['Vidange Toyota Prius 2', 2020, ['prius']], ['Vidange Toyota Prius', 2020, []], ['Vidange Toyota Prius 4', 2020, []], ['Changer les freins Citroën C3 3ème gen', 2020, ['c3-3']], ['Changer les freins Audi A3 2L TDI', 2016, ['a3-3']], ['Vidange Hyundai Tucson', 2009, ['tucson']], ['Vidange Hyundai Tucson', 2021, []], ['Vidange Hyundai Tucson 3', 2009, []], ['Changer les freins Audi A4 4F', 2015, []], ['Changer les freins VW Golf 1K', 2015, []], ['Changer les freins VW Golf 4Motion', 2015, []], ['Changer les freins VW Golf 4', 2015, ['golf-4']], ['Changer les freins Clio 4RS', 2018, ['clio-4-rs']],
  ])('tuto : %s', (titre, annee, slugs) => expect(relier(titre, annee, 'freins')).toEqual(slugs));
  test.each<[string, number, string[]]>([
    ['Essai Peugeot 205 GTI 1.9', 2021, ['205-gti']], ['Essai Peugeot 2008 (2020)', 2020, ['2008-2']], ['Essai Citroën C3 Aircross', 2018, ['c3-aircross']], ['Essai Citroën C3 PureTech', 2017, ['c3-3']],
    ['Essai Citroen C3 1.2i Puretech', 2019, ['c3-3']], ['Essai Citroën C3 : 1er contact', 2017, ['c3-3']], ['Essai Ford Capri électrique', 2024, []], ['Essai Audi A3 2.0L quattro', 2014, ['a3-3']], ['Essai Audi Quattro 1985', 2020, ['quattro']], ['Essai Renault Clio RS Line', 2019, ['clio-5']], ['Essai Mercedes AMG GT63S - 639 chevaux', 2019, []], ['Essai Citroën C4 Grand Picasso', 2008, []],
    ['ESSAI BMW iX3 2026', 2026, []], ['Essai Porsche 911 Turbo S', 2021, []], ['Essai Mercedes Classe T (2022)', 2022, []], ['Essai Renault Clio ou Peugeot 208', 2020, []], ['Essai Nouvelle Renault Clio RS', 2013, ['clio-4-rs']],
  ])('essai : %s', (titre, annee, slugs) => expect(relier(titre, annee, 'essai')).toEqual(slugs));
  test('crash-test : la génération sortie cette année-là', () => {
    expect(relier(enFrancais('Euro NCAP | Mercedes-Benz C-Class | 2014 | Crash test'), 2014, 'crash')).toEqual(['classe-c-205']);
    expect(relier('Euro NCAP | Peugeot 2008 | 2013 | Crash test', 2013, 'crash')).toEqual(['2008-1']);
    expect(relier('Euro NCAP | Peugeot 206 | 2004 | Crash test', 2004, 'crash')).toEqual([]);
  });
  test('photo : le nombre de portes n’est pas une génération', () => expect(relier(enFrancais('Peugeot 308 3-Türer rear'), 2100, 'freins')).toEqual([]));
  test('genre', () => {
    expect(genre('Changer les Plaquettes de Frein avant Clio 2')).toBe('freins');
    expect(genre('Essai Renault Clio 5')).toBe('essai');
    expect(genre('Euro NCAP Crash Test of Renault Clio')).toBe('crash');
    expect(genre('Comment remplacer une jambe de force avant sur VW GOLF 7')).toBe('suspension');
    expect(genre('Renault Trafic 2 test à la valise')).toBeUndefined();
    expect(genre('Audi Q8 e-tron : il change de nom et ses batteries')).toBeUndefined();
  });
  test('titres nettoyés sur les fiches', () => {
    const c = videosDe('renault-clio-ii');
    expect(c.tutos.length).toBeGreaterThan(5);
    for (const t of c.tutos) expect(t.titre).not.toMatch(/AUTODOC|🚗/);
    expect(videosDe('inconnue')).toEqual({ essais: [], crash: [], tutos: [] });
  });
});
