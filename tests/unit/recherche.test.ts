import { expect, test } from 'vitest';
import { CHOIX_VIDE, annees, choisir, lienFiche, marques, moteursPour, type Vehicule } from '../../src/lib/recherche';

const v = (slug: string, marque: string, moteurs: Vehicule['moteurs'] = []): Vehicule =>
  ({ slug, marque, modele: slug, generation: 'I', debut: 2019, fin: 2021, moteurs });
const mot = (id: string, debut?: number, fin?: number) => ({ id, nom: id, energie: 'Essence', puissanceCh: 90, debut, fin });
const vs = [v('clio', 'Renault', [mot('ancien', 2019, 2020), mot('recent', 2021, 2021), mot('sans-date')]), v('megane', 'Renault'), v('208', 'Peugeot')];

test('marques uniques et triées', () => expect(marques(vs)).toEqual(['Peugeot', 'Renault']));
test('années de la plus récente à la plus ancienne', () => expect(annees(vs[0])).toEqual([2021, 2020, 2019]));
test('un moteur sans dates reste proposé', () => expect(moteursPour(vs[0], '2021').map((m) => m.id)).toEqual(['recent', 'sans-date']));
test('marque à modèle unique : modèle choisi d’office', () => {
  expect(choisir(vs, CHOIX_VIDE, 'marque', 'Peugeot').slug).toBe('208');
  expect(choisir(vs, CHOIX_VIDE, 'marque', 'Renault').slug).toBe('');
});
test('changer d’année efface un moteur devenu impossible, garde les autres', () => {
  const c = { marque: 'Renault', slug: 'clio', annee: '2020', moteur: 'ancien' };
  expect(choisir(vs, c, 'annee', '2021').moteur).toBe('');
  expect(choisir(vs, c, 'annee', '2019').moteur).toBe('ancien');
});
test('changer de marque efface tout le reste', () =>
  expect(choisir(vs, { marque: 'Peugeot', slug: '208', annee: '2020', moteur: 'x' }, 'marque', 'Renault')).toEqual({ ...CHOIX_VIDE, marque: 'Renault' }));
test('lien vers la fiche', () => {
  expect(lienFiche(CHOIX_VIDE)).toBeNull();
  expect(lienFiche({ ...CHOIX_VIDE, slug: 'clio' })).toBe('/modeles/clio');
  expect(lienFiche({ marque: 'Renault', slug: 'clio', annee: '2020', moteur: 'ancien' })).toBe('/modeles/clio?annee=2020&moteur=ancien');
});
