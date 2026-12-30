/** Essais en français, par voiture (marque et nom du catalogue). Relevés les 29 et 30/12/2026 : chaque vidéo existe et se lit hors de YouTube ; contenu non relu. */
export type Essai = { youtube: string; titre: string; chaine: string };

export const ESSAIS: Record<string, Essai[]> = {
  'Peugeot 208 II (depuis 2023)': [
    { youtube: 'vfjXFKAB7NA', titre: 'Essai de la 208 restylée', chaine: '100 BORNES' },
    { youtube: 'Oe_GE5ERcCk', titre: 'La 208 hybride, que vaut ce moteur ?', chaine: 'En Voiture Simon' },
    { youtube: 'b_iUqQOCitU', titre: 'Une semaine en e-208 de 156 ch', chaine: 'Charging Station' },
  ],
  'Renault Clio VI': [
    { youtube: '_f891Vrfxmg', titre: 'Essai complet de la Clio 6', chaine: 'L’argus' },
    { youtube: '4lLC0OpVkr0', titre: 'Essai de la Clio 6', chaine: 'Le Nouvel Automobiliste' },
    { youtube: 'x5TFdYnmr6c', titre: 'Clio 6 Eco-G 120, le moteur GPL', chaine: 'Vlog Cars Passion' },
  ],
  'Tesla Model Y': [
    { youtube: 'crpZubbA6w0', titre: 'Une semaine en Model Y revu', chaine: 'Charging Station' },
    { youtube: 'Xo7_PfZXVyA', titre: 'L’autonomie maximale du Model Y Propulsion', chaine: 'Elec’Had' },
  ],
  'Dacia Sandero III (depuis 2025)': [
    { youtube: 'UCdekbCB07c', titre: 'Sandero Stepway Eco-G 120, GPL et boîte automatique', chaine: 'L’argus' },
    { youtube: 'FOV-k6Ay6yg', titre: 'La Sandero 2026, toujours accessible ?', chaine: 'Automobile Renault-Dacia-Alpine' },
    { youtube: 'Yxv1rqw8sFY', titre: 'Sandero 2026, essai complet', chaine: 'AutoVérité' },
  ],
  'Renault 5 électrique': [
    { youtube: '9G96-Hj-6EQ', titre: 'Essai de la Renault 5 électrique', chaine: 'Frandroid' },
    { youtube: 'DbZdhVwFLOM', titre: 'Quelle autonomie par temps froid ?', chaine: 'L’argus' },
    { youtube: 'fCYblnDkwTA', titre: '4 jours en Renault 5', chaine: 'Monsieur Pixel' },
  ],
  'Citroën C3 IV': [
    { youtube: 'TQ40iVm3gbY', titre: 'C3 essence 100 ch', chaine: 'Le Nouvel Automobiliste' },
    { youtube: 'zKbPV0KMrh0', titre: 'ë-C3, l’électrique à moins de 20 000 €', chaine: 'Max BLD' },
    { youtube: 'wZSnjdwjkXU', titre: 'Essai de la ë-C3', chaine: 'Test-Cars' },
  ],
  'Peugeot 3008 III': [
    { youtube: 'WaDKhQKAc70', titre: '3008 Hybrid 2026, essai complet', chaine: 'AutoAces' },
    { youtube: 'dDO6iBs6-dg', titre: 'Essai du e-3008', chaine: 'Test-Cars' },
    { youtube: 'bEl3PMZE_aI', titre: '3008 2025, essai complet', chaine: 'Auto France Essais' },
  ],
  'Audi Q3 III': [
    { youtube: 'FzUOFcf7xB0', titre: 'Q3 Sportback e-hybrid', chaine: 'L’argus' },
    { youtube: 'GzbwnukDI-E', titre: 'Essai du Q3 2025', chaine: 'L’Automobile Magazine' },
    { youtube: '7aDjMpKyNzM', titre: 'Q3 2025, le verdict', chaine: '100 BORNES' },
  ],
  'BMW Série 1 (F70)': [
    { youtube: 'EcIR46mnnwk', titre: 'Essai de la nouvelle Série 1', chaine: '100 BORNES' },
    { youtube: '7hURMxsP9UU', titre: 'Toutes les versions et tous les moteurs', chaine: 'Autogefühl Français' },
    { youtube: 'njyVXECKfUA', titre: 'Série 1 120 M Sport', chaine: 'Vlog Cars Passion' },
  ],
  'Mercedes-Benz Classe CLA (Type 174/178)': [
    { youtube: '9vXhng4oR2Q', titre: 'CLA 250+, l’autonomie d’un thermique ?', chaine: 'Le Nouvel Automobiliste' },
    { youtube: 'a_KBAWAr1jg', titre: 'Plus de 500 km sur voies rapides', chaine: 'Charging Station' },
    { youtube: 'MzFW7WwfVHk', titre: 'CLA électrique, notre avis', chaine: 'Survoltés' },
  ],
  'BYD Seal U': [
    { youtube: 'lWG3St8WeMc', titre: 'Seal U DM-i, essai complet', chaine: 'Auto Mota' },
    { youtube: '91bRORMeuSY', titre: 'Seal U DM-i, 14 000 km après', chaine: 'infonumerique' },
  ],
  'Xpeng G6': [
    { youtube: 'rqVy3zzH7pM', titre: 'G6 2026, une semaine d’essai', chaine: 'Charging Station' },
    { youtube: 'Bo3SuImlkf4', titre: 'G6 Propulsion Grande Autonomie', chaine: 'Le Nouvel Automobiliste' },
    { youtube: 'CHKl9hiXHaA', titre: 'G6 Performance, la recharge rapide', chaine: 'CRANK' },
  ],
  'Leapmotor T03': [
    { youtube: 'XRRuVAIU_tw', titre: 'Essai de la T03', chaine: 'Test-Cars' },
    { youtube: 'yblESrJn5Hc', titre: 'T03 contre Fiat 500e', chaine: 'Bevolt' },
    { youtube: 'BM29HZgGGzk', titre: 'T03, la rivale de la Dacia Spring ?', chaine: 'Electric Vince' },
  ],
  'Alpine A290': [
    { youtube: '2CWe2CcNpYM', titre: 'A290, vraie sportive ?', chaine: 'L’Automobile Magazine' },
    { youtube: 'UXOjBDWNG8o', titre: 'Essai de l’A290', chaine: 'Une Fille Au Volant' },
  ],
  'Hyundai Ioniq 5': [
    { youtube: 'k6U20bUwwow', titre: 'Ioniq 5 77 kWh', chaine: 'Bevolt' },
  ],
  'Cupra Terramar': [
    { youtube: 'CuHCpmyC0hA', titre: 'Terramar hybride rechargeable', chaine: 'Test E Car' },
    { youtube: 'S_fTi6piGQ8', titre: 'Terramar, tout ce qu’il faut savoir', chaine: 'PMS en Auto' },
  ],
  'Cupra Raval': [
    { youtube: 'VD2Oz92SZZY', titre: 'La petite sportive électrique, au volant', chaine: 'Une Fille Au Volant' },
    { youtube: '87sYTUOr47I', titre: 'Peut-elle faire peur à la R5 ?', chaine: 'Vlog Cars Passion' },
    { youtube: 'B9E8LvGgzSI', titre: 'Autonomie et consommations réelles', chaine: 'Vlog Cars Passion' },
  ],
  'Cupra Born': [
    { youtube: 'Zpjlfm-U7dE', titre: 'Born 2027, toujours la référence ?', chaine: 'Simplement Julien' },
    { youtube: 'lZyUGQk47eI', titre: 'Essai de la Born VZ', chaine: 'Simplement Julien' },
    { youtube: 'YLXAYBKqz_0', titre: 'La meilleure des compactes électriques ?', chaine: 'Bevolt' },
  ],
  'Peugeot 205 GTI': [
    { youtube: 'Vuqx7Df8PTs', titre: '205 GTI 1.9, à la hauteur du mythe ?', chaine: 'BenAutos' },
    { youtube: 'RaWQsUg9CHs', titre: '1.6 et 1.9, le grand match', chaine: 'Youngtimers la chaîne' },
    { youtube: '1qjYmRv8kAQ', titre: '205 GTI 1.9 de 130 ch', chaine: 'BNY’S CAR' },
  ],
  'Renault 5 Turbo 2': [
    { youtube: '1Z0J4YpdIQQ', titre: 'Trop violente pour la route ?', chaine: 'Trident Lyon' },
    { youtube: 'hdcZNr9-qtg', titre: 'La légende française, deux modèles à l’essai', chaine: 'by car maniac' },
    { youtube: 'rjR1CyJqHvw', titre: 'Les 40 ans de la R5 Turbo', chaine: 'FranckMyLife' },
  ],
  'Peugeot 309 GTI': [
    { youtube: 'LqvY8rpLO_s', titre: 'Essai de la 309 GTI', chaine: 'OverdriveAM' },
    { youtube: 'caWtVu2zQ6M', titre: '309 GTI 16, essai et occasion', chaine: 'automotomagazine' },
    { youtube: '_1IIJVXJHwk', titre: '309 GTI 16, elle cache bien son jeu', chaine: 'Atmo' },
  ],
  'Renault Supercinq GT Turbo': [
    { youtube: 'DrnQvJR9hbQ', titre: 'Mieux qu’une Peugeot 205 ?', chaine: 'Rasso-Ouest' },
    { youtube: 'H7QVzrK3y9A', titre: 'Dans l’ombre de la 205 GTI', chaine: 'Les Cylindres' },
    { youtube: 'GLMBN89qTjY', titre: 'Vivre avec une Super 5 GT Turbo', chaine: 'Prestige et Collection' },
  ],
  'Renault Clio Williams': [
    { youtube: 'ASV1Zb5YXBo', titre: 'Et si c’était mieux qu’une GTI ?', chaine: 'Petites Observations Automobiles' },
    { youtube: '8zK4W4e3v2s', titre: 'Williams contre 16V, une vraie différence ?', chaine: 'Authentiquesautos' },
  ],
  'Ferrari F40': [
    { youtube: 'oGbmo2ivJnM', titre: 'Essai par Jean-Pierre Jabouille', chaine: 'Motorsport tv France' },
    { youtube: 'Ixh9e6dZlbc', titre: 'Voyage au pays des rêves', chaine: 'automotomagazine' },
  ],
};
