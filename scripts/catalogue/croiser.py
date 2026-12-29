"""4. Croise Wikipédia (années, générations) et les fichiers officiels (moteurs)."""
import os
CACHE=os.environ.get('CACHE_CATALOGUE') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../.cache/catalogue')
import json,re,collections,unicodedata,urllib.parse
from marques import marque
NOW=2026
def plat(s):
    s=unicodedata.normalize('NFD',s.upper()); s=''.join(c for c in s if unicodedata.category(c)!='Mn')
    return re.sub(r'[^A-Z0-9+]+',' ',s).strip()
# ---- Wikipédia
D=json.load(open(CACHE+'/wd/wp.json'))
IMG={x['fr']['value']:x.get('img',{}).get('value') for x in json.load(open(CACHE+'/wd/m.json'))['results']['bindings']}
def annees(w):
    if re.search(r'Infobox Châssis|Infobox Monoplace',w): return None
    m=re.search(r'\|\s*ann[ée]es? de production\s*=([^\n]*(?:\n(?!\s*\|)[^\n]*)*)',w,re.I)
    if not m: return None
    v=re.sub(r'<ref.*?(/>|</ref>)|<!--.*?-->','',m[1],flags=re.S)
    v=re.sub(r'\[\[[^\]|]*\|([^\]]*)\]\]',r'\1',v)
    y=[int(a) for a in re.findall(r'(?<!\d)(1[89]\d\d|20[0-3]\d)(?!\d)',v)]
    if not y or min(y)>NOW: return None
    ouvert=bool(re.search(r'depuis|à partir|aujourd|présent|en cours|toujours|à ce jour',v,re.I)) or bool(re.search(r'\d{4}\W*(-|–|—|à)\s*(\]\]|\)|</small>|\.\.\.|…|\?)*\s*$',re.sub(r'</?\w+ ?/?>|\}\}','',v).strip()))
    return y[0],None if ouvert else max(y)
def image(w):
    """Photo de l'encadré : celle de la bonne génération, contrairement à certaines images de Wikidata."""
    m=re.search(r'\|\s*image\s*=\s*(?:\[\[)?(?:Fichier:|File:|Image:)?\s*([^\n|\]<{]+\.(?:jpe?g|png|webp))',w,re.I)
    if not m: return None
    f=m[1].strip().replace('_',' ');return urllib.parse.quote(f[0].upper()+f[1:],safe='')
ROM='I II III IV V VI VII VIII IX X XI XII'.split()
def famille(marq,nom):
    n=re.sub(r'\(.*?\)','',nom)
    t=plat(n).split();gen=None
    if len(t)>1 and t[-1] in ROM: gen=t.pop()
    if len(t)>1 and marq in('BMW','Audi','Volkswagen','Toyota','Land Rover') and re.fullmatch(r'[A-Z]\d{1,3}[A-Z]?|\d[A-Z]',t[-1]): t.pop()
    if len(t)>1 and marq=='Audi' and t[-1] in ROM: t.pop()
    if len(t)>1 and t[-1] in ROM: gen=t.pop()
    if len(t)>1 and marq=='Opel' and re.fullmatch('[A-L]',t[-1]): gen=t.pop()
    if marq=='Mini' and (not t or t[0]=='COOPER'): t=['MINI']
    return ''.join(t),gen
A=[]
for t,w in D.items():
    if t not in IMG: continue
    b,nom=marque(t)
    a=annees(w or '')
    if not b or not a: continue
    d,f=a
    if (f or NOW)<1990: continue
    fam,gen=famille(b,nom)
    A.append(dict(titre=t,marque=b,nom=nom,debut=d,fin=f,fam=fam,gen=gen,img=image(w),img2=IMG[t],mot=collections.defaultdict(collections.Counter),vu=set()))
