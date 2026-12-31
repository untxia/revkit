import { estElectrique, estTache, tache, type IdTache } from '../atelier';
import { nomModele } from '../recherche';
import { chercherCatalogue, generationAVerifier, lienMarque, lienVoiture, slugVoiture, type Voiture } from './catalogue';
import { comprendre, type Appris, type Modele } from './comprendre';
import { estPhrase, lireIdentifiant } from './identifiants';
import { mots, proche } from './texte';
import { IDS_THEMES, theme, type IdTheme } from './themes';

export type Contexte = { slug?: string; moteurs?: string[]; theme?: IdTheme };
export type Lien = { titre: string; url: string; note?: string };
export type Bouton = { texte: string; slug?: string; theme?: IdTheme };
export type Reponse = {
  /** `choix` : il manque une précision. `vide` : sujet compris, rien en base. `inconnu` : question non comprise. */
  type: 'reponse' | 'choix' | 'vide' | 'inconnu';
  texte: string[];
  liens: Lien[];
  boutons: Bouton[];
  contexte: Contexte;
  /** Tâche reconnue sur une voiture précise : affiche où trouver des vidéos et acheter les pièces. */
  atelier?: { voiture: string; tache: IdTache };
};
/** Vidéo trouvée hors du catalogue, quand la recherche sur internet est permise. */
export type VideoApprise = { slug: string; theme: IdTheme; titre: string; chaine: string; url: string };
export type Savoir = { appris: Appris; notes: ReadonlyMap<string, number>; videos: VideoApprise[] };
export const SAVOIR_VIDE: Savoir = { appris: new Map(), notes: new Map(), videos: [] };

export type Demande = { question: string; slug?: string; theme?: IdTheme; contexte: Contexte };
export type Resultat = {
  reponse: Reponse; inconnus: string[]; viaAppris: string[];
  /** Voiture du catalogue complet et sujet pour lesquels chercher des vidéos. */
  cherche?: { voiture: Voiture; theme: IdTheme };
};

const complet = (m: Modele) => `${m.marque} ${nomModele(m)}`;
const metres = (mm: number) => `${(mm / 1000).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} m`;

/** Thèmes d'une vidéo du catalogue, lus dans son titre. */
const lus = new Map<string, IdTheme[]>();
export function themesVideo(v: Modele['videos'][number]): IdTheme[] {
  // Relire tous les titres à chaque question bloquait le serveur près d'une seconde.
  const cle = `${v.type}|${v.zone ?? ''}|${v.titre}`;
  if (!lus.has(cle)) lus.set(cle, lireThemes(v));
  return lus.get(cle)!;
}
function lireThemes(v: Modele['videos'][number]): IdTheme[] {
  if (v.type === 'essai') return ['essai'];
  // Un titre comme « Réinitialiser la pression » ne parle pas du voyant d'entretien : la zone tranche.
  if (v.zone === 'pneus' || v.zone === 'batterie') return [v.zone];
  return comprendre(v.titre, []).themes.filter((t) => theme(t).genre === 'video' && t !== 'essai');
}

const NON_VERIFIEE = 'trouvée sur YouTube, non vérifiée';
const A_VERIFIER = ', génération à vérifier';
const noteApprise = (v: VideoApprise) => `${v.chaine ? `${v.chaine}, ` : ''}${NON_VERIFIEE}`;

