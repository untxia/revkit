import { expect, test } from '@playwright/test';

test('de la recherche à la fiche filtrée', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox', { name: /^Marque/ }).selectOption('Renault');
  await page.getByRole('combobox', { name: /^Année/ }).selectOption('2020');
  await page.getByRole('combobox', { name: /^Motorisation/ }).selectOption('tce-100');
  await page.getByRole('button', { name: 'Voir la fiche' }).click();
  await expect(page).toHaveURL(/renault-clio-5\?annee=2020&moteur=tce-100/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Clio V, phase 1');
  await expect(page.getByRole('radio', { name: /TCe 100 Essence/ })).toBeChecked();
  await expect(page.getByRole('heading', { name: /Vidange huile moteur/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Filtre à gasoil/ })).toBeHidden();
  await page.getByRole('radio', { name: /Blue dCi 85/ }).check();
  await expect(page.getByRole('heading', { name: /Filtre à gasoil/ })).toBeVisible();
  await expect(page).toHaveURL(/moteur=dci-85/);
});

test('YouTube n’est contacté qu’après un clic', async ({ page }) => {
  const appels: string[] = [];
  await page.route(/youtube|ytimg/, (r) => { appels.push(r.request().url()); return r.fulfill({ body: 'ok', contentType: 'text/html' }); });
  await page.goto('/modeles/peugeot-208-2');
  await page.waitForLoadState('networkidle');
  expect(appels).toEqual([]);
  await page.getByRole('button', { name: /mieux qu’une Clio 5/ }).click();
  await expect(page.locator('iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/c2ONWcO01eA/);
  await expect.poll(() => appels.length).toBeGreaterThan(0);
});

test('un lien avec une année ou un moteur invalide affiche tout', async ({ page }) => {
  await page.goto('/modeles/volkswagen-golf-8?annee=1990&moteur=inconnu');
  await expect(page.getByRole('radio', { name: 'Tous les moteurs' })).toBeChecked();
  await expect(page.getByRole('radio')).toHaveCount(11);
  await expect(page.locator('[data-vide]:visible')).toHaveCount(1);
});

test('pas de débordement horizontal ni d’erreur', async ({ page }) => {
  const erreurs: string[] = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  for (const u of ['/', '/modeles', '/modeles/renault-clio-5']) {
    await page.goto(u);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  expect(erreurs).toEqual([]);
});

test('la scène 3D remplace le dessin', async ({ page }) => {
  await page.goto('/');
  await page.locator('#disque').scrollIntoViewIfNeeded();
  await expect(page.locator('#disque canvas')).toBeVisible({ timeout: 15000 });
});

test('les fiches s’ouvrent hors ligne', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 15000 }).toBe(true);
  await context.setOffline(true);
  await page.goto('/modeles/dacia-sandero-3?annee=2021&moteur=tce-90');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sandero III');
  await page.goto('/inconnu');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vous êtes hors ligne');
});
