import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import type { Evenement, Message } from '../lib/assistant/agent';
import { MAX_CARACTERES, MAX_MESSAGES } from '../lib/assistant/limites';
import TexteAssistant from './TexteAssistant';

const EXEMPLES = [
  'Quelle vidéo pour la vidange d’une Clio 5 TCe 100 ?',
  'Je cherche des plaquettes de frein avant pour ma 208',
  'Où trouver le numéro de série de ma voiture ?',
];



export default function Assistant() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [connus, setConnus] = useState<Set<string>>(new Set());
  const [saisie, setSaisie] = useState('');
  const [etape, setEtape] = useState<string | null>(null);
  const [erreur, setErreur] = useState('');
  /** Dernière réponse enregistrée : son identifiant, puis l'avis donné. */
  const [avis, setAvis] = useState<{ id: string; donne: boolean } | null>(null);
  const [pret, setPret] = useState(false);
  const champ = useRef<HTMLTextAreaElement>(null);
  const occupe = etape !== null;
  const pleine = messages.length >= MAX_MESSAGES;
  useEffect(() => setPret(true), []);

  async function demander(question: string) {
    if (!question.trim() || occupe || pleine) return;
    const avant = messages;
    const envoi: Message[] = [...avant, { role: 'user', content: question.trim() }];
    let reponse = '';
    let probleme = '';
    setMessages(envoi);
    setSaisie('');
    setErreur('');
    setAvis(null);
    setEtape('Réflexion');
    try {
      const r = await fetch('/api/assistant', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: envoi }),
      });
      if (!r.ok || !r.body) throw new Error((await r.json().catch(() => null))?.erreur ?? 'L’assistant ne répond pas pour le moment.');
      const lecteur = r.body.pipeThrough(new TextDecoderStream()).getReader();
      let reste = '';
      for (;;) {
        const { done, value } = await lecteur.read();
        if (done) break;
        const lignes = (reste + value).split('\n');
        reste = lignes.pop()!;
        for (const ligne of lignes) {
          const e: Evenement = JSON.parse(ligne);
          if (e.t === 'texte') {
            reponse += e.v;
            setMessages([...envoi, { role: 'assistant', content: reponse }]);
          } else if (e.t === 'etape') setEtape(e.v);
          else if (e.t === 'liens') setConnus((c) => new Set([...c, ...e.v.map((l) => l.url)]));
          else if (e.t === 'id') setAvis({ id: e.v, donne: false });
          else probleme = e.v;
        }
      }
    } catch (e) {
      probleme = e instanceof TypeError ? 'Connexion perdue. Vérifiez votre réseau et réessayez.' : (e as Error).message;
    }
    if (probleme) {
      setErreur(probleme);
      // Sans réponse, on rend la question à la personne : la conversation doit rester en alternance.
      if (!reponse) { setMessages(avant); setSaisie(question); }
    }
    setEtape(null);
    champ.current?.focus();
  }

  const noter = (utile: boolean) => {
    if (!avis) return;
    void fetch('/api/avis', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: avis.id, utile }) }).catch(() => {});
    setAvis({ ...avis, donne: true });
  };

  const envoyer = (e: SubmitEvent) => { e.preventDefault(); void demander(saisie); };

  return (
    <div data-pret={pret} className="flex flex-col gap-5">
      {messages.length === 0 && (
        <ul className="grid gap-2 sm:grid-cols-3" aria-label="Exemples de questions">
          {EXEMPLES.map((q) => (
            <li key={q}>
              <button type="button" disabled={!pret || occupe} onClick={() => void demander(q)} className="size-full min-h-12 cursor-pointer rounded-ui border-2 border-line bg-surface p-3 text-left font-semibold hover:border-primary disabled:cursor-not-allowed">
                {q}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div role="log" aria-label="Conversation" aria-busy={occupe} className="flex flex-col gap-4 empty:hidden">
        {messages.map((m, i) => (
          <div key={i} className={m.role === 'user'
            ? 'max-w-[85%] self-end whitespace-pre-wrap rounded-ui bg-primary px-4 py-3 text-on-primary wrap-anywhere'
            : 'max-w-prose space-y-3 rounded-ui border border-line bg-surface p-4 wrap-anywhere'}>
            <span className="sr-only">{m.role === 'user' ? 'Vous : ' : 'Assistant : '}</span>
            {m.role === 'user' ? m.content : <TexteAssistant texte={m.content} connus={connus} />}
          </div>
        ))}
      </div>
      {avis && !occupe && (avis.donne ? <p role="status" className="text-sm text-muted">Merci, l’assistant en tiendra compte.</p> : (
        <div role="group" aria-label="Votre avis" className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">Cette réponse vous a aidé ?</span>
          {[true, false].map((u) => (
            <button key={String(u)} type="button" onClick={() => noter(u)} className="min-h-11 min-w-14 cursor-pointer rounded-ui border-2 border-line bg-surface px-3 font-semibold hover:border-primary">{u ? 'Oui' : 'Non'}</button>
          ))}
        </div>
      ))}
      <p role="status" className="text-muted empty:hidden">{occupe ? `${etape}…` : ''}</p>
      {erreur && <p role="alert" className="font-semibold text-danger">{erreur}</p>}
      {pleine && !occupe ? (
        <button type="button" onClick={() => { setMessages([]); setConnus(new Set()); setErreur(''); setAvis(null); }} className="h-13 cursor-pointer rounded-ui bg-accent px-5 text-lg font-bold text-on-accent">
          Commencer une nouvelle conversation
        </button>
      ) : (
        <form onSubmit={envoyer} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Votre question</span>
            <textarea
              ref={champ}
              value={saisie}
              rows={2}
              maxLength={MAX_CARACTERES}
              placeholder="Modèle, année et moteur, ou plaque"
              onChange={(e) => setSaisie(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void demander(saisie); }
              }}
              className="block w-full resize-y rounded-ui border-2 border-control bg-surface px-3 py-2.5 text-base text-ink placeholder:text-muted"
            />
          </label>
          <button type="submit" disabled={!pret || occupe || !saisie.trim()} className="h-13 cursor-pointer rounded-ui bg-accent px-6 text-lg font-bold text-on-accent disabled:cursor-not-allowed disabled:bg-line disabled:text-ink">
            Envoyer
          </button>
        </form>
      )}
    </div>
  );
}
