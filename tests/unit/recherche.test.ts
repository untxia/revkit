import { expect, test } from 'vitest';
import { annees, changerAnnee, choixPour, lienFiche, moteursPour, periode, slug, trier, type Vehicule } from '../../src/lib/recherche';

const mot = (id: string, debut?: number, fin?: number) => ({ id, nom: id, energie: 'Essence', puissanceCh: 90, debut, fin });
const clio: Vehicule = {
  marque: 'Renault', nom: 'Clio V', lien: '/modeles/clio', debut: 2019, fin: 2021,
  moteurs: [mot('ancien', 2019, 2020), mot('recent', 2021, 2021), mot('sans-date')],
};
const choix = { lien: '/modeles/clio', annee: '2020', moteur: 'ancien' };

test('années de la plus récente à la plus ancienne', () => expect(annees(clio)).toEqual([2021, 2020, 2019]));
test('une voiture encore produite va jusqu’à cette année', () => {
  expect(annees({ debut: 2024 }, 2026)).toEqual([2026, 2025, 2024]);
  expect(annees({ debut: 2027 }, 2026)).toEqual([2027]);
});
test('un moteur sans dates reste proposé', () => expect(moteursPour(clio, '2021').map((m) => m.id)).toEqual(['recent', 'sans-date']));
test('le choix de départ est complet', () => expect(choixPour(clio)).toEqual({ lien: '/modeles/clio', annee: '2021', moteur: '' }));
test('changer d’année efface un moteur devenu impossible, garde les autres', () => {
  expect(changerAnnee(clio, choix, '2021')).toEqual({ ...choix, annee: '2021', moteur: '' });
  expect(changerAnnee(clio, choix, '2019').moteur).toBe('ancien');
});
test('lien vers la fiche', () => {
  expect(lienFiche(choix)).toBe('/modeles/clio?annee=2020&moteur=ancien');
  expect(lienFiche({ ...choix, moteur: '' })).toBe('/modeles/clio?annee=2020');
  expect(lienFiche({ ...choix, moteur: '', tache: 'freins' })).toBe('/modeles/clio?annee=2020&tache=freins');
});
test('période, adresse et ordre des modèles', () => {
  expect([periode({ debut: 2012, fin: 2021 }), periode({ debut: 2024 }), periode({ debut: 2003, fin: 2003 })]).toEqual(['2012 à 2021', 'depuis 2024', '2003']);
  expect([slug('Škoda'), slug('Lynk & Co'), slug('Citroën')]).toEqual(['skoda', 'lynk-co', 'citroen']);
  expect(trier([{ nom: '1007' }, { nom: '208 II' }, { nom: '106' }]).map((x) => x.nom)).toEqual(['106', '208 II', '1007']);
});
