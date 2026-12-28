// Fabrique les icônes de l'application avec les couleurs de theme.css.
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
const css = readFileSync('src/styles/theme.css', 'utf8');
const c = (n) => css.match(new RegExp(`--rk-${n}:\\s*(#[0-9a-fA-F]{6})`))[1];
const roue = (x) => `<circle cx="${x}" cy="308" r="37" fill="${c('ink')}" stroke="${c('surface')}" stroke-width="16"/>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${c('ink')}"/><path d="M98 306v-58c0-14 8-22 22-25l22-54c6-14 16-21 32-21h92c14 0 24 4 34 14l56 58 40 8c14 3 20 12 20 26v52z" fill="none" stroke="${c('surface')}" stroke-width="16" stroke-linejoin="round"/>${roue(172)}${roue(342)}<circle cx="352" cy="244" r="20" fill="${c('accent')}"/></svg>`;
writeFileSync('public/icone.svg', svg);
for (const t of [192, 512]) await sharp(Buffer.from(svg)).resize(t).png().toFile(`public/icone-${t}.png`);
console.log('Icônes créées dans public/');
