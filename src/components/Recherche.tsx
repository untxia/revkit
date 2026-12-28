import { useEffect, useState, type ReactNode, type SubmitEvent } from 'react';
import {
  CHOIX_VIDE, annees, choisir, lienFiche, marques, modelesDe, moteursPour, nomModele,
  type Choix, type Vehicule,
} from '../lib/recherche';

function Champ(p: {
  nom: keyof Choix; label: string; vide: string; valeur: string; inactif?: boolean;
  onChange: (nom: keyof Choix, valeur: string) => void; children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold">{p.label}</span>
      <select
        name={p.nom}
        value={p.valeur}
        disabled={p.inactif}
        onChange={(e) => p.onChange(p.nom, e.target.value)}
        className="h-12 w-full rounded-ui border-2 border-transparent bg-surface px-3 text-base text-ink disabled:cursor-not-allowed disabled:bg-black/25 disabled:text-on-band/85"
      >
        <option value="">{p.vide}</option>
        {p.children}
      </select>
    </label>
  );
}

export default function Recherche({ vehicules }: { vehicules: Vehicule[] }) {
  const [choix, setChoix] = useState<Choix>(CHOIX_VIDE);
  const [pret, setPret] = useState(false);
  useEffect(() => setPret(true), []);

  const v = vehicules.find((x) => x.slug === choix.slug);
  const lien = lienFiche(choix);
  const changer = (nom: keyof Choix, valeur: string) => setChoix((c) => choisir(vehicules, c, nom, valeur));
  const envoyer = (e: SubmitEvent) => {
    e.preventDefault();
    if (lien) window.location.assign(lien);
  };

  return (
    <form onSubmit={envoyer} data-pret={pret} aria-label="Trouver ma voiture" className="grid gap-4 sm:grid-cols-2">
      <Champ nom="marque" label="Marque" vide="Choisir une marque" valeur={choix.marque} inactif={!pret} onChange={changer}>
        {marques(vehicules).map((m) => <option key={m}>{m}</option>)}
      </Champ>
      <Champ nom="slug" label="Modèle" vide={choix.marque ? 'Choisir un modèle' : 'Marque d’abord'} valeur={choix.slug} inactif={!choix.marque} onChange={changer}>
        {modelesDe(vehicules, choix.marque).map((m) => <option key={m.slug} value={m.slug}>{nomModele(m)}</option>)}
      </Champ>
      <Champ nom="annee" label="Année" vide={v ? 'Toutes les années' : 'Modèle d’abord'} valeur={choix.annee} inactif={!v} onChange={changer}>
        {v && annees(v).map((a) => <option key={a}>{a}</option>)}
      </Champ>
      <Champ nom="moteur" label="Motorisation" vide={v ? 'Toutes les motorisations' : 'Modèle d’abord'} valeur={choix.moteur} inactif={!v} onChange={changer}>
        {v && moteursPour(v, choix.annee).map((m) => <option key={m.id} value={m.id}>{m.nom} ({m.energie})</option>)}
      </Champ>
      <button
        type="submit"
        disabled={!lien}
        className="h-13 rounded-ui bg-accent px-5 text-lg font-bold text-on-accent transition-[filter] enabled:hover:brightness-95 disabled:cursor-not-allowed disabled:bg-black/25 disabled:text-on-band/85 sm:col-span-2"
      >
        {lien ? 'Voir la fiche' : 'Choisissez un modèle'}
      </button>
    </form>
  );
}