# ---- Fichiers officiels
MQ={'B.M.W.':'BMW','BMW I':'BMW','CITROEN':'Citroën','FORD-CNG-TECHNIK':'Ford','JAGUAR LAND ROVER LIMITED':None,'LADA-VAZ':'Lada','LAMBORGHIN':'Lamborghini','M.G.':'MG','MERCEDES':'Mercedes-Benz','MERCEDES AMG':'Mercedes-Benz','MERCEDES BENZ':'Mercedes-Benz','QUATTRO':'Audi','RENAULT TECH':'Renault','ROLLS ROYC':'Rolls-Royce','ROLLS ROYCE':'Rolls-Royce','SKODA':'Škoda','ALFA-ROMEO':'Alfa Romeo','SSANGYONG':'SsangYong','DANGEL':None}
NOM={m.upper():m for m in {a['marque'] for a in A}}
rows=json.load(open(CACHE+'/rows.json'))
FAM=collections.defaultdict(set)
for a in A: FAM[a['marque']].add(a['fam'])
def energie(e,l=''):
    h=e.endswith('oui') and re.search(r'HYB|HSD|\d{3}H\b|PRIUS|HYBRID4',l.upper());c=e.split('|')[0]
    if 'BLUEHDI' in l.upper().replace(' ',''): return 'Diesel' # parfois codé hybride par erreur dans les fichiers officiels
    if c in('EL','ELECTRIC'): return 'Électrique'
    if 'HNR' in c: return 'Hybride'
    if 'HR' in c or c in('EE','GL'): return 'Hybride rechargeable'
    if c in('EH','GH') or h: return 'Hybride'
    if c in('GO','GAZOLE'): return 'Diesel'
    if 'GP' in c or 'G.P.L' in c: return 'GPL'
    if c in('ES','ESSENCE','FE','SUPERETHANOL'): return 'Essence'
    return None
TECH=r'\b(e-?HDi|BlueHDi|HDi|Blue dCi|dCi|TCe|SCe|VTi|THP|PureTech|VVT-?i|D-?4D|TFSI ?e?|TFSIe|TSI|FSI|TDI|SDI|CDTI|TDCi|EcoBoost|EcoBlue|CDI|JTDm?|Multijet|MultiAir|T-?Jet|TwinAir|CRDi|T-?GDi|GDi|MPi|dTi|DTI|E-?Tech|Skyactiv-?[GDX]|i-DTEC|i-CTDi|i-VTEC|VTEC|DI-?D|MIVEC|dCi|DDiS|Kompressor|BlueTEC|ECOTEC|Boxer)\b'
CAN={re.sub(r'[\s-]','',x).upper():x for x in 'e-HDi BlueHDi HDi dCi TCe SCe VTi THP PureTech VVT-i D-4D TFSI TSI FSI TDI SDI CDTI TDCi EcoBoost EcoBlue CDI JTD JTDm Multijet MultiAir T-Jet TwinAir CRDi T-GDi GDi MPi dTi E-Tech i-DTEC i-CTDi i-VTEC VTEC DI-D MIVEC DDiS Kompressor BlueTEC Boxer'.split()}|{'BLUEDCI':'Blue dCi','TFSIE':'TFSI e','ECOTEC':'Ecotec'}
def moteur(l,e,kw,src=0,di=False):
    m=re.search(r'(\d{2,4})\s*ch',l,re.I)
    try: k=float(kw.replace(',','.'))
    except: k=0
    ch=int(m[1]) if m else round(k*1.35962)
    if ch<10 or (k and abs(ch-k*1.35962)>4): ch=round(k*1.35962)
    # ADEME : puissance nominale (électrique) ou du seul moteur thermique (rechargeable), pas celle de la voiture
    if src=='ADEME' and not m and e in('Électrique','Hybride rechargeable'): ch=0
    elif not e or ch<10: return None
    lit=None if e=='Électrique' else re.search(r'(?<![\d.,])([0-8])[.,](\d)(?![\d.,])',l)
    te=re.search(TECH,l,re.I)
    te=te[1] if te else 'diesel' if e.startswith('Hybride') and di else ''
    te=CAN.get(re.sub(r'[\s-]','',te).upper(),te.strip())
    if e=='Diesel' and te in('VTi','THP','TCe','TSI','TFSI') or e=='Essence' and te in('HDi','TDI','dCi','CDI'): te=''
    return e,f'{lit[1]}.{lit[2]}' if lit else '',te,ch
def prefixes(mar,l):
    l=re.sub(r'^(NOUVEAU|NOUVELLE|NEW|ALL NEW)\s+','',plat(l))
    b=plat(mar)
    for x in (b,'MERCEDES BENZ','MERCEDES'): 
        if l.startswith(x+' '): l=l[len(x)+1:]
    l=re.sub(r'^(NOUVEAU|NOUVELLE|NEW|ALL NEW)\s+','',l)
    return re.sub(r'^MAZDA(?=\d)','',l)
