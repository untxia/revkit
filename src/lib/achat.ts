/** Où acheter une voiture. Liens simples, sans partenariat ; adresses vérifiées le 30/12/2026. */
import { slug, type Vehicule } from './recherche';

/** Site officiel français, qui mène aux concessionnaires. Une marque sans site français vérifié n'y est pas. */
export const SITES: Record<string, string> = {
  Abarth: 'https://www.abarth.fr/', 'Alfa Romeo': 'https://www.alfaromeo.fr/', Alpine: 'https://www.alpinecars.fr/', 'Aston Martin': 'https://www.astonmartin.com/fr', Audi: 'https://www.audi.fr/fr/', BMW: 'https://www.bmw.fr/fr/index.html',
  BYD: 'https://www.byd.com/fr', Cadillac: 'https://www.cadillaceurope.com/fr-fr', Citroën: 'https://www.citroen.fr/', Cupra: 'https://www.cupra.com/fr-fr/', Dacia: 'https://www.dacia.fr/', DS: 'https://www.dsautomobiles.fr/', Fiat: 'https://www.fiat.fr/',
  Ford: 'https://www.ford.fr/', Honda: 'https://www.honda.fr/cars.html', Hyundai: 'https://www.hyundai.com/fr/fr', Ineos: 'https://ineosgrenadier.com/fr/fr/', Jaecoo: 'https://omoda-jaecoo.fr/', Jaguar: 'https://www.jaguar.com/fr-fr/index.html',
  Jeep: 'https://www.jeep.fr/', Kia: 'https://www.kia.com/fr/', Lamborghini: 'https://www.lamborghini.com/fr-en', Lancia: 'https://www.lancia.fr/', 'Land Rover': 'https://www.landrover.fr/index.html', Leapmotor: 'https://www.leapmotor.net/fr-fr',
  Lexus: 'https://www.lexus.fr/', Ligier: 'https://www.ligier.fr/', Lotus: 'https://www.lotuscars.com/fr-FR', 'Lynk & Co': 'https://www.lynkco.com/fr-fr', Maserati: 'https://www.maserati.com/fr/fr', Mazda: 'https://www.mazda.fr/',
  'Mercedes-Benz': 'https://www.mercedes-benz.fr/', MG: 'https://www.mgmotor.fr/', Mini: 'https://www.mini.fr/fr_FR/home.html', Mitsubishi: 'https://www.mitsubishi-motors.fr/', Nissan: 'https://www.nissan.fr/', Omoda: 'https://omoda-jaecoo.fr/',
  Opel: 'https://www.opel.fr/', Peugeot: 'https://www.peugeot.fr/', Polestar: 'https://www.polestar.com/fr/', Porsche: 'https://www.porsche.com/france/', Renault: 'https://www.renault.fr/', Seat: 'https://www.seat.fr/', Škoda: 'https://www.skoda.fr/',
  Smart: 'https://fr.smart.com/fr/', Subaru: 'https://www.subaru.fr/', Tesla: 'https://www.tesla.com/fr_fr', Toyota: 'https://www.toyota.fr/', Volkswagen: 'https://www.volkswagen.fr/fr.html', Volvo: 'https://www.volvocars.com/fr/', Xpeng: 'https://www.xpeng.com/fr',
};
/** Nom de vente : « 208 II (depuis 2023) » donne « 208 ». */
const court = (nom: string) => nom.replace(/\(.*?\)/g, ' ').replace(/\s(?:[IVX]+)\s*$/, '').trim();

export type Vendeur = { nom: string; quoi: string; url: string };
export function acheter(v: Pick<Vehicule, 'marque' | 'nom' | 'debut' | 'fin'>, maintenant = new Date().getFullYear()): { neuve: Vendeur[]; occasion: Vendeur[] } {
  const modele = court(v.nom), marque = slug(v.marque), recente = (v.fin ?? maintenant) >= maintenant - 15;
  // Sans date de fin, une voiture de plus de quinze ans n'est sans doute plus vendue neuve (Peugeot 206).
  const site = v.fin === undefined && v.debut > maintenant - 15 ? SITES[v.marque] : undefined;
  return {
    neuve: site ? [{ nom: `Site officiel ${v.marque}`, quoi: 'Prix, configurateur et concessionnaires', url: site }] : [],
    occasion: [
      ...(recente ? [{ nom: 'Spoticar', quoi: 'Occasions garanties, toutes marques', url: `https://www.spoticar.fr/voitures-occasion/${marque}/${slug(modele)}` }] : []),
      { nom: 'Leboncoin', quoi: 'Particuliers et professionnels', url: `https://www.leboncoin.fr/recherche?${new URLSearchParams({ category: '2', text: `${v.marque} ${modele}` })}` },
      { nom: 'Le Parking', quoi: 'Annonces de toute l’Europe', url: 'https://www.leparking.fr/' },
    ],
  };
}
