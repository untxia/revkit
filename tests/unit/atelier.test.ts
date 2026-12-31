import { describe, expect, test } from 'vitest';
import { TACHES, estElectrique, lireTache, rechercheVideos, tachesPour, vendeurs } from '../../src/lib/atelier';

describe('tâches et pièces', () => {
  test('une électrique n’a pas d’entretien de moteur thermique', () => {
    const ids = tachesPour(true).map((t) => t.id);
    expect(ids).toContain('freins');
    for (const t of ['vidange', 'bougies', 'distribution', 'embrayage', 'filtre-gasoil']) expect(ids).not.toContain(t);
    expect(tachesPour(false).map((t) => t.id)).toContain('vidange');
  });
  test('reconnaît une électrique, même sans moteur renseigné', () => {
    expect(estElectrique('Tesla', 'Model Y', [])).toBe(true);
    expect(estElectrique('Renault', '5 électrique', [])).toBe(true);
    expect(estElectrique('Renault', 'Zoe', ['Électrique'])).toBe(true);
    expect(estElectrique('Peugeot', '208 II', ['Essence', 'Électrique'])).toBe(false);
    expect(estElectrique('Peugeot', '308 II', [])).toBe(false);
    expect(estElectrique('Alpine', 'A290', [])).toBe(true);
    expect(estElectrique('Peugeot', '3008 III', [])).toBe(false);
  });
  test.each([['je voudrais changer les freins', 'freins'], ['faire une vidange', 'vidange'], ['plaquetes', 'freins'], ['acheter une batterie', 'batterie'], ['poser une attache remorque', 'attelage'], ['mon turbo siffle', 'turbo'], ['changer la courroie de distribution', 'distribution'], ['courroie d’accessoires', 'courroie-accessoires'], ['nettoyer la vanne egr', 'injection'], ['changer un cardan', 'cardans'], ['roulement de roue', 'roulement'], ['changer le retroviseur', 'carrosserie'], ['biellette de barre stabilisatrice', 'direction'], ['pot d’échappement percé', 'echappement']])('%s', (q, id) => expect(lireTache(q)).toBe(id));
  test.each(['', 'tarte aux pommes', 'bonjour', 'taille du coffre'])('« %s » n’est pas une tâche', (q) => expect(lireTache(q)).toBeUndefined());
  test('les liens nomment la voiture et la pièce, en https', () => {
    const liens = vendeurs('Citroën C3 & Co', 'Plaquettes de frein');
    expect(liens).toHaveLength(3);
    for (const l of liens) {
      expect(l.url).toMatch(/^https:\/\//);
      expect([...new URL(l.url).searchParams.values()]).toContain('Plaquettes de frein Citroën C3 & Co');
    }
    expect(new URL(rechercheVideos('Tesla Model Y', 'freins')).searchParams.get('search_query')).toBe('Tesla Model Y tuto changer les freins');
    for (const t of Object.values(TACHES)) expect(t.pieces.length).toBeGreaterThan(0);
  });
});