def trouver(mar,fo,l):
    """Famille officielle -> familles Wikipédia, la plus longue d'abord."""
    F=FAM[mar];pl=prefixes(mar,l);c=[]
    if mar=='BMW':
        m=re.match(r'(ACTIVEHYBRID |M)?([1-8])(\d\d|\d)?[A-Z]*\b',pl)
        if m and re.match(r'(M)?[1-8]\d\d',pl): c.append('SERIE'+re.search(r'[1-8]',pl)[0])
        if re.match(r'M\d{3}',pl): c=['SERIE'+pl[1]]
    if mar=='Mercedes-Benz':
        m=re.match(r'(CLASSE )?(CLA|CLE|CLK|CLS|CLC|CL|GLA|GLB|GLC|GLE|GLK|GLS|GL|SLK|SLC|SL|ML|A|B|C|E|G|M|R|S|V|X)\s?\d',pl)
        if m: c.append('CLASSE'+m[2].replace('ML','M'))
    if mar in('Lexus','Infiniti'):
        m=re.match(r'([A-Z]+)\s?\d',pl)
        if m: c.append(m[1])
    for src in (pl,prefixes(mar,fo) if fo else ''):
        t=src.split()
        for k in range(min(5,len(t)),0,-1): c.append(''.join(t[:k]))
    if mar=='Mini': c.append('MINI')
    for x in c:
        if x in F:
            g=re.search(r'\b('+'|'.join(ROM[::-1])+r')\b',' '.join(pl.split()[1:3]))
            return x,g[1] if g else None
    return None,None
par=collections.defaultdict(list)
for a in A: par[a['marque'],a['fam']].append(a)
orph=collections.defaultdict(lambda:[set(),collections.Counter()]);cache={};ambig=0;vuf=set()
for y,ma,fo,l,e,kw in rows:
    mar=MQ.get(ma,NOM.get(ma)) if ma in MQ else NOM.get(ma.replace('-',' ')) or NOM.get(ma)
    if ma=='JAGUAR LAND ROVER LIMITED': mar='Land Rover'
    if not mar: orph[ma,'?'][0].add(y);continue
    if (mar,fo,l) not in cache: cache[mar,fo,l]=trouver(mar,fo,l)
    fam,g=cache[mar,fo,l]
    if not fam:
        o=orph[mar,fo or ' '.join(prefixes(mar,l).split()[:1])];o[0].add(y);o[1][l]+=1;continue
    vuf.add((mar,fam))
    an=2022 if y=='ADEME' else y
    c=[a for a in par[mar,fam] if a['debut']<=an<=(a['fin'] or NOW)+1]
    if g and any(a['gen']==g for a in c): c=[a for a in c if a['gen']==g]
    # l'article général ne compte pas quand une génération précise existe
    pr=[a for a in c if a['gen'] or '(' in a['nom'] or plat(a['nom']).replace(' ','')!=a['fam']]
    if pr: c=pr
    for a in c: a['vu'].add(y)
    mo=moteur(l,energie(e,l),kw,y,e[:2]in('GA','GH','GL') or 'GAZ' in e)
    # Une ancienne génération parfois produite longtemps ailleurs : deux ans après, la nouvelle est celle vendue ici.
    if len(c)>1 and (rec:=[a for a in c if a['debut']<=an-2]) and len(rec)==len([a for a in c if a['debut']<=an]):
        d=max(a['debut'] for a in rec);n_=[a for a in rec if a['debut']==d]
        if len(n_)==1: c=n_
    if len(c)==1 and mo: c[0]['mot'][mo][y]+=1
    elif len(c)>1: ambig+=1

def lst(mot):
    """Regroupe les libellés qui décrivent le même moteur."""
    T=[[*k,sum(c.values())] for k,c in mot.items()]
    T.sort(key=lambda x:(-(x[1]!='')-(x[2]!=''),-x[4]));G=[]
    for e,li,te,ch,n in T:
        for g in G:
            if g[0]==e and abs(g[3]-ch)<=2 and (li in('',g[1])) and (te=='' or te.upper().replace('-','')==g[2].upper().replace('-','')): 
                g[4]+=n;break
        else: G.append([e,li,te,ch,n])
    O=['Essence','Diesel','Hybride','Hybride rechargeable','Électrique','GPL'];G.sort(key=lambda g:(O.index(g[0]),g[1] or '9',g[3]))
    R=[];ids=set()
    for e,li,te,ch,n in G:
        nom=' '.join(x for x in(li,te,f'{ch} ch' if ch else '') if x)
        if ch and (not te or e not in('Essence','Diesel')): nom+=' '+e.lower()
        if nom.startswith('diesel'): nom='D'+nom[1:]
        if not ch: nom=(nom+' '+e.lower()).strip()
        if nom.startswith(('diesel','hybride','électrique')): nom=nom[0].upper()+nom[1:]
        idm=re.sub(r'[^a-z0-9]+','-',(plat(e)+' '+plat(nom)).lower()).strip('-')
        if idm in ids: continue
        ids.add(idm);r=dict(id=idm,nom=nom,energie=e)
        if ch:r['puissanceCh']=ch
        R.append(r)
    return R
