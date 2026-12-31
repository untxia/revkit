import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  use: {
    baseURL: 'http://localhost:4321',
    // Facultatif : utiliser un Chromium déjà installé.
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  projects: [
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    { name: 'ordinateur', use: { ...devices['Desktop Chrome'] } },
  ],
  // Teste la version construite : lancer npm run build avant.
  webServer: {
    command: 'npm run preview -- --ignore-lock', url: 'http://localhost:4321', reuseExistingServer: true,
    // Mémoire neuve à chaque lancement, et rien ne sort sur internet.
    env: { DOSSIER_DONNEES: mkdtempSync(join(tmpdir(), 'revkit-')), DATABASE_URL: '', YOUTUBE_API_KEY: '', CLE_SUIVI: 'mot-de-passe-de-test', EDITEUR_ADRESSE: '1 rue de l’Essai, 00000 Essai', EDITEUR_TELEPHONE: '00 00 00 00 00' },
  },
});
