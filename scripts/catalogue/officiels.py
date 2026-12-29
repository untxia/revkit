"""2. Lit les fichiers officiels français et les met dans un seul format."""
import os
CACHE=os.environ.get('CACHE_CATALOGUE') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../.cache/catalogue')
import csv,glob,re,collections,json,unicodedata
def lire(p,enc='utf8'): return list(csv.reader(open(p,encoding=enc),delimiter=';'))
rows=[] # (annee, marque, famille|None, libelle, energie, kw)
G=lambda p: glob.glob(CACHE+'/'+p)
for y,ps,ix in [
 (2001,G('csv/2001/*ES-GPL.csv')+G('csv/2001/*u2001 GO.csv'),(0,None,1,4,6)),
 (2003,G('csv/2003/*'),(0,None,1,4,6)),(2004,G('csv/2004/*_03.csv'),(0,None,1,4,6)),
 (2005,G('csv/2005/*COMPLET.csv'),(0,None,1,10,4)),(2005,G('csv/2005/*GNV.csv')[:0]+G('csv/2005/*CAR LAB*'),(0,None,1,10,4)),
 (2006,G('csv/2006/*'),(0,None,1,4,6)),(2007,G('csv/2007/*'),(0,None,1,10,4)),(2008,G('csv/2008/*'),(0,None,1,10,4)),
 (2009,G('csv/2009/*'),(0,None,1,10,4)),(2010,G('csv/2010/*'),(0,None,1,10,4)),(2011,G('csv/2011/*'),(0,1,3,6,8)),
 (2012,G('x/2012/*'),(0,1,3,(6,7),9)),(2013,G('x/2013/*'),(0,1,3,(6,7),9)),(2014,G('x/2014/*'),(0,1,3,(6,7),9)),(2015,G('x/2015/*'),(0,1,4,(7,8),10))]:
    for p in ps:
        for r in lire(p,'latin1' if p.startswith(CACHE+'/x') else 'utf8'):
            r=[c.strip() for c in r]
            if len(r)<11 or r[0].upper() in('MARQUES','MARQUE','LIB_MRQ','LIB_MRQ_DOSS',''): continue
            a,f,l,e,k=ix
            en=r[e[0]]+('|'+r[e[1]] if isinstance(e,tuple) else '') if isinstance(e,tuple) else r[e]
            rows.append((y,r[a],r[f] if f is not None else None,r[l],en,r[k]))
for r in csv.DictReader(open(CACHE+'/ademe/a.csv',encoding='utf-8-sig'),delimiter=';'):
    rows.append(('ADEME',r['Marque'],r['Libellé modèle'],r['Description Commerciale'],r['Energie'],r['Puissance maximale'] or r['Puissance nominale électrique']))
json.dump(rows,open(CACHE+'/rows.json','w'))