function ressources(m: Modele, t: IdTheme, moteurs: string[], savoir: Savoir) {
  const note = (url: string) => savoir.notes.get(url) ?? 0;
  const catalogue = m.videos.filter((v) => themesVideo(v).includes(t)).map((v) => ({
    titre: v.titre,
    url: `https://www.youtube.com/watch?v=${v.youtube}`,
    exact: !v.moteurs.length || !moteurs.length || v.moteurs.some((id) => moteurs.includes(id)),
    note: [
      v.moteurs.length ? `Pour ${v.moteurs.map((id) => m.moteurs.find((x) => x.id === id)!.nom).join(', ')}` : 'Moteur non précisé',
      v.generationAConfirmer && 'génération à vérifier',
    ].filter(Boolean).join(', '),
  }));
  const apprises = savoir.videos.filter((v) => v.slug === m.slug && v.theme === t && !catalogue.some((c) => c.url === v.url))
    .map((v) => ({ titre: v.titre, url: v.url, exact: true, note: noteApprise(v) }));
  // Trois avis négatifs de plus que de positifs : on ne propose plus.
  const tout = [...catalogue, ...apprises].filter((v) => note(v.url) > -3).sort((a, b) => note(b.url) - note(a.url));
  const exacts = tout.filter((v) => v.exact);
  return { liens: (exacts.length ? exacts : tout).slice(0, 4).map(({ titre, url, note }) => ({ titre, url, note })), autreMoteur: !exacts.length && tout.length > 0 };
}

function fiche(m: Modele, t: IdTheme): string {
  const d = m.dimensions;
  switch (t) {
    case 'dimensions': return `${complet(m)} : ${metres(d.longueurMm)} de long, ${metres(d.largeurMm)} de large, ${metres(d.hauteurMm)} de haut.`;
    case 'coffre': return `Le coffre de la ${complet(m)} fait ${d.coffreL} litres.`;
    case 'portes': return `La ${complet(m)} a ${m.portes} portes.`;
    case 'annees': return `La ${complet(m)} va de ${m.debut} à ${m.fin}.`;
    default: return `${complet(m)}, ${m.moteurs.length} motorisations : ${m.moteurs.map((x) => `${x.nom} (${x.energie}, ${x.puissanceCh} ch)`).join(' ; ')}.`;
  }
}

const GENERAL: Partial<Record<IdTheme, string[]>> = {
  // Codes des cases : directive 1999/37/CE, https://www.nouvelle-aquitaine.developpement-durable.gouv.fr/IMG/pdf/annexes_i_et_ii_directive_99-37-ce-2.pdf
  'numero-serie': ['Le numéro de série (VIN) a 17 caractères. Il est à la case E de la carte grise.'],
  'carte-grise': ['Je reconnais une plaque, mais je n’ai pas accès au fichier des immatriculations. Regardez votre carte grise : marque en D.1, modèle en D.3, date de première immatriculation en B, énergie en P.3. Puis choisissez votre voiture ici.'],
  reference: ['Je n’ai pas encore de références de pièces, et je préfère ne pas en inventer. La plus sûre est celle gravée sur la pièce d’origine. Avant d’acheter, vérifiez-la chez le vendeur avec votre plaque ou votre numéro de série.'],
  aide: ['Je suis l’assistant de RevKit. Je connais les fiches et les vidéos du site : essais, entretien, réparation, moteurs et dimensions. Dites-moi votre voiture et ce que vous cherchez.'],
  bonjour: ['Bonjour ! Quelle est votre voiture, et que cherchez-vous ?'],
  merci: ['Avec plaisir. Autre chose ?'],
};

