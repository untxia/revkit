import { useEffect, useState, type SubmitEvent } from 'react';
import {
  annees, choisir, choixInitial, lienFiche, marques, modelesDe, moteursPour, nomModele,
  type Choix, type Vehicule,
} from '../lib/recherche';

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

export default function Recherche({ vehicules }: { vehicules: Vehicule[] }) {
  const [choix, setChoix] = useState<Choix>(() => choixInitial(vehicules));
  const [pret, setPret] = useState(false);
  useEffect(() => setPret(true), []);

  const v = vehicules.find((x) => x.slug === choix.slug)!;
  const mot = (champ: keyof Choix, label: string, couleur: string, options: Option[]) => (
    <Mot label={label} couleur={couleur} options={options} valeur={choix[champ]} inactif={!pret}
      onChange={(valeur) => setChoix((c) => choisir(vehicules, c, champ, valeur))} />
  );
  const envoyer = (e: SubmitEvent) => {
    e.preventDefault();
    window.location.assign(lienFiche(choix));
  };

  return (
    <form onSubmit={envoyer} className="flex flex-1 flex-col">
      <h1 className="my-auto py-8 text-[clamp(2.375rem,10.5vw,5.25rem)] leading-[1.25] font-semibold tracking-[-.035em]">
        Je roule en {mot('marque', 'Marque', 'bg-zone-pneus', marques(vehicules).map((m) => ({ valeur: m, texte: m })))}{' '}
        {mot('slug', 'Modèle', 'bg-zone-batterie', modelesDe(vehicules, choix.marque).map((m) => ({ valeur: m.slug, texte: nomModele(m) })))}{' '}
        de <span className="whitespace-nowrap">{mot('annee', 'Année', 'bg-zone-freins', annees(v).map((a) => ({ valeur: String(a), texte: String(a) })))},</span> moteur{' '}
        {mot('moteur', 'Motorisation', 'bg-zone-clim', [
          { valeur: '', texte: 'au choix' },
          ...moteursPour(v, choix.annee).map((m) => ({ valeur: m.id, texte: m.nom })),
        ])}
      </h1>
      <button type="submit" disabled={!pret} className="min-h-17 w-full max-w-105 cursor-pointer rounded-full bg-primary px-8 text-xl font-semibold text-on-primary">
        Voir à l’intérieur
      </button>
    </form>
  );
}
