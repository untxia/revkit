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
  webServer: [
    { command: 'node tests/e2e/faux-claude.mjs', url: 'http://localhost:4399', reuseExistingServer: true },
    {
      command: 'npm run preview -- --ignore-lock', url: 'http://localhost:4321', reuseExistingServer: true,
      // Faux serveur Claude, pas de base ni d'autre service : aucun appel payant.
      env: { ANTHROPIC_API_KEY: 'test', ANTHROPIC_BASE_URL: 'http://localhost:4399', DATABASE_URL: '', YOUTUBE_API_KEY: '', PLAQUE_API_TOKEN: '' },
    },
  ],
});
