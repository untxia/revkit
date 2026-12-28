// Fabrique les icônes de l'application avec les couleurs de theme.css.
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
const css = readFileSync('src/styles/theme.css', 'utf8');
const c = (n) => css.match(new RegExp(`--rk-${n}:\\s*(#[0-9a-fA-F]{6})`))[1];
const trous = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2;
  return `<circle cx="${(256 + 122 * Math.cos(a)).toFixed(1)}" cy="${(256 + 122 * Math.sin(a)).toFixed(1)}" r="10" fill="${c('band')}"/>`;
}).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${c('band')}"/><circle cx="256" cy="256" r="160" fill="#fff"/>${trous}<circle cx="256" cy="256" r="82" fill="${c('band')}"/><path d="M256 256m125-125a177 177 0 0 1 51 142l-92-8a85 85 0 0 0-24-68z" fill="${c('accent')}"/></svg>`;
writeFileSync('public/icone.svg', svg);
for (const t of [192, 512]) await sharp(Buffer.from(svg)).resize(t).png().toFile(`public/icone-${t}.png`);
console.log('Icônes créées dans public/');
