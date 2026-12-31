/**
 * Noms de code des générations, tels qu'on les lit dans les titres de vidéos et de photos (« Audi A4 B7 », « Golf 9N »).
 * Chaque code donne l'année de début de la génération : il ne sert que si une fiche du catalogue commence à deux ans près.
 * Un chiffre seul remplace le numéro du catalogue quand celui-ci compte autrement que les ateliers ; `sansNumero` : numérotation trop floue pour s'y fier.
 * Clés et codes écrits comme les découpe `mots()` : « a 4 », « b 7 ».
 */
export const GENERATIONS: Record<string, Record<string, number>> = {
  'audi a 1': { '8 x': 2010 },
  'audi a 3': { '8 l': 1996, '8 p': 2003, '8 v': 2012, '8 y': 2020 },
  'audi a 4': { 'b 5': 1994, '8 d': 1994, 'b 6': 2000, 'b 7': 2004, 'b 8': 2007, '8 k': 2007, 'b 9': 2015, '8 w': 2015 },
  'audi a 5': { '8 t': 2007 },
  'audi a 6': { 'c 4': 1990, 'c 5': 1997, 'c 6': 2003, 'c 7': 2011, 'c 8': 2018 },
  'audi 80': { 'b 3': 1986, 'b 4': 1991 },
  'volkswagen polo': { '6 n': 1994, '9 n': 2001, '6 r': 2009, '6 c': 2009, 'aw': 2017 },
  'volkswagen passat': { 'b 3': 1988, 'b 4': 1993, 'b 5': 1996, 'b 6': 2005, 'b 7': 2010, 'b 8': 2015, 'b 9': 2023, 3: 1988, 4: 1993, 5: 1996, 6: 2005, 7: 2010, 8: 2015 },
  'volkswagen transporter': { 't 3': 1979, 't 4': 1990, 't 5': 2003, 3: 1979, 4: 1990, 5: 2003 },
  'ford focus': { 'daw': 1998, 'dbw': 1998, 'dnw': 1998, 1: 1998, 2: 2004, 3: 2011, 4: 2018 },
  'ford fiesta': { 'jh': 2001, 'jd': 2001, 'ja 8': 2008 },
  'ford mondeo': { 'b 5 y': 2000, 'b 4 y': 2000, 'bwy': 2000, 'ba 7': 2007, 1: 1992, 3: 2000, 4: 2007, 5: 2014 },
  'ford mustang': { 5: 2005, 6: 2014, 7: 2024 },
  'opel corsa': { 's 93': 1993, 'x 01': 2000, 's 07': 2006 },
  'opel astra': { 't 98': 1998, 'a 04': 2004, 'l 48': 2004, 'p 10': 2009 },
  'fiat punto': { '176': 1993, '188': 1999, '199': 2005, 'grande punto': 2005, 'punto evo': 2005 },
  'fiat panda': { '169': 2003, '319': 2011 },
  'fiat 500': { '312': 2007, 'multijet': 2007, 'twinair': 2007 },
  'citroen c 4': { 1: 2004, 2: 2010, 3: 2020 },
  'peugeot 308': { 't 7': 2007, 't 9': 2013, 'p 5': 2021, 'p 51': 2021 },
  'mini': { 'r 50': 2001, 'r 52': 2001, 'r 53': 2001, 'r 55': 2006, 'r 56': 2006, 'r 57': 2006, 'f 55': 2014, 'f 56': 2014, 'f 57': 2014, 1: 2001, 2: 2006, 3: 2014 },
  'toyota corolla': { 'e 11': 1995, 'e 12': 2000, 'e 15': 2006, 'e 150': 2006 },
  'suzuki swift': { 'mz': 2004, 'ez': 2004, 'fz': 2010, 'nz': 2010, 'sansNumero': 0 },
  'skoda octavia': { '1 u': 1959, '5 e': 1959, '1 z': 2004, 1: 1959, 3: 1959, 'nx': 2020, 2: 2004, 4: 2020 },
  'bmw serie 1': { 'e 81': 2004, 'e 82': 2004, 'e 88': 2004, 'f 21': 2011 },
  'bmw serie 3': { 'e 91': 2005, 'e 92': 2005, 'e 93': 2005, 'f 31': 2011, 'f 34': 2011, 'g 21': 2019 },
  'bmw serie 5': { 'e 61': 2003, 'f 11': 2010, 'g 31': 2016 },
  'mercedes-benz vito': { '638': 1996, '639': 2003, '447': 2014 },
  'mercedes-benz type 124': { '124': 1984 },
};