export function repondre(d: Demande, modeles: Modele[], savoir: Savoir = SAVOIR_VIDE, catalogue: Voiture[] = []): Resultat {
  const sortie = (reponse: Omit<Reponse, 'liens' | 'boutons'> & Partial<Reponse>, inconnus: string[] = [], viaAppris: string[] = []): Resultat =>
    ({ reponse: { liens: [], boutons: [], ...reponse }, inconnus, viaAppris });
  const parModele = (liste: Modele[]): Bouton[] => liste.map((m) => ({ texte: `${m.marque} ${m.modele}`, slug: m.slug }));

  // Plaque ou VIN dans la question
  const id = chercherIdentifiant(d.question);
  if (id && !d.theme && !d.slug) {
    if (id.type === 'plaque') return sortie({ type: 'choix', texte: GENERAL['carte-grise']!, boutons: parModele(modeles), liens: [TOUTES], contexte: d.contexte });
    const marque = modeles.filter((m) => m.marque === id.constructeur);
    const connue = catalogue.some((v) => v.marque === id.constructeur);
    return sortie({
      type: 'choix',
      texte: [id.constructeur
        ? `Ce numéro de série est celui d’une ${id.constructeur}. Il ne me donne pas le modèle.${marque.length || connue ? '' : ' RevKit n’a pas encore cette marque.'}`
        : 'C’est bien un numéro de série, mais je ne connais pas ce constructeur.', 'Quelle est votre voiture ?'],
      boutons: parModele(marque.length || connue ? marque : modeles), liens: [connue ? lienMarque(id.constructeur!) : TOUTES], contexte: d.contexte,
    });
  }

  const c = comprendre(d.question, modeles, savoir.appris);
  const sujets = c.themes.length ? c.themes : d.contexte.theme ? [d.contexte.theme] : [];
  const ailleurs = d.slug || d.theme ? undefined : horsVideos(d.question, sujets, catalogue, savoir, !!c.modele && !c.autreGeneration);
  // Les mots d'un nom de voiture ne sont jamais appris comme des sujets : aucun inconnu n'est transmis.
  if (ailleurs) {
    const { cherche, ...reponse } = ailleurs;
    return { ...sortie({ ...reponse, contexte: { theme: sujets.find((t) => theme(t).genre !== 'general') } }), cherche };
  }
  const modele = modeles.find((m) => m.slug === d.slug) ?? c.modele ?? (c.candidats.length ? undefined : modeles.find((m) => m.slug === d.contexte.slug));
  const memeVoiture = modele?.slug === d.contexte.slug;
  const moteurs = c.moteurs.length ? c.moteurs : memeVoiture ? (d.contexte.moteurs ?? []) : [];
  const themes: IdTheme[] = d.theme ? [d.theme] : c.themes.length ? c.themes : d.slug || (c.modele && !c.inconnus.length && !c.pistes.length) ? (d.contexte.theme ? [d.contexte.theme] : []) : [];
  const contexte: Contexte = { slug: modele?.slug, moteurs, theme: themes.find((t) => theme(t).genre !== 'general') ?? (themes.length ? undefined : d.contexte.theme) };
  const fin = (r: Omit<Reponse, 'liens' | 'boutons' | 'contexte'> & Partial<Reponse>) => sortie({ contexte, ...r }, c.inconnus, c.viaAppris);

  if (c.autreGeneration && c.modele) {
    return fin({ type: 'vide', texte: [`Je ne connais pas encore la ${c.autreGeneration}. RevKit a seulement la ${complet(c.modele)}, de ${c.modele.debut} à ${c.modele.fin}.`], contexte: { theme: contexte.theme }, boutons: parModele([c.modele]) });
  }

  // Réponses qui ne dépendent pas d'une voiture
  const precis = themes.filter((t) => theme(t).genre !== 'general');
  if (themes.length && !precis.length) {
    const g = themes[0];
    const suite = d.contexte.theme;
    const liens = g === 'reference' && modele && suite && theme(suite).genre === 'video' && suite !== 'essai' ? [chercherPiece(modele, suite)] : [];
    return fin({ type: 'reponse', liens, texte: GENERAL[g]!, boutons: ['aide', 'bonjour', 'carte-grise', 'numero-serie'].includes(g) && !modele ? parModele(modeles) : [], contexte: { ...contexte, theme: d.contexte.theme } });
  }

  const dispo = (m: Modele) => IDS_THEMES.filter((t) => theme(t).genre === 'video' && ressources(m, t, [], savoir).liens.length);
  const parTheme = (ts: IdTheme[]): Bouton[] => ts.map((t) => ({ texte: theme(t).nom, theme: t }));

  // Question non comprise : proposer, et retenir le choix de la personne.
  if (!precis.length && (c.pistes.length || c.inconnus.length)) {
    const proposes = c.pistes.length ? c.pistes : modele ? [...dispo(modele), 'dimensions' as const, 'moteurs' as const] : IDS_THEMES.filter((t) => modeles.some((m) => dispo(m).includes(t)));
    return fin({
      type: c.pistes.length ? 'choix' : 'inconnu',
      texte: [c.pistes.length ? 'Vous cherchez plutôt :' : `Je ne connais pas « ${c.inconnus.slice(0, 3).join(' ')} ». Est-ce l’un de ces sujets ?`],
      boutons: parTheme(proposes),
    });
  }
  if (!modele) return fin({ type: 'choix', texte: [precis.length ? `${theme(precis[0]).nom} : pour quelle voiture ?` : 'Quelle est votre voiture ?'], boutons: parModele(c.candidats.length ? c.candidats : modeles), liens: [TOUTES] });

  const horsAnnees = c.annee && (c.annee < modele.debut || c.annee > modele.fin) ? [`Attention : RevKit couvre cette ${modele.modele} de ${modele.debut} à ${modele.fin}, pas ${c.annee}.`] : [];
  const lienFiche: Lien = { titre: `Fiche ${complet(modele)}`, url: `/modeles/${modele.slug}` };
  if (!precis.length) return fin({ type: 'reponse', texte: [...horsAnnees, `Voici la ${complet(modele)}. Que cherchez-vous ?`], liens: [lienFiche], boutons: parTheme([...dispo(modele), 'dimensions', 'moteurs']) });

  const texte: string[] = [...horsAnnees];
  const liens: Lien[] = [];
  let trouve = false;
  for (const t of precis.slice(0, 3)) {
    if (theme(t).genre === 'fiche') { texte.push(fiche(modele, t)); trouve = true; continue; }
    const r = ressources(modele, t, moteurs, savoir);
    if (!r.liens.length) { texte.push(`${theme(t).nom} : je n’ai pas encore de vidéo pour la ${complet(modele)}. Je note la demande.`); continue; }
    trouve = true;
    texte.push(r.autreMoteur ? `${theme(t).nom} : rien pour votre moteur, mais voici pour d’autres moteurs de la ${complet(modele)}.` : `${theme(t).nom}, ${complet(modele)} :`);
    if (theme(t).prudence) texte.push(PRUDENCE);
    const voiture = catalogue.find((v) => v.lien === lienFiche.url);
    const imprecise = (l: Lien) => !!voiture && !!l.note?.endsWith(NON_VERIFIEE) && generationAVerifier(l.titre, voiture, catalogue);
    liens.push(...r.liens.filter((l) => !liens.some((x) => x.url === l.url)).map((l) => (imprecise(l) ? { ...l, note: l.note + A_VERIFIER } : l)));
  }
  if (themes.includes('reference')) {
    texte.push(...GENERAL.reference!);
    liens.push(...precis.filter((t) => theme(t).genre === 'video' && t !== 'essai').map((t) => chercherPiece(modele, t)));
    trouve ||= liens.length > 0;
  }
  return fin({ type: trouve ? 'reponse' : 'vide', texte, atelier: atelier(modele.marque, nomModele(modele), modele.moteurs.map((x) => x.energie), precis), liens: [...liens, lienFiche], boutons: trouve ? [] : parTheme(dispo(modele)) });
}

