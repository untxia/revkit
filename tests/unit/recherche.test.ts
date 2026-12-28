import { expect, test } from 'vitest';
import { annees, choisir, choixInitial, lienFiche, marques, moteursPour, type Vehicule } from '../../src/lib/recherche';

const v = (slug: string, marque: string, moteurs: Vehicule['moteurs'] = []): Vehicule =>
  ({ slug, marque, modele: slug, generation: 'I', debut: 2019, fin: 2021, moteurs });
const mot = (id: string, debut?: number, fin?: number) => ({ id, nom: id, energie: 'Essence', puissanceCh: 90, debut, fin });
const vs = [v('clio', 'Renault', [mot('ancien', 2019, 2020), mot('recent', 2021, 2021), mot('sans-date')]), v('megane', 'Renault'), v('208', 'Peugeot')];

test('marques uniques et triées', () => expect(marques(vs)).toEqual(['Peugeot', 'Renault']));
test('années de la plus récente à la plus ancienne', () => expect(annees(vs[0])).toEqual([2021, 2020, 2019]));
test('un moteur sans dates reste proposé', () => expect(moteursPour(vs[0], '2021').map((m) => m.id)).toEqual(['recent', 'sans-date']));
const clio = { marque: 'Renault', slug: 'clio', annee: '2020', moteur: 'ancien' };
test('la phrase est complète dès le départ', () =>
  expect(choixInitial(vs)).toEqual({ marque: 'Peugeot', slug: '208', annee: '2021', moteur: '' }));
test('changer de marque ou de modèle repart d’un choix valable', () => {
  expect(choisir(vs, clio, 'marque', 'Peugeot')).toEqual({ marque: 'Peugeot', slug: '208', annee: '2021', moteur: '' });
  expect(choisir(vs, clio, 'slug', 'megane')).toEqual({ marque: 'Renault', slug: 'megane', annee: '2021', moteur: '' });
});
test('changer d’année efface un moteur devenu impossible, garde les autres', () => {
  expect(choisir(vs, clio, 'annee', '2021').moteur).toBe('');
  expect(choisir(vs, clio, 'annee', '2019').moteur).toBe('ancien');
});
test('lien vers la fiche', () => {
  expect(lienFiche(clio)).toBe('/modeles/clio?annee=2020&moteur=ancien');
  expect(lienFiche({ ...clio, moteur: '' })).toBe('/modeles/clio?annee=2020');
});
