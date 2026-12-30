import { defineConfig } from 'cf/config';

// Essai seulement : le site est publié par Vercel. Sans base ni clé YouTube : l'assistant répond, mais n'apprend rien.
// Pour un vrai passage : déclarer les secrets (bindings.secret) et le ménage quotidien (triggers.scheduled, src/cloudflare.ts).
export default defineConfig({
  worker: {
    name: 'revkit',
    entrypoint: './src/cloudflare.ts',
    compatibilityDate: '2026-12-01',
    compatibilityFlags: ['nodejs_compat'],
  },
});
