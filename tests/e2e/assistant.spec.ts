import { expect, test } from '@playwright/test';

test('question, suite de conversation, avis', async ({ page }) => {
  await page.goto('/#contenu');
  await page.getByRole('link', { name: 'Assistant' }).click();
  await page.getByRole('button', { name: 'Vidange Clio 5 TCe 100' }).click();
  const fil = page.getByRole('log');
  // La toute première question crée la mémoire de l'assistant : 4 à 5 s, une seule fois par dossier de données.
  await expect(fil.getByRole('link', { name: /Fiche Renault Clio/ })).toHaveAttribute('href', '/modeles/renault-clio-5', { timeout: 15000 });
  await expect(page.getByLabel('Votre question')).toBeFocused();
  await page.route(/youtube/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
  await fil.getByRole('button', { name: /lire la vidéo/ }).first().click();
  await expect(page.getByRole('dialog').locator('iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed/);
  await expect(page.getByRole('link', { name: 'Aller sur YouTube' })).toHaveAttribute('href', /youtube\.com\/watch/);
  await page.getByRole('button', { name: 'Fermer' }).click();
  await expect(fil.getByRole('button', { name: /lire la vidéo/ }).first()).toBeFocused();
  await expect(fil.getByRole('link', { name: /Google Shopping : Filtre à huile/ })).toHaveAttribute('href', /Renault\+Clio\+V/);
  const avis = page.waitForResponse('**/api/avis');
  await fil.getByRole('button', { name: 'Oui' }).click();
  expect((await avis).ok()).toBe(true);
  await expect(fil).toContainText('en tient compte');
  await page.getByLabel('Votre question').fill('et le coffre ?');
  await page.keyboard.press('Enter');
  await expect(fil).toContainText('391 litres');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('un mot inconnu est proposé, retenu pour vérification, puis visible dans le suivi', async ({ page }, info) => {
  const mot = `patin${info.project.name}`;
  // La même personne trois fois ne suffit pas à l'apprendre à tout le monde.
  for (let i = 0; i < 3; i++) {
    await page.goto('/assistant');
    await expect(page.locator('[data-pret=true]')).toBeVisible();
    await page.getByLabel('Votre question').fill(`${mot} clio 5`);
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Plaquettes et disques de frein' }).click();
    await expect(page.getByRole('log')).toContainText('professionnel');
  }
  await page.goto('/suivi');
  await page.getByLabel(/mot de passe/i).fill('mot-de-passe-de-test');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('listitem').filter({ hasText: `« ${mot} » veut dire` })).toContainText('1 sur 3 confirmations');
});

test('une voiture sans vidéo mène à sa fiche', async ({ page }) => {
  await page.goto('/assistant');
  await page.getByRole('button', { name: 'Pneus Peugeot 308 II' }).click();
  await page.getByRole('log').getByRole('link', { name: 'Peugeot 308 II' }).click();
  await expect(page).toHaveURL('/voitures/peugeot-308-ii');
  await expect(page.getByRole('link', { name: 'Assistant' })).toBeVisible();
});

test('une panne rend la question à la personne', async ({ page }) => {
  await page.route('**/api/assistant', (r) => r.fulfill({ status: 500, json: { erreur: 'L’assistant ne répond pas.' } }));
  await page.goto('/assistant');
  await expect(page.locator('[data-pret=true]')).toBeVisible();
  await page.getByLabel('Votre question').fill('Une panne ?');
  await page.getByRole('button', { name: 'Envoyer' }).click();
  await expect(page.getByRole('alert')).toContainText('ne répond pas');
  await expect(page.getByLabel('Votre question')).toHaveValue('Une panne ?');
});

test('le serveur refuse les demandes mal formées et le suivi sans mot de passe', async ({ request }) => {
  expect((await request.post('/api/assistant', { data: { messages: [] } })).status()).toBe(400);
  expect((await request.post('/api/assistant', { headers: { 'Content-Type': 'text/plain' }, data: '{}' })).status()).not.toBe(200);
  expect((await request.get('/api/menage')).status()).toBe(401);
  expect((await request.post('/api/suivi', { data: { cle: 'faux' } })).status()).not.toBe(200);
  expect((await request.post('/api/avis', { data: { id: 'x'.repeat(50_000) } })).ok()).toBe(false);
});
