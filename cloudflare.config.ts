import { bindings, defineConfig, triggers } from 'cf/config';

// Essai seulement : le site est publié par Vercel. Lu quand HEBERGEUR=cloudflare.
export default defineConfig({
  worker: {
    name: 'revkit',
    entrypoint: './src/cloudflare.ts',
    compatibilityDate: '2026-12-01',
    compatibilityFlags: ['nodejs_compat'],
    env: {
      DATABASE_URL: bindings.secret(),
      CLE_SUIVI: bindings.secret(),
      CRON_SECRET: bindings.secret(),
      EDITEUR_ADRESSE: bindings.secret(),
      EDITEUR_TELEPHONE: bindings.secret(),
      YOUTUBE_API_KEY: bindings.secret(),
    },
    triggers: [triggers.scheduled({ schedule: '0 4 * * *' })],
  },
});
