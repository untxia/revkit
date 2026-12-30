import { expect, test, type Page } from '@playwright/test';

const zone = (page: Page, nom: string) => page.locator('#zones').getByRole('button', { name: nom, exact: true });
const video = (page: Page, nom: RegExp) => page.locator('#videos').getByRole('button', { name: nom });
const sceneChargee = (page: Page) => expect(page.locator('#scene')).toHaveAttribute('data-pret', '', { timeout: 15000 });

test('de la phrase à la voiture, filtrée par moteur et par zone', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByLabel('Marque')).toHaveValue('Renault');
  await page.getByLabel('Année').selectOption('2020');
  await page.getByLabel('Motorisation').selectOption('tce-100');
  await page.getByRole('button', { name: 'Voir ma voiture' }).click();
  await expect(page).toHaveURL(/renault-clio-5\?annee=2020&moteur=tce-100/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Clio V');
  await expect(page.locator('#sous-titre')).toContainText('2020, 1.0 TCe 100');
  await expect(video(page, /Essai Renault Clio 5/)).toBeVisible();

  await zone(page, 'Moteur').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Moteur');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 138, 76)');
  await expect(video(page, /Vidange huile moteur/)).toBeVisible();
  await expect(video(page, /Filtre à gasoil/)).toBeHidden();
  await expect(video(page, /Essai Renault Clio 5/)).toBeHidden();
  await page.locator('#moteur').selectOption('dci-85');
  await expect(video(page, /Filtre à gasoil/)).toBeVisible();
  await expect(page).toHaveURL(/moteur=dci-85&zone=moteur/);
});

