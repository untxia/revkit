import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, envField } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import node from '@astrojs/node';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { AstroPWAIntegration as pwa } from '@vite-pwa/astro';
import { couleur } from './src/lib/theme';

const theme = readFileSync(new URL('./src/styles/theme.css', import.meta.url), 'utf8');

// Vercel donne l'adresse du site ; PUBLIC_SITE_URL l'emporte (nom de domaine).
const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = process.env.PUBLIC_SITE_URL || (vercelUrl ? `https://${vercelUrl}` : undefined);

// La loi demande ces coordonnées sur un site public : mieux vaut un échec qu'une mise en ligne incomplète.
const absentes = ['EDITEUR_CONTACT', 'EDITEUR_ADRESSE', 'EDITEUR_TELEPHONE'].filter((nom) => !process.env[nom]?.trim());
if (process.env.VERCEL_ENV === 'production' && absentes.length)
  throw new Error(`Mentions légales incomplètes, variables à ajouter chez l’hébergeur : ${absentes.join(', ')}.`);

// Essai d'hébergement : HEBERGEUR=cloudflare. L'adaptateur range alors les pages dans son propre dossier.
const cloudflareActif = process.env.HEBERGEUR === 'cloudflare';
const pagesCloudflare = fileURLToPath(new URL('./.cloudflare/output/v1/workers/default/assets/', import.meta.url));

export default defineConfig({
  site,
  // Seuls les scripts et styles du site s'exécutent. Astro calcule leurs empreintes à la construction.
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data: https://upload.wikimedia.org",
        "font-src 'self' data:",
        'frame-src https://www.youtube-nocookie.com',
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ],
    },
  },
  // Chaque page est statique (`prerender = true`) ; seul /api tourne sur le serveur.
  // Avec `output: 'static'` et un adaptateur, le mode hors ligne serait écrit au mauvais endroit.
  output: 'server',
  ...(cloudflareActif && { build: { client: pagesCloudflare } }),
  adapter: cloudflareActif ? cloudflare({ prerenderEnvironment: 'node', imageService: 'passthrough' }) : process.env.VERCEL ? vercel() : node({ mode: 'standalone', bodySizeLimit: 16 * 1024 }),
  env: {
    schema: {
      DOSSIER_DONNEES: envField.string({ context: 'server', access: 'secret', default: './donnees/assistant' }),
      DATABASE_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      CLE_SUIVI: envField.string({ context: 'server', access: 'secret', optional: true, min: 12 }),
      CRON_SECRET: envField.string({ context: 'server', access: 'secret', optional: true, min: 16 }),
      EDITEUR_CONTACT: envField.string({ context: 'server', access: 'public', optional: true }),
      EDITEUR_ADRESSE: envField.string({ context: 'server', access: 'secret', optional: true }),
      EDITEUR_TELEPHONE: envField.string({ context: 'server', access: 'secret', optional: true }),
      YOUTUBE_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
  integrations: [
    react(),
    ...(site ? [sitemap({ filter: (page) => !/\/(suivi|hors-ligne|404)\/?$/.test(page) })] : []),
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
        // La page 404 répond avec un statut 404, ce qui ferait échouer l'installation hors ligne.
        globIgnores: ['voitures/**', 'marques/**', 'suivi/**', '404.html'],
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
  // PGlite charge ses propres fichiers : il ne doit pas être regroupé avec le reste.
  vite: { plugins: [tailwindcss()], ssr: { external: ['@electric-sql/pglite'] } },
});
