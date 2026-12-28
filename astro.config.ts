import { readFileSync } from 'node:fs';
import { defineConfig, envField } from 'astro/config';
import node from '@astrojs/node';
import vercel from '@astrojs/vercel';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { AstroPWAIntegration as pwa } from '@vite-pwa/astro';
import { couleur } from './src/lib/theme';

const theme = readFileSync(new URL('./src/styles/theme.css', import.meta.url), 'utf8');

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || undefined,
  // Chaque page est statique (`prerender = true`) ; seul /api tourne sur le serveur.
  // Avec `output: 'static'` et un adaptateur, le mode hors ligne serait écrit au mauvais endroit.
  output: 'server',
  adapter: process.env.VERCEL ? vercel({ maxDuration: 60 }) : node({ mode: 'standalone' }),
  env: {
    schema: {
      ANTHROPIC_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      YOUTUBE_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      DATABASE_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      PLAQUE_API_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
  integrations: [
    react(),
    pwa({
      registerType: 'autoUpdate',
      injectRegister: null,
      manifest: {
        id: '/',
        name: 'RevKit',
        short_name: 'RevKit',
        description: 'Fiches, essais et tutos vidéo pour votre voiture.',
        lang: 'fr',
        start_url: '/',
        display: 'standalone',
        theme_color: couleur(theme, 'band'),
        background_color: couleur(theme, 'bg'),
        icons: [
          { src: '/icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      includeManifestIcons: false,
      workbox: {
        globPatterns: ['**/*.{html,js,css,woff2,png,svg}'],
        // Three.js est lourd et décoratif : on ne le télécharge pas d'office.
        // La page 404 répond avec un statut 404, ce qui ferait échouer l'installation hors ligne.
        globIgnores: ['**/disque-3d*.js', '404.html'],
        // Une fiche s'ouvre avec ?moteur=…&annee=… : même page en cache.
        ignoreURLParametersMatching: [/^moteur$/, /^annee$/],
        navigateFallback: '/hors-ligne',
      },
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
