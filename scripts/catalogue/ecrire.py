"""6. Écrit src/catalogue/*.json et la photo des fiches avec vidéos."""
import os
CACHE=os.environ.get('CACHE_CATALOGUE') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../.cache/catalogue')
import sys;ARG=sys.argv[1:];sys.argv=['x']
import json,re,html,os,urllib.parse,collections,glob
import croiser
from croiser import *
P=json.load(open(CACHE+'/wd/ph.json'))
DEST=ARG[0] if ARG else os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/catalogue')
def slugifie(s): return re.sub(r'[^a-z0-9]+','-',plat(s).replace('+',' plus').lower()).strip('-')
def photo(url):
    if not url: return None
    t='File:'+urllib.parse.unquote(url.split('/')[-1]).replace('_',' ');i=P.get(t)
    if not i or 'thumburl' not in i or not re.search(r'\.(jpe?g|png|webp)$',t,re.I): return None
    if re.search(r'interior|int[ée]rieur|innenraum|cockpit|dashboard|logo|engine|moteur|motor\b|badge|emblem|steering',t,re.I): return None
    x={k:v.get('value','') for k,v in i.get('extmetadata',{}).items()}
    au=x.get('Attribution') or x.get('Artist') or ''
    au=re.sub(r'\s+',' ',html.unescape(re.sub(r'<style.*?</style>|<[^>]+>',' ',au,flags=re.S))).strip()
    li=x.get('LicenseShortName','').strip()
    if not au or not li or not re.match(r'(CC|Public domain|Domaine public|Attribution|FAL|Copyrighted free use|No restrictions)',li,re.I): return None
    if len(au)>80: au=au[:77].rstrip()+'…'
    r=dict(src=i['thumburl'].split('?')[0].replace('//thumb.','//upload.'),largeur=i['thumbwidth'],hauteur=i['thumbheight'],page=i['descriptionurl'],auteur=au,licence=li)
    u=x.get('LicenseUrl','')
    if u: r['lienLicence']=('https:'+u) if u.startswith('//') else u.replace('http://','https://')
    return r
MODELES=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/content/modeles/')
# Photos choisies à la main, quand celle de Wikipédia n'est pas belle : adresse de la fiche -> photo
CHOISIES=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'photos_choisies.json'),encoding='utf-8'))
C=collections.defaultdict(list);pris=set();MAN={}
def ajouter(mar,nom,**k):
    s=slugifie(mar+' '+nom)
    if s in pris: s+='-'+str(k['debut'])
    if s in pris: return
    if s in CHOISIES: k['photo']=CHOISIES[s]
    pris.add(s);C[mar].append({kk:v for kk,v in dict(slug=s,nom=nom,**k).items() if v is not None})
for a in sorted(K,key=lambda a:a['titre']):
    ph=photo(a['img']) or photo(a['img2'])
    if a['titre'] in MANUEL:
        MAN[MANUEL[a['titre']]]=ph;fic=json.load(open(MODELES+MANUEL[a['titre']]+".json"))
        if (a['fin'] or NOW)>fic['fin']:
            ajouter(a['marque'],f"{a['nom']} (depuis {fic['fin']})",debut=fic['fin'],fin=a['fin'],wikipedia=a['titre'],france=True,photo=ph,moteurs=[])
        continue
    nom=a['nom']
    nom=re.sub(r'\s*\((modèle|automobile|routière)\)','',nom)
    if nom.startswith('('): nom=a['marque']+' '+nom
    ajouter(a['marque'],nom,debut=a['debut'],fin=a['fin'],wikipedia=a['titre'],france=bool(a['vu']),photo=ph,moteurs=lst(a['mot']))
# familles officielles : le nom bien écrit vient de Wikidata ou du libellé officiel
TIT=collections.defaultdict(dict)
for t in IMG:
    b,n=marque(t)
    if b and '(' not in n: TIT[b].setdefault(plat(n).replace(' ',''),t)
foset={(MM(ma),prefixes(MM(ma),fo)) for _,ma,fo,*_ in rows if fo and MM(ma)}
fait=set();sup=[]
GR={(m,n) for (m,n),v in S.items() if len(v[0])>=3}
S2={}
for (m,n),v in S.items():
    t=n.split();b=next((x for i in range(1,len(t)) if (m,x:=' '.join(t[:i])) in GR and not x.isdigit()),n)
    w=S2.setdefault((m,b),[set(),collections.defaultdict(collections.Counter),''])
    w[0]|=v[0]
    for q,c in v[1].items(): w[1][q].update(c)
S=S2
for (mar,n),(ed,mot,_) in sorted(S.items(),key=lambda x:-len(x[1][0])):
    k=n.replace(' ','')
    if len(ed)<3 or (mar,k) in fait: continue
    t=TIT[mar].get(k)
    if not t and (mar,n) not in foset: continue
    if not t and re.search(r'4X4|TPMR|\bLIMOUSINE\b|HYBRID',n): continue
    fait.add((mar,k))
    # rassemble les graphies « I 30 » et « I30 »
    mm=collections.defaultdict(collections.Counter);e2=set()
    for (m2,n2),(ed2,mo2,_) in S.items():
        if m2==mar and n2.replace(' ','')==k:
            e2|=ed2
            for q,c in mo2.items(): mm[q].update(c)
    nom=marque(t)[1] if t else ' '.join(w if len(w)<4 or re.search(r'\d',w) else w.capitalize() for w in n.split())
    ajouter(mar,nom,debut=min(e2),fin=None if max(e2)==2022 else max(e2),france=True,photo=photo(IMG[t]) if t else None,moteurs=lst(mm));sup.append(f'{mar} {nom}')
os.makedirs(DEST,exist_ok=True)
for f in glob.glob(DEST+'/*.json'): os.remove(f)
for m,l in C.items():
    l.sort(key=lambda x:x['slug'])
    open(f'{DEST}/{slugifie(m)}.json','w').write('{\n  "marque": '+json.dumps(m,ensure_ascii=False)+',\n  "modeles": [\n'+',\n'.join('    '+json.dumps(x,ensure_ascii=False) for x in l)+'\n  ]\n}\n')
T=[x for l in C.values() for x in l]
print('marques',len(C),'voitures',len(T),'photos',sum('photo' in x for x in T),'moteurs>0',sum(bool(x['moteurs']) for x in T),'france',sum(x['france'] for x in T),'motorisations',sum(len(x['moteurs']) for x in T))
print('ajouts officiels',len(sup),sup)
for f,ph in MAN.items():
    if not ph: continue
    d=json.load(open(MODELES+f+'.json'));n={}
    for k,v in d.items():
        if k=='photo': continue
        if k=='moteurs': n['photo']=ph
        n[k]=v
    open(MODELES+f+'.json','w').write(json.dumps(n,ensure_ascii=False,indent=2)+'\n')
