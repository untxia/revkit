import type { ReactNode } from 'react';

/** Mise en forme minimale : gras et liens. Un lien inconnu des outils reste du simple texte. */
function enLigne(texte: string, connus: Set<string>): ReactNode[] {
  return texte.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^\s)]+\))/).map((bout, i) => {
    if (bout.startsWith('**') && bout.endsWith('**') && bout.length > 4) return <strong key={i}>{enLigne(bout.slice(2, -2), connus)}</strong>;
    const lien = bout.match(/^\[([^\]]+)\]\(([^\s)]+)\)$/);
    if (!lien) return bout;
    const [, nom, url] = lien;
    if (!connus.has(url) || !/^(https?:\/\/|\/modeles\/)/.test(url)) return nom;
    return <a key={i} href={url} rel="noopener nofollow" className="font-semibold text-primary underline underline-offset-2">{nom}</a>;
  });
}

export default function TexteAssistant({ texte, connus }: { texte: string; connus: Set<string> }) {
  const blocs: { liste: boolean; lignes: string[] }[] = [];
  for (const ligne of texte.split('\n')) {
    if (!ligne.trim()) { blocs.push({ liste: false, lignes: [] }); continue; }
    const puce = ligne.match(/^\s*[-•]\s+(.*)$/);
    const dernier = blocs.at(-1);
    const contenu = puce ? puce[1] : ligne;
    if (dernier?.lignes.length && dernier.liste === !!puce) dernier.lignes.push(contenu);
    else blocs.push({ liste: !!puce, lignes: [contenu] });
  }
  return blocs.filter((b) => b.lignes.length).map((b, i) =>
    b.liste
      ? <ul key={i} className="list-disc space-y-1.5 pl-5">{b.lignes.map((l, j) => <li key={j}>{enLigne(l, connus)}</li>)}</ul>
      : <p key={i}>{b.lignes.flatMap((l, j) => [j > 0 && <br key={`r${j}`} />, ...enLigne(l, connus)])}</p>,
  );
}
