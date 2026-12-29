"""5. Lit l'auteur et la licence de chaque photo sur Wikimedia Commons."""
import os
CACHE=os.environ.get('CACHE_CATALOGUE') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../.cache/catalogue')
import sys;sys.argv=['x']
import json,re,html,os,urllib.parse
import croiser
from api import api
o=CACHE+'/wd/ph.json';P=json.load(open(o)) if os.path.exists(o) else {}
N={(m,n.replace(' ','')) for m,n in croiser.S}
F=sorted({'File:'+urllib.parse.unquote(a['img'].split('/')[-1]).replace('_',' ') for a in croiser.K if a['img']}|{'File:'+urllib.parse.unquote(u.split('/')[-1]).replace('_',' ') for t,u in croiser.IMG.items() if u and (lambda m:m[0] and any((m[0],k) in N for k in [croiser.plat(m[1]).replace(' ','')]))(croiser.marque(t))}-set(P))
print(len(F),'à lire',flush=True)
for i in range(0,len(F),50):
    c=F[i:i+50]
    j=api('commons.wikimedia.org',dict(action='query',titles='|'.join(c),prop='imageinfo',iiprop='url|extmetadata|size',iiurlwidth='960',iiextmetadatafilter='Artist|LicenseShortName|LicenseUrl|Attribution|ImageDescription|Credit',iiextmetadatalanguage='fr',format='json',formatversion=2,redirects=1))
    nr={n['to']:n['from'] for n in j['query'].get('redirects',[])}
    for q in j['query']['pages']:
        P[nr.get(q['title'],q['title'])]=(q.get('imageinfo') or [None])[0]
    for t in c: P.setdefault(t,None)
    json.dump(P,open(o,'w'));print(len(P),flush=True)
print('FINI')
