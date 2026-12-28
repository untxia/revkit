// Vérifie que chaque vidéo existe encore et peut être intégrée (erreur 401 : intégration refusée par son auteur). À lancer de temps en temps.
import { readdirSync, readFileSync } from 'node:fs';
const dossier = 'src/content/modeles/';
const videos = readdirSync(dossier).flatMap((f) => JSON.parse(readFileSync(dossier + f, 'utf8')).videos.map((v) => ({ f, ...v })));
const resultats = await Promise.all(videos.map(async (v) => {
  const url = `https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${v.youtube}`;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
    return { ...v, ok: r.ok, info: r.ok ? await r.json().then((j) => `${j.title} (${j.author_name})`) : `erreur ${r.status}` };
  } catch (e) { return { ...v, ok: false, info: e.cause?.message ?? e.message }; }
}));
for (const r of resultats) console.log(`${r.ok ? 'OK ' : 'KO '} ${r.f} ${r.youtube} ${r.info}`);
const ko = resultats.filter((r) => !r.ok).length;
console.log(`${resultats.length - ko} sur ${resultats.length} vidéos disponibles`);
process.exitCode = ko ? 1 : 0;
