/** Accessoires et attelage : boutiques, produits et prix relevés le 29/12/2026. Les prix bougent : toujours le dire à côté. */
type Lien = { nom: string; url: string };
type Accessoire = { nom: string; texte: string; pour?: 'recharge' | 'coffre' };

/** Cherchés avec le nom de la voiture chez les vendeurs. */
export const ACCESSOIRES: Accessoire[] = [
  { nom: 'Support de téléphone', texte: 'Sur grille d’aération, tableau de bord ou écran. À garder hors du champ de vision.' },
  { nom: 'Écran CarPlay et Android Auto', texte: 'Écran à poser ou autoradio à encastrer. Vérifiez la façade et le faisceau.' },
  { nom: 'Tapis sur mesure', texte: 'Moquette ou caoutchouc. Côté conducteur, ils doivent être fixés.' },
  { nom: 'Bac de coffre', texte: 'Protège le fond du coffre. Dépend de la version 5 ou 7 places.' },
  { nom: 'Housses de siège', texte: 'Prenez un modèle compatible avec les airbags latéraux.' },
  { nom: 'Garnitures intérieures', texte: 'Caches de console, seuils de porte, inserts en plastique ou façon carbone.' },
  { nom: 'Barres de toit', texte: 'Selon le toit : lisse, avec rails ou points de fixation. Respectez la charge maximale.' },
  { nom: 'Caméra de recul', texte: 'Pour les voitures qui n’en ont pas. Avec ou sans fil.' },
  { nom: 'Dashcam', texte: 'Filme la route. Les images de personnes et de plaques restent des données privées.' },
  { nom: 'Câble de recharge type 2', texte: 'Pour les bornes publiques. Vérifiez la puissance et la longueur.', pour: 'recharge' },
];

export const TESLA = {
  /** Prix vus chez le vendeur ce jour-là. */
  produits: [
    { nom: 'Écran conducteur Hansshow, Model 3 et Y', texte: 'Un écran derrière le volant : vitesse, batterie, clignotants.', url: 'https://www.greendrive-accessories.com/fr/products/102/-ecran-daffichage-conducteur-hansshow-pour-tesla-model-3-et-y.html', vendeur: 'Greendrive' },
    { nom: 'Écran conducteur 8,8 pouces', texte: 'Vu à 241,95 €. La boutique vend aussi un petit écran de 4,6 pouces, vu à 90,95 €.', url: 'https://www.tesery.com/fr-fr', vendeur: 'Tesery' },
    { nom: 'Écran arrière, Model 3 et Y', texte: 'Pour les passagers arrière, sur les versions qui n’en ont pas.', url: 'https://www.greendrive-accessories.com/fr/products/1124/-ecran-arriere-pour-tesla-model-3-et-model-y.html', vendeur: 'Greendrive' },
    { nom: 'Rangements, caches et garnitures', texte: 'Bacs de console, caches de sièges, inserts de tableau de bord, supports de téléphone.', url: 'https://www.shop4tesla.com/fr', vendeur: 'Shop4Tesla' },
  ],
  boutiques: [
    { nom: 'Tesla, boutique officielle', url: 'https://shop.tesla.com/fr_fr' }, { nom: 'Greendrive', url: 'https://www.greendrive-accessories.com/fr/' }, { nom: 'Tesery', url: 'https://www.tesery.com/fr-fr' },
    { nom: 'Shop4Tesla', url: 'https://www.shop4tesla.com/fr' }, { nom: 'Teslaunch', url: 'https://teslaunch.net/fr' },
  ] satisfies Lien[],
  videos: [
    { youtube: '7z6WCh45DDM', titre: '15 accessoires pour Model Y', chaine: 'Elec’Had' },
    { youtube: 'KDKelWoegkY', titre: 'Un écran devant le volant ? À voir avant d’acheter', chaine: 'Tesla Astuces' },
    { youtube: 'OKtTkBRtFgg', titre: 'Installer un mini écran derrière le volant, Model 3 et Y', chaine: 'NICOLAS TUTOS' },
    { youtube: 'duT1uB0PW-o', titre: 'Écran arrière pour Model Y et 3', chaine: 'Majin Cyril' },
    { youtube: 'hyy5f9qzkFg', titre: 'Des rangements pour Model Y', chaine: 'Yoann en VE' },
    { youtube: 'o_OFF7eguzE', titre: '5 accessoires Tesla testés', chaine: 'La Bonne Tesla' },
  ],
};

/** Boutique d'accessoires du constructeur. */
export const BOUTIQUES: Record<string, Lien> = {
  Renault: { nom: 'Accessoires Renault', url: 'https://www.renault.fr/accessoires.html' },
  Dacia: { nom: 'Accessoires Dacia', url: 'https://www.dacia.fr/accessoires.html' },
  Peugeot: { nom: 'Accessoires Peugeot', url: 'https://accessories.peugeot.com/' },
};

/** Prix par type, pas par voiture : aucun tarif par modèle n'a été relevé. */
export const ATTELAGE = {
  types: [
    { nom: 'Fixe', texte: 'La boule reste en place.', piece: '150 à 350 €', pose: '280 à 400 €' },
    { nom: 'Démontable', texte: 'La boule s’enlève quand on ne tracte pas.', piece: '250 à 550 €', pose: '450 à 700 €' },
    { nom: 'Escamotable', texte: 'La boule se replie sous le pare-chocs.', piece: '600 à 1 200 €', pose: '900 à 1 350 €' },
  ],
  source: { nom: 'Euromotor, 2026', url: 'https://euromotor.fr/blog/attelage-remorque-voiture-permis-2026/' },
  vendeur: { nom: 'Rameder, par modèle', url: 'https://www.rameder.fr/' },
};
