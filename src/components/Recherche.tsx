import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { annees, changerAnnee, choixPour, lienFiche, moteursPour, type Choix, type Marque, type Vehicule } from '../lib/recherche';

type Option = { valeur: string; texte: string };

/** Un mot de la phrase. Le menu, transparent, recouvre le texte affiché, qui lui donne sa largeur. */
function Mot(p: { label: string; valeur: string; options: Option[]; couleur: string; inactif: boolean; onChange: (v: string) => void }) {
  return (
    <span className="relative inline-block max-w-full align-bottom has-focus-visible:outline-3 has-focus-visible:outline-ink">
      <span aria-hidden="true" className={`absolute inset-x-0 inset-y-[.06em] border-b-4 border-ink ${p.couleur}`} />
      <span aria-hidden="true" className="relative block overflow-hidden px-[.14em] text-ellipsis whitespace-nowrap">
        {p.options.find((o) => o.valeur === p.valeur)?.texte}
      </span>
      <select
        aria-label={p.label}
        value={p.valeur}
        disabled={p.inactif}
        onChange={(e) => p.onChange(e.target.value)}
        className="absolute inset-0 size-full cursor-pointer appearance-none text-base opacity-0"
      >
        {p.options.map((o) => <option key={o.valeur} value={o.valeur}>{o.texte}</option>)}
      </select>
    </span>
  );
}

async function charger(slug: string): Promise<Vehicule[]> {
  const r = await fetch(`/catalogue/${slug}.json`);
  if (!r.ok) throw new Error(`Catalogue ${slug} : ${r.status}`);
  return r.json();
}

/** La phrase part d'une voiture de départ ; les modèles d'une marque arrivent quand on en a besoin. */
export default function Recherche({ marques, depart }: { marques: Marque[]; depart: Vehicule }) {
  const [vehicules, setVehicules] = useState<Vehicule[]>([depart]);
  const [choix, setChoix] = useState<Choix>(() => choixPour(depart));
  const [etat, setEtat] = useState<'attente' | 'pret' | 'panne'>('attente');
  const demande = useRef(0);

  const v = vehicules.find((x) => x.lien === choix.lien)!;
  const slugDe = (nom: string) => marques.find((m) => m.nom === nom)!.slug;

  async function choisirMarque(nom: string, garder = false) {
    const n = ++demande.current;
    setEtat('attente');
    try {
      const liste = await charger(slugDe(nom));
      if (n !== demande.current) return;
      setVehicules(liste);
      if (!garder) setChoix(choixPour(liste[0]));
      setEtat('pret');
    } catch {
      if (n === demande.current) setEtat('panne');
    }
  }
  useEffect(() => void choisirMarque(depart.marque, true), []);

  const attente = etat === 'attente';
  const mot = (label: string, couleur: string, valeur: string, options: Option[], onChange: (v: string) => void) => (
    <Mot {...{ label, couleur, valeur, options, onChange }} inactif={attente} />
  );
  const envoyer = (e: SubmitEvent) => {
    e.preventDefault();
    window.location.assign(lienFiche(choix));
  };

  return (
    <form onSubmit={envoyer} aria-busy={attente} className="flex flex-1 flex-col">
      <h1 className="my-auto py-8 text-[clamp(2.375rem,10.5vw,5.25rem)] leading-[1.25] font-semibold tracking-[-.035em]">
        Je roule en {mot('Marque', 'bg-zone-pneus', v.marque, marques.map((m) => ({ valeur: m.nom, texte: m.nom })), (nom) => void choisirMarque(nom))}{' '}
        {mot('Modèle', 'bg-zone-batterie', v.lien, vehicules.map((m) => ({ valeur: m.lien, texte: m.nom })),
          (lien) => setChoix(choixPour(vehicules.find((x) => x.lien === lien)!)))}{' '}
        de <span className="whitespace-nowrap">{mot('Année', 'bg-zone-freins', choix.annee, annees(v).map((a) => ({ valeur: String(a), texte: String(a) })),
          (a) => setChoix((c) => changerAnnee(v, c, a)))},</span> moteur{' '}
        {mot('Motorisation', 'bg-zone-clim', choix.moteur, [
          { valeur: '', texte: 'au choix' },
          ...moteursPour(v, choix.annee).map((m) => ({ valeur: m.id, texte: m.nom })),
        ], (moteur) => setChoix((c) => ({ ...c, moteur })))}
      </h1>
      <p role="status" className={etat === 'panne' ? 'mb-4 font-semibold' : 'sr-only'}>
        {etat === 'panne' && 'Impossible de charger cette marque. Vérifiez la connexion, puis choisissez-la à nouveau.'}
      </p>
      <button type="submit" disabled={attente} className="min-h-17 w-full max-w-105 cursor-pointer rounded-full bg-primary px-8 text-xl font-semibold text-on-primary">
        Voir ma voiture
      </button>
    </form>
  );
}