ED=[2001]+list(range(2003,2016))
MANUEL={'Renault Clio V':'renault-clio-5','Peugeot 208 II':'peugeot-208-2','Dacia Sandero III':'dacia-sandero-3','Volkswagen Golf VIII':'volkswagen-golf-8'}
EU=set('Alfa Romeo|Alpine|Aston Martin|Audi|Bentley|BMW|Citroën|Dacia|Ferrari|Fiat|Ford|Jaguar|Lada|Lamborghini|Lancia|Land Rover|Lotus|Maserati|Mercedes-Benz|MG|Mini|Opel|Peugeot|Porsche|Renault|Rolls-Royce|Rover|Saab|Seat|Škoda|Smart|Volkswagen|Volvo|Venturi|Ligier|Aixam|PGO|Bugatti|McLaren|Morgan'.split('|'))
US={'Dodge','Chrysler','Chevrolet','Cadillac','Hummer','Isuzu'}
OFF={k[0] for k in cache}
titres={(a['marque'],a['fam'],bool(a['gen'] or '(' in a['nom'])) for a in A}
def general(a):
    """« Peugeot 308 » n'apporte rien quand « 308 II » existe."""
    if a['gen'] or '(' in a['nom'] or plat(a['nom']).replace(' ','')!=a['fam']: return False
    g=[b for b in par[a['marque'],a['fam']] if b is not a and (b['gen'] or '(' in b['nom'] or plat(b['nom']).replace(' ','')!=b['fam'])]
    return len(g)>=2 or any(b['debut']<=a['debut'] for b in g)
rejets=collections.defaultdict(list);K=[]
for a in A:
    f=a['fin'] or NOW;vu=bool(a['vu'])
    n=sum(a['debut']<y<f for y in ED)
    if re.search(r'concept|prototype|vision|GT3|GT4|GTE|LMS|DTM|\bWRC|Punto S2000|Cup\b|Formule',a['titre'],re.I): r='concept/course'
    elif a['titre'] in MANUEL: r=None
    elif general(a) and not vu: r='article général'
    elif not vu and a['fin'] and a['fin']<=a['debut']: r='un an seulement'
    elif not vu and n>=2 and a['marque'] in OFF and (a['debut']>=1999 or a['marque'] not in EU): r='absent des fichiers français'
    elif not vu and a['debut']<1999 and a['marque'] not in EU and a['marque'] in OFF: r='ancien, vente en France inconnue'
    elif not vu and a['marque'] in US: r='marque US, non vu'
    else: r=None
    (rejets[r].append(a['titre']) if r else K.append(a))
# Familles officielles sans article exploitable
S=collections.defaultdict(lambda:[set(),collections.defaultdict(collections.Counter),''])
FO=collections.defaultdict(set)
for y,ma,fo,l,e,kw in rows:
    if fo: FO[ma.replace('-',' ')].add(prefixes(ma,fo))
MM=lambda ma: 'Land Rover' if ma=='JAGUAR LAND ROVER LIMITED' else MQ.get(ma) if ma in MQ else NOM.get(ma.replace('-',' ')) or NOM.get(ma)
FB=collections.defaultdict(set)
for ma,x in FO.items():
    for m0 in {MM(ma),MM(ma.replace(' ','-'))}-{None}: FB[m0]|=x
for y,ma,fo,l,e,kw in rows:
    mar=MM(ma)
    if not mar or cache.get((mar,fo,l),(None,))[0]: continue
    pl=prefixes(mar,l)
    n=prefixes(mar,fo) if fo else max((x for x in FB[mar] if pl==x or pl.startswith(x+' ')),key=len,default=None) or (pl.split() or ['?'])[0]
    o=S[mar,n];o[0].add(2022 if y=='ADEME' else y)
    mo=moteur(l,energie(e,l),kw,y,e[:2]in('GA','GH','GL') or 'GAZ' in e)
    if mo:o[1][mo][y]+=1

if __name__=='__main__':
    print('articles',len(A),'gardés',len(K),'avec moteurs',sum(bool(a['mot']) for a in K))
    for r,t in rejets.items(): print('--',r,len(t),t[::max(1,len(t)//25)])
    o=sorted(((k,sorted(v[0]),len(v[1])) for k,v in S.items() if len(v[0])>=2),key=lambda x:-len(x[1]));print('familles officielles à ajouter',len(o));print([(k[0],k[1],v[0],v[-1],n) for k,v,n in o][:150])
