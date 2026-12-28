import { expect, test } from '@playwright/test';

test('une question, un outil, une réponse avec des liens sûrs', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Assistant' }).click();
  await page.getByRole('button', { name: /vidange d’une Clio 5/ }).click();
  const fil = page.getByRole('log');
  await expect(fil.getByRole('link', { name: 'Clio V' })).toHaveAttribute('href', '/modeles/renault-clio-5');
  await expect(fil.getByRole('link', { name: 'Vidange' })).toBeVisible();
  await expect(fil).toContainText('Lien inventé');
  await expect(fil.getByRole('link', { name: 'Lien inventé' })).toHaveCount(0);
  await expect(page.getByLabel('Votre question')).toBeFocused();
  // Deuxième tour : la conversation repart avec son historique.
  await page.getByLabel('Votre question').fill('Et pour le filtre ?');
  await page.keyboard.press('Enter');
  await expect(fil.getByRole('link', { name: 'Clio V' })).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('une panne rend la question à la personne', async ({ page }) => {
  await page.goto('/assistant');
  await expect(page.locator('[data-pret=true]')).toBeVisible();
  await page.getByLabel('Votre question').fill('Une panne ?');
  await page.getByRole('button', { name: 'Envoyer' }).click();
  await expect(page.getByRole('alert')).toContainText('ne répond pas');
  await expect(page.getByLabel('Votre question')).toHaveValue('Une panne ?');
});

test('le serveur refuse les demandes mal formées', async ({ request }) => {
  expect((await request.post('/api/assistant', { data: { messages: [] } })).status()).toBe(400);
  expect((await request.post('/api/assistant', { headers: { 'Content-Type': 'text/plain' }, data: '{}' })).status()).not.toBe(200);
});
