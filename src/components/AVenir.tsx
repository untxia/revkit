import { useEffect, useState } from 'react';
import type { AVenir as Donnees } from '../lib/avenir';

const jour = (d: string) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });

/** Affiche la copie de secours, puis la remplace par la liste du jour. */
export default function AVenir({ depart }: { depart: Donnees }) {
  const [d, setD] = useState(depart);
  useEffect(() => {
    fetch('/api/a-venir').then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then(setD).catch(() => {});
  }, []);
  const annees = [...new Set(d.voitures.map((v) => v.annee))];
  return (
    <>
      <p className="mt-3 text-lg">{d.voitures.length} voiture{d.voitures.length > 1 && 's'} annoncée{d.voitures.length > 1 && 's'}. Liste relue le {jour(d.date)}.</p>
      {annees.map((a) => (
        <section key={a ?? 'sans'} aria-labelledby={`t-${a ?? 'sans'}`}>
          <h2 id={`t-${a ?? 'sans'}`} className="mt-10 mb-2 text-3xl font-bold sm:text-4xl">{a ? `Attendues en ${a}` : 'Date pas encore annoncée'}</h2>
          <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {d.voitures.filter((v) => v.annee === a).map((v) => (
              <li key={v.lien} className="border-b border-line"><a href={v.lien} target="_blank" rel="noopener" className="flex min-h-14 items-center font-title text-xl font-semibold hover:underline">{v.nom}</a></li>
            ))}
          </ul>
        </section>
      ))}
      {d.annonces.length > 0 && (
        <section aria-labelledby="t-annonces">
          <h2 id="t-annonces" className="mt-14 mb-2 text-3xl font-bold sm:text-4xl">Dernières annonces</h2>
          <ul className="grid gap-x-10 lg:grid-cols-2">
            {d.annonces.map((x) => (
              <li key={x.lien} className="border-b border-line"><a href={x.lien} target="_blank" rel="noopener" className="group block py-3">
                <span className="block text-lg leading-snug font-semibold group-hover:underline">{x.titre}</span>
                <span className="text-sm text-muted">{x.source}, {jour(x.date)}</span>
              </a></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
