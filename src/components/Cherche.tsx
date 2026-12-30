import { useRef, useState, type KeyboardEvent } from 'react';
import { chercher, type Entree } from '../lib/chercher';

/** Barre de recherche d'une voiture par son nom. La liste des noms n'est chargée qu'au premier usage. */
export default function Cherche() {
  const [q, setQ] = useState('');
  const [entrees, setEntrees] = useState<Entree[]>([]);
  const [choisie, setChoisie] = useState(-1);
  const [ouvert, setOuvert] = useState(false);
  const [panne, setPanne] = useState(false);
  const demande = useRef<Promise<void>>(undefined);

  function charger() {
    demande.current ??= fetch('/catalogue/toutes.json').then(async (r) => {
      if (!r.ok) throw new Error(String(r.status));
      setEntrees(await r.json());
      setPanne(false);
    }).catch(() => { demande.current = undefined; setPanne(true); });
  }
  const trouvees = chercher(q, entrees);
  const montrer = ouvert && q.trim() !== '' && entrees.length > 0;
  const aller = (e?: Entree) => e && window.location.assign(e[1]);

  function touche(e: KeyboardEvent) {
    if (e.key === 'Escape') setOuvert(false);
    if (!montrer || !trouvees.length || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    e.preventDefault();
    setChoisie((n) => (e.key === 'ArrowDown' ? (n + 1) % trouvees.length : (n <= 0 ? trouvees.length : n) - 1));
  }

  return (
    <form role="search" className="relative" onSubmit={(e) => { e.preventDefault(); aller(trouvees[Math.max(0, choisie)]); }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOuvert(false); }}>
      <div className="flex h-14 items-center rounded-full border-2 border-ink bg-surface pr-1.5 pl-5 has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-primary">
        <input type="search" role="combobox" aria-label="Chercher une voiture" aria-expanded={montrer} aria-controls="voitures-trouvees" aria-autocomplete="list"
          aria-activedescendant={montrer && choisie >= 0 ? `trouvee-${choisie}` : undefined} autoComplete="off" spellCheck={false} placeholder="Chercher une voiture : 205 GTI, Clio 5…"
          value={q} onFocus={() => { charger(); setOuvert(true); }} onKeyDown={touche} onChange={(e) => { charger(); setQ(e.target.value); setChoisie(-1); setOuvert(true); }}
          className="h-full min-w-0 flex-1 bg-transparent text-lg outline-none! placeholder:text-muted" />
        <button type="submit" aria-label="Ouvrir la voiture" className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-primary text-on-primary">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.75" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L21 21" /></svg>
        </button>
      </div>
      <p role="status" className={panne ? 'mt-2 font-semibold' : 'sr-only'}>
        {panne ? 'La liste des voitures ne se charge pas. Vérifiez la connexion, puis réessayez.' : montrer ? `${trouvees.length || 'Aucune'} voiture${trouvees.length > 1 ? 's' : ''}` : ''}
      </p>
      {montrer && (
        <div className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-ui border-2 border-ink bg-surface">
          <ul id="voitures-trouvees" role="listbox" aria-label="Voitures trouvées">
            {trouvees.map((e, i) => (
              <li key={e[1]} id={`trouvee-${i}`} role="option" aria-selected={i === choisie}>
                <a href={e[1]} tabIndex={-1} onPointerEnter={() => setChoisie(i)} className={`flex min-h-12 items-center justify-between gap-4 px-5 py-2 ${i === choisie ? 'bg-ink text-surface' : ''}`}>
                  <span className="font-semibold">{e[0]}</span><span className="shrink-0 text-sm">{e[2]}</span>
                </a>
              </li>
            ))}
          </ul>
          {!trouvees.length && <p className="px-5 py-3">Aucune voiture à ce nom. Essayez avec la marque ou le modèle seul, ou parcourez <a className="font-semibold underline underline-offset-2" href="/modeles">toutes les marques</a>.</p>}
        </div>
      )}
    </form>
  );
}
