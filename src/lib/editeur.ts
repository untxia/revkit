/**
 * Société ou entrepreneur individuel qui publie RevKit. Ces informations sont affichées sur le site.
 * À recopier depuis l'avis de situation Sirene ou l'extrait Kbis, sans rien deviner : un champ inconnu reste vide.
 * L'adresse courriel de contact reste dans la variable EDITEUR_CONTACT.
 * Mentions demandées : https://entreprendre.service-public.gouv.fr/vosdroits/F37351
 */
export interface Editeur {
  statut: '' | 'societe' | 'entrepreneur-individuel';
  /** Société : dénomination sociale. Entrepreneur individuel : prénom et nom, sans « EI », ajouté par la page. */
  nom: string;
  /** Facultatif : nom commercial, s'il diffère du nom. */
  nomCommercial: string;
  /** Société seulement : « SASU », « SARL »… */
  forme: string;
  /** Société seulement : « 1 000 € ». */
  capital: string;
  siret: string;
  /** « RCS Pau 123 456 789 » ou « RNE 123 456 789 ». */
  immatriculation: string;
  /** Siège social, ou adresse de domiciliation. */
  adresse: string;
  telephone: string;
  /** Prénom et nom du responsable de la publication. */
  directeur: string;
  /** Facultatif : numéro de TVA intracommunautaire, s'il existe. */
  tva: string;
}

export const editeur: Editeur = {
  statut: '',
  nom: '',
  nomCommercial: '',
  forme: '',
  capital: '',
  siret: '',
  immatriculation: '',
  adresse: '',
  telephone: '',
  directeur: '',
  tva: '',
};

/** Champs obligatoires encore vides. Tant qu'il en reste, la construction du site public s'arrête (astro.config.ts). */
export function champsManquants(e: Editeur): (keyof Editeur)[] {
  const obligatoires: (keyof Editeur)[] = ['statut', 'nom', 'siret', 'immatriculation', 'adresse', 'telephone', 'directeur'];
  if (e.statut === 'societe') obligatoires.push('forme', 'capital');
  return obligatoires.filter((champ) => !e[champ].trim());
}

/** Nom à afficher. La mention « EI » est obligatoire pour un entrepreneur individuel. */
export const nomAffiche = (e: Editeur) => (e.nom && e.statut === 'entrepreneur-individuel' ? `${e.nom} EI` : e.nom);

/** Lignes des mentions légales : [intitulé, valeur]. Une valeur vide est encore à compléter. */
export function lignesEditeur(e: Editeur): [string, string][] {
  const societe = e.statut === 'societe';
  return [
    ['Nom', nomAffiche(e)],
    ...(e.nomCommercial ? [['Nom commercial', e.nomCommercial] as [string, string]] : []),
    ...(societe ? [['Forme juridique', e.forme], ['Capital social', e.capital]] as [string, string][] : []),
    [societe ? 'Siège social' : 'Adresse', e.adresse],
    ['SIRET', e.siret],
    ['Immatriculation', e.immatriculation],
    ...(e.tva ? [['TVA intracommunautaire', e.tva] as [string, string]] : []),
    ['Téléphone', e.telephone],
    ['Directeur de la publication', e.directeur],
  ];
}