/** Rien pour une tâche qui n'existe pas sur cette voiture, comme la vidange d'une électrique. */
function atelier(marque: string, nom: string, energies: string[], themes: IdTheme[]): Reponse['atelier'] {
  const id = themes.find(estTache);
  return id && !(tache(id).thermique && estElectrique(marque, nom, energies)) ? { voiture: `${marque} ${nom}`, tache: id } : undefined;
}

const PRUDENCE = 'Cette intervention touche à la sécurité : si vous n’avez pas l’habitude, confiez-la à un professionnel.';
const TOUTES: Lien = { titre: 'Toutes les voitures', url: '/modeles' };

/** Voiture du catalogue complet, sans vidéo choisie : on donne sa fiche et on dit ce qui manque. */
function horsVideos(question: string, themes: IdTheme[], catalogue: Voiture[], savoir: Savoir, dejaCompris: boolean): (Pick<Reponse, 'type' | 'texte' | 'liens' | 'atelier'> & Pick<Resultat, 'cherche'>) | undefined {
  if (themes.length && themes.every((t) => theme(t).genre === 'general' && t !== 'reference')) return;
  const { marque, voitures } = chercherCatalogue(question, catalogue);
  if (!voitures.length && !marque) return;
  // Une des 4 voitures avec vidéos est reconnue : ne la quitter que pour une autre année ou un autre nom (« Golf Plus »).
  if (dejaCompris && (!voitures.length || voitures.some((v) => v.lien.startsWith('/modeles/')))) return;
  if (!voitures.length) {
    return { type: 'choix' as const, texte: [`Quel modèle de ${marque} ? Choisissez-le dans la liste, ou écrivez son nom.`], liens: [lienMarque(marque!)] };
  }
  const sujet = themes.find((t) => theme(t).genre === 'video');
  const surFiche = themes.find((t) => t === 'dimensions' || t === 'coffre' || t === 'portes');
  const avec = voitures.some((v) => v.lien.startsWith('/modeles/'));
  const cherche = voitures.length === 1 && sujet && !avec ? { voiture: voitures[0], theme: sujet } : undefined;
  const videos = cherche ? savoir.videos.filter((v) => v.slug === slugVoiture(cherche.voiture) && v.theme === sujet).slice(0, 4) : [];
  const texte = [videos.length ? `${theme(sujet!).nom}, ${voitures[0].marque} ${voitures[0].nom} :` : voitures.length === 1 ? `Voici la fiche de la ${voitures[0].marque} ${voitures[0].nom}.` : 'Plusieurs voitures correspondent. Laquelle est la vôtre ?'];
  if (surFiche) texte.push(`${theme(surFiche).nom} : je n’ai pas encore cette information pour cette voiture.`);
  else if (!avec && !videos.length) texte.push(`${sujet ? `${theme(sujet).nom} : je` : 'Je'} n’ai pas encore de vidéo choisie pour cette voiture. Sa fiche propose des recherches de vidéos et de pièces toutes prêtes.`);
  if (sujet && theme(sujet).prudence) texte.push(PRUDENCE);
  if (themes.includes('reference')) texte.push(...GENERAL.reference!);
  return {
    type: voitures.length > 1 ? ('choix' as const) : (sujet || surFiche) && !avec && !videos.length ? ('vide' as const) : ('reponse' as const),
    cherche, texte, atelier: voitures.length === 1 ? atelier(voitures[0].marque, voitures[0].nom, [], themes) : undefined,
    liens: [...videos.map((v) => ({ titre: v.titre, url: v.url, note: noteApprise(v) + (generationAVerifier(v.titre, voitures[0], catalogue) ? A_VERIFIER : '') })), ...voitures.slice(0, 6).map(lienVoiture), ...(voitures.length > 6 ? [lienMarque(voitures[0].marque)] : [])],
  };
}

