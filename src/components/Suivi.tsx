import { useState, type ReactNode, type SubmitEvent } from 'react';
import { CONFIRMATIONS } from '../lib/assistant/memoire';
import { THEMES, type IdTheme } from '../lib/assistant/themes';

type Bilan = {
  visiteurs: { total: number; semaine: number; jour: number };
  resume: { demandes: number; repondues: number; utiles: number; inutiles: number };
  manques: { slug: string; theme: string; fois: number }[];
  incomprises: { question: string; fois: number }[];
  appris: { mot: string; theme: string; fois: number }[];
};

const nom = (t: string) => THEMES[t as IdTheme]?.nom ?? t;

function Liste({ titre, vide, children }: { titre: string; vide: boolean; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-2xl font-bold">{titre}</h2>
      {vide ? <p className="text-muted">Rien pour l’instant.</p> : <ul className="divide-y divide-line border-y border-line">{children}</ul>}
    </section>
  );
}

export default function Suivi() {
  const [cle, setCle] = useState('');
  const [bilan, setBilan] = useState<Bilan | null>(null);
  const [erreur, setErreur] = useState('');

  async function charger(oublier?: { mot: string; theme: string }) {
    setErreur('');
    try {
      const r = await fetch('/api/suivi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cle, oublier }) });
      const j = await r.json();
      if (r.ok) setBilan(j); else setErreur(j.erreur);
    } catch { setErreur('Connexion perdue. Réessayez.'); }
  }
  const envoyer = (e: SubmitEvent) => { e.preventDefault(); void charger(); };
  const ligne = 'flex flex-wrap items-center justify-between gap-3 py-2.5 wrap-anywhere';

  return (
    <div className="space-y-10">
      {!bilan && (
        <form onSubmit={envoyer} className="grid max-w-md gap-3">
          <label className="block"><span className="mb-1 block text-sm font-semibold">Mot de passe</span>
            <input type="password" autoComplete="current-password" required value={cle} onChange={(e) => setCle(e.target.value)} className="h-12 w-full rounded-full border-2 border-control bg-surface px-5" />
          </label>
          <button className="h-13 cursor-pointer rounded-full bg-primary px-5 text-lg font-semibold text-on-primary">Voir le suivi</button>
        </form>
      )}
      {erreur && <p role="alert" className="font-semibold text-danger">{erreur}</p>}
      {bilan && <>
        <p className="text-lg">Visiteurs : <strong>{bilan.visiteurs.total}</strong> en tout, {bilan.visiteurs.semaine} nouveaux sur 7 jours, {bilan.visiteurs.jour} aujourd’hui.</p>
        <p className="text-lg">Sur 30 jours : {bilan.resume.demandes} questions, dont {bilan.resume.repondues} avec une réponse. Avis : {bilan.resume.utiles} oui, {bilan.resume.inutiles} non.</p>
        <Liste titre="Contenus à ajouter en premier" vide={!bilan.manques.length}>
          {bilan.manques.map((m) => <li key={m.slug + m.theme} className={ligne}><span>{nom(m.theme)}, <a href={`/modeles/${m.slug}`} className="text-primary underline">{m.slug}</a></span><span className="text-muted">{m.fois} fois</span></li>)}
        </Liste>
        <Liste titre="Questions mal comprises" vide={!bilan.incomprises.length}>
          {bilan.incomprises.map((q) => <li key={q.question} className={ligne}><span>{q.question}</span><span className="text-muted">{q.fois} fois</span></li>)}
        </Liste>
        <Liste titre="Mots appris des visiteurs" vide={!bilan.appris.length}>
          {bilan.appris.map((a) => (
            <li key={a.mot + a.theme} className={ligne}>
              <span>« {a.mot} » veut dire {nom(a.theme)} <span className="text-muted">({a.fois >= CONFIRMATIONS ? 'utilisé' : `${a.fois} sur ${CONFIRMATIONS} confirmations`})</span></span>
              <button type="button" onClick={() => void charger({ mot: a.mot, theme: a.theme })} className="min-h-11 cursor-pointer rounded-full border-2 border-ink px-4 font-semibold hover:bg-ink hover:text-surface">Oublier<span className="sr-only"> « {a.mot} »</span></button>
            </li>
          ))}
        </Liste>
      </>}
    </div>
  );
}
