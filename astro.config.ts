import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { AstroPWAIntegration as pwa } from '@vite-pwa/astro';
import { couleur } from './src/lib/theme';

const theme = readFileSync(new URL('./src/styles/theme.css', import.meta.url), 'utf8');

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || undefined,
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
        theme_color: couleur(theme, 'bg'),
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
        // Le catalogue complet est trop gros pour être téléchargé d'avance : gardé au fil des visites.
        globIgnores: ['voitures/**', 'marques/**'],
        // Une fiche s'ouvre avec ?moteur=…&annee=… : même page en cache.
        ignoreURLParametersMatching: [/^moteur$/, /^annee$/, /^zone$/],
        navigateFallback: null,
        runtimeCaching: [
          {
            urlPattern: ({ request, sameOrigin }) => sameOrigin && request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: { cacheName: 'pages', expiration: { maxEntries: 60 }, precacheFallback: { fallbackURL: '/hors-ligne' } },
          },
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/catalogue/'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'catalogue', expiration: { maxEntries: 80 } },
          },
        ],
      },
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