/** Lien de recherche ouvert par la personne : il contient la voiture et la pièce, jamais sa question. */
function chercherPiece(m: Modele, t: IdTheme): Lien {
  const q = `${m.marque} ${nomModele(m).split(',')[0]} ${theme(t).nom} référence pièce`;
  return { titre: `Chercher sur Google : ${theme(t).nom.toLowerCase()}`, url: `https://www.google.com/search?${new URLSearchParams({ q })}`, note: 'Résultats non vérifiés par RevKit' };
}

/** Cherche une plaque ou un VIN n'importe où dans la phrase. */
function chercherIdentifiant(texte: string) {
  for (const motif of [/\b[A-HJ-NPR-Z0-9]{17}\b/gi, /\b[A-Z]{2}[\s.-]?\d{3}[\s.-]?[A-Z]{2}\b/gi, /\b\d{1,4}-?[A-Z]{2,3}-?(?:\d{2}|2[AB]|97\d)\b/gi])
    for (const [m] of texte.matchAll(motif)) {
      const id = lireIdentifiant(m);
      if (id && /\d/.test(m) && !estPhrase(m)) return id;
    }
  return null;
}

/** Garde les vidéos YouTube dont le titre parle bien de cette voiture et de ce sujet. */
export const titreConvient = (titre: string, m: Modele, t: IdTheme) =>
  mots(titre).some((x) => proche(x, mots(m.modele)[0])) && !comprendre(titre, [m]).autreGeneration && comprendre(titre, [m]).themes.includes(t);
