import { expect, test, type Page } from '@playwright/test';

const zone = (page: Page, nom: string) => page.locator('#zones').getByRole('button', { name: nom, exact: true });
const video = (page: Page, nom: RegExp) => page.locator('#videos').getByRole('button', { name: nom });
const sceneChargee = (page: Page) => expect(page.locator('#scene')).toHaveAttribute('data-pret', '', { timeout: 15000 });

test('de la phrase à la voiture, filtrée par moteur et par zone', async ({ page }) => {
  await page.goto('/#contenu');
  await expect(page.getByLabel('Marque')).toHaveValue('Renault');
  await page.getByLabel('Modèle').selectOption({ label: 'Clio V' });
  await page.getByLabel('Ce que je veux faire').selectOption('');
  await page.getByLabel('Année').selectOption('2020');
  await page.getByLabel('Motorisation').selectOption('tce-100');
  await page.getByRole('button', { name: 'Voir ma voiture' }).click();
  await expect(page).toHaveURL(/renault-clio-5\?annee=2020&moteur=tce-100/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Renault Clio V');
  await expect(page.locator('#sous-titre')).toContainText('2020, 1.0 TCe 100');
  await expect(video(page, /Essai Renault Clio 5/)).toBeVisible();

  await zone(page, 'Moteur').click();
  await expect(page.locator('#titre')).toHaveText('Moteur');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 138, 76)');
  await expect(video(page, /Vidange huile moteur/)).toBeVisible();
  await expect(video(page, /Filtre à gasoil/)).toBeHidden();
  await expect(video(page, /Essai Renault Clio 5/)).toBeHidden();
  await page.locator('#moteur').selectOption('dci-85');
  await expect(video(page, /Filtre à gasoil/)).toBeVisible();
  await expect(page).toHaveURL(/moteur=dci-85&zone=moteur/);
});

