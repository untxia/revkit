/**
 * Range dans photos_choisies.json une photo de Wikimedia Commons pour des voitures choisies à la main. Une seule demande par paquet de 50.
 * Lancement : node scripts/catalogue/photos_nouvelles.mjs liste.txt   (une ligne par voiture : fiche|nom du fichier Commons)
 */
import fs from 'node:fs';
const F = 'scripts/catalogue/photos_choisies.json', choisies = JSON.parse(fs.readFileSync(F));
const liste = fs.readFileSync(process.argv[2], 'utf8').split('\n').filter((l) => l.includes('|')).map((l) => l.trim().split('|'));
const texte = (s = '') => s.replace(/<style[\s\S]*?<\/style>|<[^>]+>/g, ' ').replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim();
for (let i = 0; i < liste.length; i += 50) {
  const lot = liste.slice(i, i + 50);
  const r = await fetch('https://commons.wikimedia.org/w/api.php', { method: 'POST', headers: { 'user-agent': 'vehicle-catalogue-script/1.0' }, body: new URLSearchParams({ format: 'json', formatversion: 2, action: 'query', redirects: 1, titles: lot.map((l) => `File:${l[1]}`).join('|'), prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: 960, iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl|Attribution' }) });
  const { query: q } = await r.json(), de = new Map([...(q.normalized ?? []), ...(q.redirects ?? [])].map((x) => [x.from, x.to]));
  for (const [slug, nom] of lot) {
    let t = `File:${nom}`; for (let k = 0; k < 3 && de.has(t); k++) t = de.get(t);
    const p = q.pages.find((x) => x.title === t)?.imageinfo?.[0], x = p?.extmetadata, auteur = texte(x?.Attribution?.value || x?.Artist?.value), licence = x?.LicenseShortName?.value?.trim(), lien = x?.LicenseUrl?.value;
    if (!p?.thumburl || !auteur || !/^(CC|Public domain)/i.test(licence ?? '')) { console.log('sans photo utilisable :', slug, nom); continue; }
    choisies[slug] = { src: p.thumburl.split('?')[0].replace('//thumb.', '//upload.'), largeur: p.thumbwidth, hauteur: p.thumbheight, page: p.descriptionurl, auteur: auteur.length > 80 ? `${auteur.slice(0, 77).trimEnd()}…` : auteur, licence, ...(lien && { lienLicence: lien.replace('http://', 'https://') }) };
  }
}
fs.writeFileSync(F, JSON.stringify(choisies, null, 2) + '\n');
