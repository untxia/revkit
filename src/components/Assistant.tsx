import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { PAR_PLAQUE, RAPPEL, rechercheVideos, tache, vendeurs } from '../lib/atelier';
import type { Bouton, Reponse } from '../lib/assistant/repondre';

type Echange = { question: string; reponse?: Reponse & { id: string | null }; avis?: boolean };

const EXEMPLES = ['Vidange Clio 5 TCe 100', 'Plaquettes de frein pour ma 208', 'Taille du coffre de la Sandero 3', 'Pneus Peugeot 308 II'];
const bouton = 'min-h-11 cursor-pointer rounded-full border-2 border-ink bg-surface px-4.5 py-2 text-left font-semibold hover:bg-ink hover:text-surface disabled:cursor-not-allowed';

/** Une vidéo s'ouvre dans la fenêtre du site (Lecteur.astro). */
const idVideo = (url: string) => url.match(/^https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})$/)?.[1];

const Sortie = ({ nom, url, precision }: { nom: string; url: string; precision?: string }) => (
  <a href={url} target="_blank" rel="noopener" className="inline-block py-1.5 font-semibold underline underline-offset-2">{nom}<span className="sr-only">{precision && ` : ${precision}`}, nouvel onglet</span></a>
);

function Pieces({ voiture, tache: id }: NonNullable<Reponse['atelier']>) {
  return (
    <div className="border-t border-line pt-3">
      <Sortie nom="Chercher d’autres vidéos sur YouTube" url={rechercheVideos(voiture, id)} />
      <p className="mt-2 font-title text-lg font-semibold">Pièces à acheter</p>
      <ul>
        {tache(id).pieces.map((p) => (
          <li key={p} className="py-1">{p}<span className="flex flex-wrap gap-x-4">{vendeurs(voiture, p).map((v) => <Sortie key={v.nom} {...v} precision={p} />)}</span></li>
        ))}
      </ul>
      <p className="flex flex-wrap items-center gap-x-4 text-sm">Avec votre plaque : {PAR_PLAQUE.map((v) => <Sortie key={v.nom} {...v} />)}</p>
      <p className="text-sm text-muted">{RAPPEL}</p>
    </div>
  );
}

export default function Assistant() {
  const [echanges, setEchanges] = useState<Echange[]>([]);
  const [saisie, setSaisie] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState('');
  const [pret, setPret] = useState(false);
  const champ = useRef<HTMLInputElement>(null);
  useEffect(() => setPret(true), []);
  const derniere = echanges.at(-1)?.reponse;

  async function demander(question: string, choix?: Bouton) {
    if (!question.trim() || occupe) return;
    const avant = echanges;
    setOccupe(true);
    setErreur('');
    setSaisie('');
    setEchanges([...avant, { question }]);
    try {
      const r = await fetch('/api/assistant', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: question.trim(), slug: choix?.slug, theme: choix?.theme, precise: (choix?.theme && derniere?.id) || undefined, contexte: derniere?.contexte ?? {} }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.erreur);
      setEchanges([...avant, { question, reponse: j }]);
    } catch (e) {
      setErreur(e instanceof TypeError ? 'Connexion perdue. Vérifiez votre réseau et réessayez.' : (e as Error).message || 'L’assistant ne répond pas pour le moment.');
      setEchanges(avant);
      setSaisie(question);
    }
    setOccupe(false);
    champ.current?.focus();
  }

  function noter(i: number, utile: boolean) {
    void fetch('/api/avis', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: echanges[i].reponse!.id, utile }) }).catch(() => {});
    setEchanges(echanges.map((e, j) => (j === i ? { ...e, avis: utile } : e)));
  }
  const envoyer = (e: SubmitEvent) => { e.preventDefault(); void demander(saisie); };

  return (
    <div data-pret={pret} className="flex flex-col gap-5">
      {echanges.length === 0 && (
        <ul className="grid gap-2 sm:grid-cols-2" aria-label="Exemples de questions">
          {EXEMPLES.map((q) => <li key={q}><button type="button" disabled={!pret} onClick={() => void demander(q)} className={`${bouton} size-full`}>{q}</button></li>)}
        </ul>
      )}
      <div role="log" aria-label="Conversation" aria-busy={occupe} className="flex flex-col gap-4 empty:hidden">
        {echanges.map(({ question, reponse: r, avis }, i) => (
          <div key={i} className="contents">
            <p className="max-w-[85%] self-end rounded-ui bg-primary px-5 py-3 text-on-primary wrap-anywhere"><span className="sr-only">Vous : </span>{question}</p>
            {r && (
              <div className="w-full max-w-prose space-y-3 rounded-ui bg-surface p-5 wrap-anywhere">
                <span className="sr-only">Assistant : </span>
                {r.texte.map((t, j) => <p key={j}>{t}</p>)}
                {r.liens.length > 0 && (
                  <ul className="space-y-2.5">
                    {r.liens.map((l) => (
                      <li key={l.url}>
                        {idVideo(l.url)
                          ? <button type="button" data-lire={idVideo(l.url)} data-titre={l.titre} className="cursor-pointer text-left font-semibold text-primary underline underline-offset-2">{l.titre}<span className="sr-only"> (lire la vidéo)</span></button>
                          : <a href={l.url} rel="noopener" className="font-semibold text-primary underline underline-offset-2">{l.titre}</a>}
                        {l.note && <span className="block text-sm text-muted">{l.url.startsWith('https://www.youtube') && 'YouTube. '}{l.note}</span>}
                      </li>
                    ))}
                  </ul>
                )}
                {r.atelier && <Pieces {...r.atelier} />}
                {r.boutons.length > 0 && i === echanges.length - 1 && (
                  <div className="flex flex-wrap gap-2">
                    {r.boutons.map((b) => <button key={b.texte} type="button" disabled={occupe} onClick={() => void demander(b.texte, b)} className={bouton}>{b.texte}</button>)}
                  </div>
                )}
                {r.type === 'reponse' && r.id && r.contexte.slug && (avis === undefined ? (
                  <div role="group" aria-label="Votre avis" className="flex flex-wrap items-center gap-2 border-t border-line pt-3 text-sm">
                    <span className="text-muted">Cette réponse vous a aidé ?</span>
                    {[true, false].map((u) => <button key={String(u)} type="button" onClick={() => noter(i, u)} className={`${bouton} min-w-14`}>{u ? 'Oui' : 'Non'}</button>)}
                  </div>
                ) : <p className="border-t border-line pt-3 text-sm text-muted">Merci, l’assistant en tient compte.</p>)}
              </div>
            )}
          </div>
        ))}
      </div>
      {erreur && <p role="alert" className="font-semibold text-danger">{erreur}</p>}
      <form onSubmit={envoyer} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Votre question</span>
          <input ref={champ} value={saisie} maxLength={300} enterKeyHint="send" autoComplete="off" placeholder="Votre voiture et ce que vous cherchez" onChange={(e) => setSaisie(e.target.value)}
            className="h-13 w-full rounded-full border-2 border-control bg-surface px-5 text-base text-ink placeholder:text-muted" />
        </label>
        <button type="submit" disabled={!pret || occupe || !saisie.trim()} className="h-13 cursor-pointer rounded-full bg-primary px-7 text-lg font-semibold text-on-primary disabled:cursor-not-allowed disabled:bg-line disabled:text-ink">Envoyer</button>
      </form>
    </div>
  );
}