test('une voiture du catalogue : photo, moteur choisi, et un lien YouTube si aucune vidéo n’est trouvée', async ({ page }) => {
  await page.route(/upload\.wikimedia\.org/, (r) => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="6"/>' }));
  await page.goto('/');
  await page.getByLabel('Marque').selectOption('Peugeot');
  await page.getByLabel('Modèle').selectOption({ label: '308 II' });
  await page.getByLabel('Année').selectOption('2015');
  await page.getByLabel('Motorisation').selectOption({ index: 1 });
  const moteur = await page.getByLabel('Motorisation').locator('option:checked').textContent();
  await page.getByRole('button', { name: 'Voir ma voiture' }).click();
  await expect(page).toHaveURL(/\/voitures\/peugeot-308-ii\?annee=2015&moteur=/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('308 II');
  await expect(page.locator('#sous-titre')).toHaveText(`2015, ${moteur}`);
  await expect(page.getByRole('img', { name: /Peugeot 308 II/ })).toBeVisible();
  await expect(page.getByText('Wikimedia Commons')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Vidéos' })).toBeVisible();
  await page.getByRole('button', { name: 'Freins' }).click();
  await expect(page.locator('#etat')).toContainText('pas de vidéo sûre');
  await expect(page.getByRole('link', { name: /Chercher sur YouTube/ })).toHaveAttribute('href', /youtube\.com\/results\?search_query=Peugeot%20308%20II%202015/);
});

test('une voiture du catalogue : vidéos trouvées, lues dans la fiche', async ({ page }) => {
  const appels: string[] = [];
  await page.route(/youtube|ytimg/, (r) => { appels.push(r.request().url()); return r.fulfill({ body: 'ok', contentType: 'text/html' }); });
  await page.route('**/api/videos', (r) => {
    expect(r.request().postDataJSON()).toEqual({ voiture: 'peugeot-308-ii', sujet: 'freins' });
    return r.fulfill({ json: { videos: [{ id: 'aaaaaaaaaaa', titre: 'Plaquettes <b>308 II</b>', chaine: 'Garage' }, { id: 'bbbbbbbbbbb', titre: 'Disques 308 II', chaine: '' }] } });
  });
  await page.goto('/voitures/peugeot-308-ii');
  await page.getByRole('button', { name: 'Freins' }).click();
  await expect(page.locator('#etat')).toHaveText('Freins : 2 vidéos');
  await expect(page.getByText('confiez-la à un professionnel')).toBeVisible();
  expect(appels).toEqual([]);
  await page.getByRole('button', { name: /Plaquettes <b>308 II/ }).click();
  await expect(page.locator('iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/aaaaaaaaaaa/);
  await page.getByRole('button', { name: /Disques 308 II/ }).click();
  await expect(page.locator('iframe')).toHaveCount(1);
});

test('la recherche de vidéos refuse une voiture ou un sujet inconnus', async ({ request }) => {
  const demander = (data: object) => request.post('/api/videos', { data }).then((r) => r.status());
  expect(await demander({ voiture: 'inconnue', sujet: 'freins' })).toBe(404);
  expect(await demander({ voiture: 'peugeot-308-ii', sujet: 'x' })).toBe(400);
});

test('une panne de la recherche laisse le lien YouTube', async ({ page }) => {
  await page.route('**/api/videos', (r) => r.fulfill({ status: 503, json: {} }));
  await page.goto('/voitures/peugeot-308-ii');
  await page.getByRole('button', { name: 'Vidange' }).click();
  await expect(page.locator('#etat')).toContainText('ne répond pas');
  await expect(page.getByRole('link', { name: /Chercher sur YouTube/ })).toHaveAttribute('href', /search_query=Peugeot%20308%20II%20tuto%20vidange/);
});

test('une marque impossible à charger le dit, sans casser la phrase', async ({ page }) => {
  await page.route('**/catalogue/peugeot.json', (r) => r.fulfill({ status: 500 }));
  await page.goto('/');
  await page.getByLabel('Marque').selectOption('Peugeot');
  await expect(page.getByText('Impossible de charger cette marque')).toBeVisible();
  await expect(page.getByLabel('Marque')).toHaveValue('Renault');
});

test('toucher la voiture ouvre une zone, toucher à côté revient à la vue entière', async ({ page }) => {
  await page.goto('/modeles/renault-clio-5');
  await sceneChargee(page);
  await page.waitForTimeout(1500); // fin du mouvement de caméra
  await page.locator('[data-point][data-zone=freins]').click();
  await expect(zone(page, 'Freins')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#scene canvas').click({ position: { x: 8, y: 200 } });
  await expect(zone(page, 'Tout voir')).toHaveAttribute('aria-pressed', 'true');
});

test('un lien direct ouvre la bonne zone, une zone sans vidéo le dit', async ({ page }) => {
  await page.goto('/modeles/volkswagen-golf-8?annee=1990&moteur=inconnu&zone=batterie');
  await expect(zone(page, 'Batterie')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#moteur option')).toHaveCount(11);
  await expect(page.locator('#moteur')).toHaveValue('');
  await expect(page.getByText('Pas encore de vidéo pour ce choix.')).toBeVisible();
});

test('YouTube n’est contacté qu’après un clic, une seule vidéo à la fois', async ({ page }) => {
  const appels: string[] = [];
  await page.route(/youtube|ytimg/, (r) => { appels.push(r.request().url()); return r.fulfill({ body: 'ok', contentType: 'text/html' }); });
  await page.goto('/modeles/peugeot-208-2');
  await sceneChargee(page);
  await page.waitForLoadState('networkidle');
  expect(appels).toEqual([]);
  await video(page, /mieux qu’une Clio 5/).click();
  await expect(page.locator('iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/c2ONWcO01eA/);
  await video(page, /Premier test de la e-208/).click();
  await expect(page.locator('iframe')).toHaveCount(1);
  await zone(page, 'Freins').click();
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('sans 3D, les vidéos restent utilisables', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto('/modeles/dacia-sandero-3');
  await expect(page.locator('#panne')).toBeVisible({ timeout: 15000 });
  await zone(page, 'Clim').click();
  await expect(video(page, /filtre habitacle/)).toBeVisible();
});

test('pas de débordement horizontal ni d’erreur', async ({ page }) => {
  const erreurs: string[] = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  page.on('console', (m) => { if (/Content.Security.Policy/i.test(m.text())) erreurs.push(m.text()); });
  for (const u of ['/', '/modeles', '/modeles/renault-clio-5', '/marques/peugeot', '/voitures/peugeot-308-ii', '/assistant', '/mentions-legales', '/confidentialite']) {
    await page.goto(u);
    // Largeur de l'écran, pas innerWidth : un mobile dézoome quand la page déborde.
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  }
  expect(erreurs).toEqual([]);
});

test('les fiches et la 3D s’ouvrent hors ligne', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 15000 }).toBe(true);
  await context.setOffline(true);
  await page.goto('/modeles/dacia-sandero-3?annee=2021&moteur=tce-90&zone=freins');
  await expect(page.locator('#sous-titre')).toHaveText('Dacia Sandero III');
  await sceneChargee(page);
  await page.goto('/inconnu');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vous êtes hors ligne');
});

test('l’adresse et le téléphone n’apparaissent qu’au clic', async ({ page, request }) => {
  for (const u of ['/mentions-legales', '/confidentialite']) expect(await (await request.get(u)).text()).not.toContain('rue de l’Essai');
  expect((await request.get('/api/coordonnees')).headers()['x-robots-tag']).toContain('noindex');
  await page.goto('/mentions-legales');
  await page.getByRole('link', { name: 'Afficher les coordonnées' }).click();
  await expect(page.getByText('1 rue de l’Essai, 00000 Essai')).toBeVisible();
  await expect(page.getByText('00 00 00 00 00')).toBeVisible();
  await expect(page).toHaveURL(/mentions-legales/);
});
