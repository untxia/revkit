import { describe, expect, test } from 'vitest';
import { TACHES, tachesPour } from '../../src/lib/atelier';
import donnees from '../../src/caracteristiques.json';
import { autonomie } from '../../src/lib/autonomie';
import { avecUnite, caracteristiques, consoPlein, enKm, enLitres, kmParPlein, lireConso, lirePneu, metres, plage } from '../../src/lib/caracteristiques';
import { COFFRES, coffreCourt } from '../../src/lib/coffres';
import { ESSAIS } from '../../src/lib/essais';
import { PIECES_DETACHEES, photoPiece } from '../../src/lib/pieces';
import { RELEVES } from '../../src/lib/releves';
import { teinteDominante } from '../../src/lib/teinte';
import { tutosPour } from '../../src/lib/tutos';
import { VITRINE } from '../../src/lib/vitrine';

describe('fiche détaillée', () => {
  test('chaque tâche a des vidéos valides', () => {
    for (const t of tachesPour(false)) {
      const l = tutosPour('Peugeot 308 II', t.id);
      expect(l.length, t.id).toBeGreaterThan(0);
      for (const v of l) expect(v.youtube).toMatch(/^[\w-]{11}$/);
    }
  });
  test('chaque pièce a ses types, et chaque photo son auteur et sa licence', () => {
    for (const nom of Object.values(TACHES).flatMap((t) => t.pieces)) {
      expect(PIECES_DETACHEES[nom]?.types.length, nom).toBeGreaterThan(1);
      const p = photoPiece(nom);
      if (p) for (const x of [p.auteur, p.licence, p.page]) expect(x, nom).toBeTruthy();
      // Seule adresse d’images autorisée par la protection du site (CSP).
      if (p) expect(p.src).toMatch(/^https:\/\/upload\.wikimedia\.org\//);
    }
  });
  test('toutes les tailles de pneus sont lisibles, les relevés ont une source', () => {
    for (const [slug, r] of Object.entries(RELEVES)) {
      expect(r.sources.length, slug).toBeGreaterThan(0);
      for (const p of r.pneus) expect(() => lirePneu(p.taille), `${slug} ${p.taille}`).not.toThrow();
    }
  });
  test('mise en forme des valeurs', () => {
    const net = (s: string) => s.replace(/\s/g, ' ');
    expect(metres([4053, 4053])).toBe('4,05 m');
    expect(metres([4253, 4585])).toBe('4,25 à 4,59 m');
    expect(net(plage([1220, 1495], 'kg'))).toBe('1 220 à 1 495 kg');
    expect(avecUnite('(WLTP) 525 à 622', 'km')).toBe('(WLTP) 525 à 622 km');
    expect(avecUnite('Berline : 420 L', 'L')).toBe('Berline : 420 L');
    expect(caracteristiques('inconnue')).toEqual({});
  });
  const net = (s: string) => s.replace(/\s/g, ' ');
  test.each([
    ['185 à 610 dm (berline) ; 185 à 550 (cabriolet)', '185 à 610 L (berline) ; 185 à 550 L (cabriolet)'],
    ['355 (1250)', '355 L, 1 250 L sièges rabattus'], ['1 600', '1 600 L'], ['655 + 37 (1915)', '655 + 37 L, 1 915 L sièges rabattus'],
    ['5 portes : 408 dm ; 4 portes : 440', '5 portes : 408 L ; 4 portes : 440 L'], ['(4x4) 376 ; (4x2) 445', '(4x4) 376 L ; (4x2) 445 L'],
    ['C4 : 380 (1250) dm ; C4 X : 510 (1360)', 'C4 : 380 L (1 250 L) ; C4 X : 510 L (1 360 L)'], ['Frunk : 64 dm³ ; Arrière : 526', 'Coffre avant : 64 L ; Arrière : 526 L'],
  ])('coffre en litres : %s', (brut, propre) => expect(net(enLitres(brut))).toBe(propre));
  test('aucun coffre du catalogue ne reste sans litres', () => {
    for (const [s, c] of Object.entries(donnees as Record<string, { coffre?: string }>)) if (c.coffre) {
      expect(enLitres(c.coffre), s).toMatch(/\d L/);
      expect(enLitres(c.coffre), s).not.toMatch(/\ddm|\bdm/);
    }
  });
  test('coffres 7 places : une source, et plus de place à 5 qu’à 7', () => {
    for (const [s, r] of Object.entries(COFFRES)) {
      expect(r.sources.length, s).toBeGreaterThan(0);
      for (const x of r.configs) expect(x.litres, s).toMatch(/ L$/);
      const n = (p: string) => Number(r.configs.find((x) => x.places.startsWith(p))!.litres.match(/\d+/)![0]);
      expect(n('7 places'), s).toBeLessThan(n('5 places'));
      expect(coffreCourt(s)).toContain('7 pl.');
    }
  });
  test('autonomie : plein ÷ consommation, jamais pour une électrique ou une rechargeable', () => {
    expect(kmParPlein([5, 6.25], 50)).toEqual([800, 1000]);
    expect(consoPlein('Essence', [5, 6])).toEqual([5, 6]);
    expect(consoPlein('GPL', [6.4, 8.3])).toEqual([8.3, 8.3]);
    for (const e of ['Électrique', 'Hybride rechargeable']) expect(consoPlein(e, [5, 6])).toBeUndefined();
    expect(consoPlein('Hybride', [1.2, 1.5])).toBeUndefined();
    expect(lireConso('5,4 - 6,5')).toEqual([5.4, 6.5]);
    for (const x of ['0,0', '1,9 à 2,1', '9,2 - 5,9 - 7,2', undefined]) expect(lireConso(x)).toBeUndefined();
    expect(net(enKm("Jusqu'à 1000"))).toBe("Jusqu'à 1 000 km");
    expect(net(enKm('(WLTP) 525 à 622'))).toBe('(WLTP) 525 à 622 km');
    const a = autonomie('x', { details: { m: { norme: 'WLTP', consoL: [5, 5] } } }, [{ id: 'm', nom: 'M', energie: 'Essence' }], false);
    expect(net(a.court!)).toBe('≈ 1 000 km');
  });
  test('chaque voiture de l’accueil a des essais', () => {
    for (const v of VITRINE) expect(ESSAIS[v.voiture]?.length, v.voiture).toBeGreaterThan(0);
    for (const v of Object.values(ESSAIS).flat()) expect(v.youtube).toMatch(/^[\w-]{11}$/);
  });
  test('teinte de la photo : bleue pour du bleu, aucune pour du gris', () => {
    const image = (...p: number[]) => Array.from({ length: 100 }, () => p).flat();
    expect(teinteDominante(image(20, 60, 200, 255))).toBeGreaterThan(240);
    expect(teinteDominante(image(20, 60, 200, 255))).toBeLessThan(280);
    expect(teinteDominante(image(120, 122, 125, 255))).toBeUndefined();
  });
});