test('une voiture du catalogue : photo, moteur choisi, tâche et pièces', async ({ page }) => {
  await page.route(/upload\.wikimedia\.org/, (r) => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="6"/>' }));
  await page.goto('/#contenu');
  await page.getByLabel('Marque').selectOption('Peugeot');
  await page.getByLabel('Modèle').selectOption({ label: '308 II' });
  await page.getByLabel('Année').selectOption('2015');
  await page.getByLabel('Motorisation').selectOption({ index: 1 });
  const moteur = await page.getByLabel('Motorisation').locator('option:checked').textContent();
  await page.getByRole('button', { name: 'Voir les vidéos et les pièces' }).click();
  await expect(page).toHaveURL(/\/voitures\/peugeot-308-ii\?annee=2015&moteur=/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Peugeot 308 II');
  await expect(page.locator('#sous-titre')).toHaveText(`2015, ${moteur}`);
  await expect(page.getByRole('img', { name: /Peugeot 308 II, photo réelle/ })).toBeVisible();
  await expect(page.getByText('Wikimedia Commons').first()).toBeVisible();
  await page.getByLabel('Ce que vous voulez faire').fill('je voudrais changer les plaquettes');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Changer les freins' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Plus de vidéos pour cette voiture/ })).toHaveAttribute('href', /youtube\.com\/results\?search_query=Peugeot\+308\+II\+2015/);
  await page.getByRole('button', { name: /Disques de frein/ }).click();
  const piece = page.getByRole('dialog', { name: 'Disques de frein' });
  await expect(piece.locator('dt').first()).toBeVisible();
  await expect(piece.getByRole('link', { name: /eBay : Disques de frein/ })).toHaveAttribute('href', /Peugeot\+308\+II\+2015/);
  await expect(piece).toContainText('vérifiez la pièce avec votre plaque');
  await piece.getByRole('button', { name: 'Fermer' }).click();
  await expect(piece).toBeHidden();
});

test('atelier : vidéos cherchées en direct pour un modèle qui n’en a pas, lues dans la fiche', async ({ page }) => {
  const appels: string[] = [], demandes: object[] = [];
  await page.route(/youtube|ytimg/, (r) => { appels.push(r.request().url()); return r.fulfill({ body: 'ok', contentType: 'text/html' }); });
  await page.route('**/api/miniature*', (r) => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' }));
  await page.route('**/api/videos', (r) => {
    demandes.push(r.request().postDataJSON());
    return r.fulfill({ json: { videos: [{ id: 'aaaaaaaaaaa', titre: 'Plaquettes <b>SANS</b>', chaine: 'Garage', aVerifier: true }, { id: 'bbbbbbbbbbb', titre: 'Disques', chaine: '' }] } });
  });
  // Un lien vers une tâche ne lance pas de recherche : elles sont comptées.
  await page.goto('/voitures/peugeot-1007?tache=freins');
  await expect(page.getByRole('button', { name: 'Trouver des vidéos pour mon modèle' })).toBeVisible();
  expect(demandes).toEqual([]);
  await page.getByRole('button', { name: 'Changer les freins' }).click();
  await expect(page.locator('#atelier-etat')).toHaveText('2 vidéos trouvées sur YouTube pour votre modèle.');
  await expect(page.locator('#atelier-videos li').first()).toContainText('Pour votre modèle, par Garage, génération à vérifier');
  await expect(page.locator('#atelier-videos li').nth(1)).not.toContainText('vérifier');
  await page.getByRole('button', { name: 'Faire la vidange' }).click();
  await page.getByRole('button', { name: 'Changer les freins' }).click();
  expect(demandes).toEqual([{ voiture: 'peugeot-1007', sujet: 'freins' }, { voiture: 'peugeot-1007', sujet: 'vidange' }]);
  expect(appels).toEqual([]);
  await page.getByRole('button', { name: /Plaquettes <b>SANS/ }).click();
  await expect(page.locator('#lecteur iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/aaaaaaaaaaa/);
});

test('la recherche de vidéos refuse une voiture ou un sujet inconnus', async ({ request }) => {
  const demander = (data: object) => request.post('/api/videos', { data }).then((r) => r.status());
  expect(await demander({ voiture: 'inconnue', sujet: 'freins' })).toBe(404);
  expect(await demander({ voiture: 'peugeot-308-ii', sujet: 'x' })).toBe(400);
});

test('une panne de la recherche laisse la méthode générale et le lien YouTube', async ({ page }) => {
  await page.route('**/api/videos', (r) => r.fulfill({ status: 503, json: {} }));
  await page.goto('/voitures/peugeot-1007');
  await page.getByRole('button', { name: 'Faire la vidange' }).click();
  await expect(page.locator('#atelier-etat')).toContainText('ne répond pas');
  await expect(page.locator('#atelier-videos button').first()).toContainText('Méthode générale');
  await expect(page.getByRole('link', { name: /Plus de vidéos pour cette voiture/ })).toHaveAttribute('href', /search_query=/);
});

test('fiche détaillée : moteurs à ouvrir, taille, pneus, et retour à l’accueil', async ({ page }) => {
  await page.goto('/voitures/peugeot-308-ii');
  const moteur = page.locator('#moteurs details', { hasText: '1.2 PureTech 130 ch' });
  await moteur.locator('summary').click();
  await expect(moteur).toContainText('L/100 km');
  await expect(page.locator('#sous-titre')).toHaveText('1.2 PureTech 130 ch');
  await page.locator('#moteurs details', { hasText: '1.2 VTi 82 ch' }).locator('summary').click();
  await expect(moteur).not.toHaveAttribute('open');
  await expect(page.locator('#dimensions')).toContainText('4,25 à 4,59 m');
  await page.goto('/voitures/tesla-model-y');
  await expect(page.locator('#pneus')).toContainText('255/45 R19');
  await page.getByRole('link', { name: 'Tesla', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tesla');
  await expect(page.locator('main li').first().locator('img')).toBeAttached();
  await page.getByRole('link', { name: 'Accueil' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('link', { name: 'Accueil' })).toHaveCount(0);
});

test('les boutons de tâche montrent tout leur texte', async ({ page }) => {
  await page.goto('/voitures/peugeot-308-ii');
  const coupes = await page.locator('#taches button').evaluateAll((l) => l.filter((b) => { const r = b.getBoundingClientRect(); return b.scrollWidth > b.clientWidth || b.scrollHeight > b.clientHeight || r.right > document.documentElement.clientWidth; }).length);
  expect(coupes).toBe(0);
});

test('la voiture ouverte du mur est entière, avec ou sans filtre', async ({ page }) => {
  await page.goto('/#contenu');
  const mur = page.getByRole('region', { name: 'Showroom' });
  for (const filtre of ['Toutes', 'Électrique et hybride rechargeable', 'Essence', 'Diesel', 'Sportive', 'Supercar et hypercar']) {
    await mur.getByRole('button', { name: filtre, exact: true }).click();
    await page.waitForTimeout(700); // fin de l'agrandissement
    const r = await mur.locator('li[data-ouverte=true]').evaluate((li) => {
      const a = li.getBoundingClientRect(), b = li.querySelector('img')!.getBoundingClientRect(), t = li.querySelector('.bande-texte')!.getBoundingClientRect();
      return { cote: Math.max(a.left - b.left, b.right - a.right), dessous: b.bottom - t.top, coupe: getComputedStyle(li.querySelector('img')!).objectFit };
    });
    expect(r.coupe, filtre).toBe('contain');
    expect(r.cote, filtre).toBeLessThanOrEqual(1.5);
    expect(r.dessous, filtre).toBeLessThanOrEqual(6);
  }
});

test('fiche : autonomie à recalculer, coffre 7 et 5 places, accessoires et attelage', async ({ page }) => {
  await page.goto('/voitures/peugeot-308-ii');
  await expect(page.locator('#coffre')).toContainText('420 L');
  const km = page.locator('#autonomie [data-conso]').first();
  const avant = await km.textContent();
  await page.getByLabel('Réservoir, en litres').fill('25');
  await expect(km).not.toHaveText(avant!);
  await page.getByLabel('Réservoir, en litres').fill('');
  await expect(km).toHaveText('Réservoir à préciser');
  await expect(page.locator('#attelage')).toContainText('150 à 350 €');
  await expect(page.locator('#accessoires')).not.toContainText('Hansshow');
  await page.goto('/voitures/peugeot-5008-iii');
  await expect(page.locator('#coffre')).toContainText(/7 places.*259 L.*5 places.*748 L/s);
  await page.goto('/voitures/tesla-model-y');
  await expect(page.locator('#accessoires')).toContainText('Hansshow');
  await expect(page.locator('#autonomie')).toContainText('525 à 622 km');
  await expect(page.locator('#calcul-autonomie')).toHaveCount(0);
});

test('haut de fiche : nom géant derrière la voiture découpée, chiffres et photos', async ({ page }) => {
  await page.goto('/voitures/alpine-a290');
  const voiture = page.getByRole('img', { name: 'Alpine A290, photo réelle' });
  await expect(voiture).toBeVisible();
  await expect(page.locator('#entete h1')).toHaveText(/Alpine\s+A290/);
  await expect(page.locator('.sortie')).toHaveText('Sortie : 2024');
  await expect(page.locator('#entete dl')).toContainText('364 à 380 km');
  expect((await page.request.get('/masques/alpine-a290.webp')).headers()['content-type']).toContain('image/webp');
  for (const [width, height] of [[1366, 768], [390, 844]]) {
    await page.setViewportSize({ width, height });
    // Le nom est large, la voiture en cache le bas, et les lettres dépassent au-dessus du décor.
    await expect.poll(() => page.evaluate(() => {
      const r = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      const nom = r('.ligne-nom'), voiture = r('.voiture-3d svg');
      return nom.width / innerWidth > 0.75 && voiture.top > nom.top && voiture.top < nom.bottom && r('.ligne-marque').top < r('.decor').top;
    })).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await expect(page.locator('#sous-titre')).toHaveClass(/sr-only/);
  await page.goto('/voitures/alpine-a290?annee=2025');
  await expect(page.locator('#sous-titre')).not.toHaveClass(/sr-only/);
  await expect(page.locator('#sous-titre')).toHaveText('2025');
  // Chaque vue est montrée, ou renvoie vers une recherche d'images.
  await expect(page.locator('#photos li')).toHaveCount(6);
  await page.getByRole('button', { name: 'Agrandir : Intérieur' }).click();
  await expect(page.getByRole('dialog', { name: 'Photo agrandie' })).toBeVisible();
  await page.getByRole('button', { name: 'Fermer' }).click();
  await expect(page.getByRole('dialog', { name: 'Photo agrandie' })).toBeHidden();
});

test('atelier : vidéos choisies, tâche inconnue, voiture électrique', async ({ page }) => {
  await page.goto('/modeles/renault-clio-5?tache=freins');
  await expect(page.locator('#atelier-videos button').first()).toContainText('Pour votre modèle');
  await page.getByLabel('Ce que vous voulez faire').fill('tarte aux pommes');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('link', { name: 'Demander à l’assistant' })).toBeVisible();
  await expect(page.locator('#atelier-resultat')).toBeHidden();
  await page.goto('/voitures/tesla-model-y');
  await expect(page.locator('#taches').getByRole('button', { name: 'Faire la vidange' })).toHaveCount(0);
  await page.getByLabel('Ce que vous voulez faire').fill('vidange');
  await page.keyboard.press('Enter');
  await expect(page.locator('#atelier-message')).toContainText('électrique');
});

test('showroom : agrandir au survol ou au doigt, ouvrir au clic', async ({ page, isMobile }) => {
  await page.route(/upload\.wikimedia\.org/, (r) => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="6"/>' }));
  await page.goto('/#contenu');
  const mur = page.getByRole('region', { name: 'Showroom' });
  const bande = (nom: string) => mur.getByRole('listitem').filter({ has: page.getByRole('link', { name: nom }) });
  await expect(bande('Renault 5 électrique')).toHaveAttribute('data-ouverte', 'true');
  await expect(page.getByLabel('Modèle')).toBeEnabled();
  if (isMobile) await mur.getByRole('list').evaluate((ul) => ul.scrollTo({ left: (ul.children[2] as HTMLElement).offsetLeft }));
  else await bande('Tesla Model Y').hover();
  await expect(bande('Tesla Model Y')).toHaveAttribute('data-ouverte', 'true');
  await expect(bande('Renault 5 électrique')).toHaveAttribute('data-ouverte', 'false');
  await expect(page.getByLabel('Marque')).toHaveValue('Renault'); // parcourir ne change pas la phrase
  await bande('Tesla Model Y').getByRole('link').click();
  await expect(page).toHaveURL('/voitures/tesla-model-y');
});

test('showroom : filtres, et voiture de la phrase ajoutée au mur', async ({ page }) => {
  await page.route(/upload\.wikimedia\.org/, (r) => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="6"/>' }));
  await page.goto('/#contenu');
  const mur = page.getByRole('region', { name: 'Showroom' });
  const bande = (nom: string) => mur.getByRole('listitem').filter({ has: page.getByRole('link', { name: nom }) });
  await expect(page.getByLabel('Modèle')).toBeEnabled();
  await mur.getByRole('button', { name: 'Essence', exact: true }).click();
  await expect(bande('Peugeot 208 II')).toHaveAttribute('data-ouverte', 'true');
  await expect(bande('Renault Clio VI')).toHaveCount(1);
  await expect(bande('Tesla Model Y')).toHaveCount(0);
  await page.getByLabel('Modèle').selectOption({ label: 'Clio VI' });
  await page.getByLabel('Ce que je veux faire').selectOption('vidange');
  await page.getByLabel('Marque').selectOption('Tesla');
  await expect(page.getByLabel('Ce que je veux faire')).toHaveValue('freins');
  await expect(page.getByLabel('Ce que je veux faire').locator('option[value=vidange]')).toHaveCount(0);
  await page.getByLabel('Marque').selectOption('Peugeot');
  await page.getByLabel('Modèle').selectOption({ label: '308 II' });
  await expect(bande('Peugeot 308 II')).toHaveAttribute('data-ouverte', 'true');
  await expect(mur).toContainText(/Peugeot 308 II, .+, CC/);
  await page.getByRole('button', { name: 'Voir les vidéos et les pièces' }).click();
  await expect(page).toHaveURL(/peugeot-308-ii\?annee=\d+&tache=freins/);
  await expect(page.getByRole('heading', { name: 'Changer les freins' })).toBeInViewport();
});

test('barre de recherche : trouver une voiture par son nom et l’ouvrir', async ({ page }) => {
  await page.goto('/#contenu');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  const champ = page.getByRole('combobox', { name: 'Chercher une voiture' });
  const trouvees = page.getByRole('listbox', { name: 'Voitures trouvées' }).getByRole('option');
  await champ.fill('gti 205');
  await expect(trouvees.first()).toContainText('Peugeot 205 GTI');
  await champ.fill('zzzz');
  await expect(page.getByText('Aucune voiture à ce nom')).toBeVisible();
  await champ.fill('cupra raval');
  await expect(trouvees).toHaveCount(1);
  await champ.press('ArrowDown');
  await champ.press('Enter');
  await expect(page).toHaveURL('/voitures/cupra-raval');
  await expect(page.getByRole('button', { name: /Crash-test officiel/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Site officiel Cupra/ })).toHaveAttribute('href', 'https://www.cupra.com/fr-fr/');
});

test('filtre sportive, puis la page de toutes les sportives', async ({ page }) => {
  await page.goto('/#contenu');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  const mur = page.getByRole('region', { name: 'Showroom' });
  await mur.getByRole('button', { name: 'Sportive', exact: true }).click();
  await expect(mur.getByRole('link', { name: /Peugeot 205 GTI/ })).toHaveCount(1);
  await mur.getByRole('link', { name: /Toutes les sportives/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Toutes les sportives');
});

test('futures sorties : la copie de secours est remplacée par la liste du jour', async ({ page, context }) => {
  await context.route('**/api/a-venir', (r) => r.fulfill({ json: { date: '2027-01-02T08:00:00.000Z', annonces: [], voitures: [{ nom: 'Voiture Test', annee: 2031, lien: 'https://en.wikipedia.org/wiki/Test' }] } }));
  await page.goto('/a-venir');
  await expect(page.getByRole('heading', { name: 'Attendues en 2031' })).toBeVisible();
  await expect(page.getByText('1 voiture annoncée')).toBeVisible();
});

test('une marque impossible à charger le dit, sans casser la phrase', async ({ page, context }) => {
  // Sur le contexte : la copie hors ligne du site peut faire la demande à la place de la page.
  await context.route('**/catalogue/peugeot.json', (r) => r.fulfill({ status: 500 }));
  await page.goto('/#contenu');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0); // la phrase est prête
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

test('une fiche mène aux autres voitures de la marque', async ({ page }) => {
  for (const fiche of ['/voitures/tesla-model-3', '/modeles/renault-clio-5']) {
    await page.goto(fiche);
    await page.getByRole('navigation', { name: 'Dans cette fiche' }).getByRole('link', { name: /^Autres / }).click();
    const autres = page.getByRole('region', { name: /^Autres voitures / });
    await expect(autres).toBeInViewport();
    expect(await autres.locator('li > a').count()).toBeGreaterThan(3);
    await expect(autres.locator(`a[href="${fiche}"]`)).toHaveCount(0);
  }
  await page.getByRole('link', { name: /^Voir les \d+ modèles Renault$/ }).click();
  await expect(page).toHaveURL(/\/marques\/renault$/);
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
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Fermer' }).click();
  await expect(page.locator('iframe')).toHaveCount(0);
  await video(page, /Premier test de la e-208/).click();
  await expect(page.locator('iframe')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(new URL(page.url()).pathname).toBe('/modeles/peugeot-208-2');
});

test('la vraie voiture en 3D ne se charge chez Sketchfab qu’après un clic', async ({ page }) => {
  const appels: string[] = [];
  await page.route(/sketchfab\.com/, (r) => { appels.push(r.request().url()); return r.fulfill({ body: 'ok', contentType: 'text/html' }); });
  await page.goto('/voitures/tesla-model-y');
  await page.waitForLoadState('networkidle');
  expect(appels).toEqual([]);
  await page.getByRole('button', { name: 'Voir la voiture en 3D' }).click();
  await expect(page.getByRole('dialog').locator('iframe')).toHaveAttribute('src', /^https:\/\/sketchfab\.com\/models\/[0-9a-f]{32}\/embed/);
  await expect.poll(() => appels.length).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Fermer' }).click();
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
  for (const u of ['/', '/modeles', '/modeles/renault-clio-5', '/marques/peugeot', '/voitures/tesla-model-y', '/voitures/peugeot-308-ii', '/voitures/alpine-a290', '/voitures/peugeot-205-gti', '/voitures/cupra-raval', '/a-venir', '/categories/supercars', '/voitures/mercedes-benz-classe-cla-type-174-178', '/assistant', '/mentions-legales', '/confidentialite']) {
    await page.goto(u);
    // Largeur de l'écran, pas innerWidth : un mobile dézoome quand la page déborde.
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  }
  expect(erreurs).toEqual([]);
});

test('les fiches et la 3D s’ouvrent hors ligne', async ({ page, context }) => {
  await page.goto('/#contenu');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 15000 }).toBe(true);
  await context.setOffline(true);
  await page.goto('/modeles/dacia-sandero-3?annee=2021&moteur=tce-90&zone=freins');
  await expect(page.locator('#sous-titre')).toHaveText('Dacia Sandero III');
  await sceneChargee(page);
  await page.goto('/inconnu');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vous êtes hors ligne');
});

test('entrée : la voiture fait un appel de phares, éblouit et ouvre l’accueil, une fois par visite', async ({ page }) => {
  const erreurs: string[] = [];
  page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
  await page.goto('/');
  const entrer = page.getByRole('link', { name: /RevKit.*Touchez la voiture pour entrer/ });
  await expect(entrer).toBeVisible();
  // Le site derrière la voiture ne prend ni le clavier ni le clic.
  await expect(page.locator('body > header')).toHaveJSProperty('inert', true);
  await expect(page.locator('#contenu')).toHaveJSProperty('inert', true);
  await entrer.press('Enter');
  await expect(page.locator('#intro')).toHaveAttribute('data-etat', 'appel');
  await expect(page.locator('#intro')).toHaveCount(0);
  await page.getByRole('link', { name: 'Assistant' }).click();
  await page.getByRole('link', { name: 'RevKit', exact: true }).click();
  await expect(page.getByLabel('Marque')).toBeVisible();
  await expect(page.locator('#intro')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

test('entrée : animations réduites, aucun éclat', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('.intro-entree').click();
  await expect(page.locator('#intro')).toHaveCount(0, { timeout: 500 });
});

test('compteur de visiteurs : le même visiteur ne compte qu’une fois, celui qui refuse n’est pas compté', async ({ page, request }) => {
  const entetes = (nom: string, plus = {}) => ({ headers: { 'content-type': 'application/json', 'user-agent': nom, ...plus }, data: {} });
  const passer = async (nom: string, plus = {}) => (await (await request.post('/api/visite', entetes(nom, plus))).json()).total as number;
  const moi = `visiteur-${Date.now()}`;
  const avant = await passer(moi, { dnt: '1' });
  expect(await passer(moi)).toBeGreaterThan(avant);
  expect((await request.post('/api/visite', { headers: { 'content-type': 'text/plain' }, data: 'x' })).status()).toBe(400);
  await page.goto('/a-venir');
  await expect(page.locator('#compteur')).toBeVisible();
  await expect(page.locator('#compteur')).toContainText(/visiteur/);
});
