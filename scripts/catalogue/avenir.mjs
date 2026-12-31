/** Rafraîchit la copie de secours des futures sorties, affichée si la mise à jour en direct ne répond pas. Lancement : node scripts/catalogue/avenir.mjs */
import fs from 'node:fs';
import { chercherAVenir } from '../../src/lib/avenir.ts';

const d = await chercherAVenir();
fs.writeFileSync('src/a-venir.json', JSON.stringify(d, null, 1) + '\n');
console.log(d.voitures.length, 'voitures,', d.annonces.length, 'annonces');
