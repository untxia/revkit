import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { estElectrique, estTache, tachesPour } from '../lib/atelier';
import { annees, changerAnnee, choixPour, lienFiche, moteursPour, periode, type Choix, type Marque, type Vehicule } from '../lib/recherche';
import { energiesVitrine } from '../lib/vitrine';
import Cherche from './Cherche';

/** Un filtre du mur : ses voitures, et la page qui les montre toutes. */
export type Mur = { id: string; nom: string; voitures: Vehicule[]; page?: { titre: string; lien: string; total: number } };
type Option = { valeur: string; texte: string };

/** Un mot de la phrase. Le menu, transparent, recouvre le texte affiché, qui lui donne sa largeur. */
function Mot(p: { label: string; valeur: string; options: Option[]; couleur: string; inactif?: boolean; onChange: (v: string) => void }) {
  return (
    <span className="relative inline-block max-w-full align-bottom has-focus-visible:outline-3 has-focus-visible:outline-ink">
      <span aria-hidden="true" className={`absolute inset-x-0 inset-y-[.06em] border-b-4 border-ink ${p.couleur}`} />
      <span aria-hidden="true" className="relative block overflow-hidden px-[.14em] text-ellipsis whitespace-nowrap">{p.options.find((o) => o.valeur === p.valeur)?.texte}</span>
      <select aria-label={p.label} value={p.valeur} disabled={p.inactif} onChange={(e) => p.onChange(e.target.value)}
        className="absolute inset-0 size-full cursor-pointer appearance-none text-base text-ink opacity-0">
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

const energiesDe = (v: Vehicule) => (v.moteurs.length ? [...new Set(v.moteurs.map((m) => m.energie))] : energiesVitrine(v.marque, v.nom));

/**
 * Une voiture du mur. Ordinateur : la souris ou le clavier l'agrandit. Téléphone : c'est la carte au centre du défilement.
 * Un clic ouvre sa page dans tous les cas.
 */
function Bande({ v, ouverte, ouvrir }: { v: Vehicule; ouverte: boolean; ouvrir: () => void }) {
  const p = v.photo;
  // La bande ouverte prend la forme de sa photo : la voiture est toujours entière. Posé par script, la protection du site refuse l'attribut style.
  const forme = (li: HTMLLIElement | null) => li?.style.setProperty('--forme', String(p ? p.largeur / p.hauteur : 1.5));
  return (
    <li ref={forme} data-ouverte={ouverte} className={`bande overflow-hidden bg-ink max-lg:shrink-0 max-lg:self-start max-lg:basis-[84%] max-lg:snap-center max-lg:rounded-ui ${ouverte ? '' : 'max-lg:scale-90 max-lg:opacity-60'}`}>
      <a href={v.lien} onPointerEnter={(e) => e.pointerType === 'mouse' && ouvrir()} onFocus={ouvrir} draggable={false}
        className="relative block h-full text-surface -outline-offset-4! focus-visible:outline-surface! focus-visible:after:absolute focus-visible:after:inset-1 focus-visible:after:outline-3 focus-visible:after:outline-surface">
        <span className="bande-photo block max-lg:aspect-3/2">
          {p && <img src={p.src} srcSet={p.src.includes('/960px-') ? `${p.src.replace('/960px-', '/500px-')} 500w, ${p.src} 960w` : undefined} sizes="(min-width: 64rem) 50vw, 84vw" alt="" decoding="async" draggable={false} className="size-full object-contain" />}
        </span>
        <span className="bande-texte block font-title font-semibold max-lg:p-4 max-lg:text-2xl">
          {v.marque} {v.nom}
          <span className={`mt-0.5 block font-sans text-sm font-medium ${ouverte ? '' : 'lg:hidden'}`}>{[energiesDe(v).join(', '), periode(v)].filter(Boolean).join(', ')}</span>
        </span>
      </a>
    </li>
  );
}

/** La phrase choisit une voiture et une tâche ; le mur se parcourt librement sans changer ce choix. Les modèles d'une marque arrivent quand on en a besoin. */
export default function Recherche({ marques, vitrine, murs }: { marques: Marque[]; vitrine: Vehicule[]; murs: Mur[] }) {
  const [vehicules, setVehicules] = useState<Vehicule[]>([vitrine[0]]);
  const [choix, setChoix] = useState<Choix>(() => ({ ...choixPour(vitrine[0]), tache: 'freins' }));
  const [filtre, setFiltre] = useState('');
  /** Voiture agrandie dans le mur. Vide : celle de la phrase, sinon la première. */
  const [ouverte, setOuverte] = useState('');
  const liste = useRef<HTMLUListElement>(null);
  const [etat, setEtat] = useState<'attente' | 'pret' | 'panne'>('attente');
  const demande = useRef(0);

  const v = vehicules.find((x) => x.lien === choix.lien)!;
  const slugDe = (nom: string) => marques.find((m) => m.nom === nom)!.slug;
  const taches = tachesPour(estElectrique(v.marque, v.nom, v.moteurs.map((m) => m.energie)));

  /** Garde la tâche, sauf si elle n'existe pas sur la nouvelle voiture. */
  function choisir(n: Vehicule) {
    const possibles = tachesPour(estElectrique(n.marque, n.nom, n.moteurs.map((m) => m.energie)));
    setFiltre('');
    setOuverte('');
    setChoix((c) => ({ ...choixPour(n), tache: !c.tache || possibles.some((t) => t.id === c.tache) ? c.tache : 'freins' }));
  }
  async function charge(marque: string, garder?: Vehicule) {
    const n = ++demande.current;
    setEtat('attente');
    try {
      const liste = await charger(slugDe(marque));
      if (n !== demande.current) return;
      setVehicules(liste);
      if (!garder) choisir(liste[0]);
      setEtat('pret');
    } catch {
      if (n === demande.current) setEtat('panne');
    }
  }
  useEffect(() => void charge(v.marque, v), []);

  const attente = etat === 'attente';
  const moteurs = moteursPour(v, choix.annee);
  const categorie = murs.find((m) => m.id === filtre);
  const mur = [...(categorie?.voitures ?? vitrine)];
  if (!filtre && !mur.some((x) => x.lien === v.lien)) mur.unshift(v);
  const agrandie = (mur.find((x) => x.lien === ouverte) ?? mur.find((x) => x.lien === v.lien) ?? mur[0]).lien;

  /** Au doigt : la carte la plus proche du centre s'agrandit. */
  function defiler() {
    const ul = liste.current!;
    if (ul.scrollWidth <= ul.clientWidth) return;
    const centre = ul.scrollLeft + ul.clientWidth / 2;
    const ecart = (li: HTMLElement) => Math.abs(li.offsetLeft + li.offsetWidth / 2 - centre);
    const cartes = [...ul.children] as HTMLElement[];
    setOuverte(mur[cartes.indexOf(cartes.reduce((a, b) => (ecart(b) < ecart(a) ? b : a)))].lien);
  }
  // Un nouveau choix ou un nouveau filtre ramène le défilement sur la bonne carte.
  useEffect(() => {
    const ul = liste.current!;
    const li = ul.children[Math.max(0, mur.findIndex((x) => x.lien === v.lien))] as HTMLElement;
    ul.scrollTo({ left: li.offsetLeft - (ul.clientWidth - li.offsetWidth) / 2 });
  }, [v.lien, filtre]);

  const envoyer = (e: SubmitEvent) => {
    e.preventDefault();
    window.location.assign(lienFiche(choix));
  };

  return (
    <div className="flex flex-1 flex-col">
      <div className="cadre pt-1 pb-3"><Cherche /></div>
      <form onSubmit={envoyer} aria-busy={attente} className="cadre pt-3 pb-6">
        <h1 className="max-w-[24em] text-[clamp(1.9rem,3.7vw,3.3rem)] leading-[1.3] font-semibold tracking-[-.035em]">
          Je roule en{' '}
          <Mot label="Marque" couleur="bg-zone-pneus" inactif={attente} valeur={v.marque} options={marques.map((m) => ({ valeur: m.nom, texte: m.nom }))} onChange={(nom) => void charge(nom)} />{' '}
          <Mot label="Modèle" couleur="bg-zone-batterie" inactif={attente} valeur={v.lien} options={vehicules.map((m) => ({ valeur: m.lien, texte: m.nom }))} onChange={(lien) => choisir(vehicules.find((x) => x.lien === lien)!)} />{' '}
          de <Mot label="Année" couleur="bg-zone-freins" inactif={attente} valeur={choix.annee} options={annees(v).map((a) => ({ valeur: String(a), texte: String(a) }))} onChange={(a) => setChoix((c) => changerAnnee(v, c, a))} />{' '}
          et je veux{' '}
          <Mot label="Ce que je veux faire" couleur="bg-zone-clim" valeur={choix.tache ?? ''} options={[...taches.map((t) => ({ valeur: t.id, texte: t.action[0].toLowerCase() + t.action.slice(1) })), { valeur: '', texte: 'tout voir' }]}
            onChange={(t) => setChoix((c) => ({ ...c, tache: t || undefined }))} />
        </h1>
        <p role="status" className={etat === 'panne' ? 'mt-3 font-semibold' : 'sr-only'}>
          {etat === 'panne' && 'Impossible de charger cette marque. Vérifiez la connexion, puis rechargez la page.'}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="submit" disabled={attente} className="min-h-14 cursor-pointer rounded-full bg-primary px-8 text-lg font-semibold text-on-primary max-sm:w-full">
            {estTache(choix.tache) ? 'Voir les vidéos et les pièces' : 'Voir ma voiture'}
          </button>
          {moteurs.length > 0 && (
            <select aria-label="Motorisation" value={choix.moteur} disabled={attente} onChange={(e) => setChoix((c) => ({ ...c, moteur: e.target.value }))}
              className="h-14 min-w-0 cursor-pointer rounded-full border-2 border-control bg-surface px-5 font-semibold max-sm:w-full">
              <option value="">Tous les moteurs</option>
              {moteurs.map((m) => <option key={m.id} value={m.id}>{m.nom}</option>)}
            </select>
          )}
        </div>
      </form>

      <section aria-label="Showroom" className="flex flex-1 flex-col">
        <div role="group" aria-label="Type de voiture" className="cadre flex gap-6 overflow-x-auto [scrollbar-width:none]">
          {[{ id: '', nom: 'Toutes' }, ...murs].map(({ id, nom }) => (
            <button key={id} type="button" aria-pressed={filtre === id} onClick={() => { setFiltre(id); setOuverte(''); }}
              className="min-h-11 shrink-0 cursor-pointer border-b-3 border-transparent font-semibold -outline-offset-3! aria-pressed:border-primary">{nom}</button>
          ))}
        </div>
        <ul ref={liste} onScroll={defiler} onPointerLeave={(e) => e.pointerType === 'mouse' && setOuverte('')}
          className="mur relative mt-3 flex gap-1 max-lg:snap-x max-lg:snap-mandatory max-lg:overflow-x-auto max-lg:px-[8%] max-lg:[scrollbar-width:none] lg:justify-center">
          {mur.map((x) => <Bande key={x.lien} v={x} ouverte={x.lien === agrandie} ouvrir={() => setOuverte(x.lien)} />)}
        </ul>
        {categorie?.page && <p className="cadre pt-3"><a href={categorie.page.lien} className="inline-flex min-h-11 items-center text-lg font-semibold underline decoration-primary decoration-3 underline-offset-8">{categorie.page.titre} ({categorie.page.total})</a></p>}
        {!filtre && !v.photo && <p className="cadre pt-3">Pas encore de photo réutilisable pour la {v.marque} {v.nom}.</p>}
        <p className="cadre pt-3 text-xs text-muted">
          Photos (Wikimedia Commons) :{' '}
          {mur.flatMap(({ lien, marque, nom, photo: p }, i) => p ? [
            <span key={lien}>{i > 0 && ' ; '}{marque} {nom}, <a className="underline underline-offset-2" href={p.page} rel="noopener">{p.auteur}</a>, {p.lienLicence ? <a className="underline underline-offset-2" href={p.lienLicence} rel="noopener">{p.licence}</a> : p.licence}</span>,
          ] : [])}
        </p>
      </section>
    </div>
  );
}
