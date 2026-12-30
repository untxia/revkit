import { describe, expect, it } from 'vitest';
import { champsManquants, lignesEditeur, nomAffiche, type Editeur } from '../../src/lib/editeur';

// Valeurs d'essai, volontairement fausses.
const societe: Editeur = {
  statut: 'societe', nom: 'Exemple', nomCommercial: '', forme: 'SASU', capital: '1 €', siret: '000', immatriculation: 'RCS Exemple 000',
  adresse: '1 rue Exemple', telephone: '00', directeur: 'Prénom Nom', tva: '',
};
const individuel: Editeur = { ...societe, statut: 'entrepreneur-individuel', nom: 'Prénom Nom', forme: '', capital: '' };
const intitules = (e: Editeur) => lignesEditeur(e).map(([intitule]) => intitule);

describe('éditeur', () => {
  it('signale chaque champ obligatoire vide', () => {
    expect(champsManquants(societe)).toEqual([]);
    expect(champsManquants({ ...societe, siret: ' ', capital: '' })).toEqual(['siret', 'capital']);
    expect(champsManquants({ ...societe, statut: '' })).toEqual(['statut']);
  });
  it('ne demande ni forme ni capital à un entrepreneur individuel, et ajoute « EI »', () => {
    expect(champsManquants(individuel)).toEqual([]);
    expect(nomAffiche(individuel)).toBe('Prénom Nom EI');
    expect(intitules(individuel)).not.toContain('Capital social');
    expect(intitules(societe)).toContain('Capital social');
  });
  it('n’affiche la TVA et le nom commercial que s’ils existent', () => {
    expect(intitules(societe)).not.toContain('TVA intracommunautaire');
    expect(intitules({ ...societe, tva: 'FR00', nomCommercial: 'Marque' })).toEqual(expect.arrayContaining(['TVA intracommunautaire', 'Nom commercial']));
  });
});
