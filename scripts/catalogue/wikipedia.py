"""3. Liste les modèles (Wikidata) et lit leur encadré sur Wikipédia en français."""
import json,os,subprocess
from marques import marque
CACHE=os.environ.get('CACHE_CATALOGUE') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../.cache/catalogue')
def sparql(q):
    p=subprocess.run(['curl','-sSfG','-m','60','-A','vehicle-catalogue-script/1.0 (python)','-H','Accept: application/sparql-results+json','https://query.wikidata.org/sparql','--data-urlencode','query='+q],capture_output=True,text=True,check=True)
    return json.loads(p.stdout)['results']['bindings']
Q='''SELECT ?m ?fr ?img WHERE { ?m wdt:P31 wd:%s. ?art schema:about ?m; schema:isPartOf <https://fr.wikipedia.org/>; schema:name ?fr. OPTIONAL { ?m wdt:P18 ?img }
FILTER NOT EXISTS { ?m wdt:P31 wd:Q850270 } FILTER NOT EXISTS { ?m wdt:P31 wd:Q90834785 } FILTER NOT EXISTS { ?m wdt:P31 wd:Q673687 } }'''
g={}
for x in sparql(Q%'Q3231690')+sparql(Q%'Q59773381'): g.setdefault(x['fr']['value'],x)
os.makedirs(CACHE+'/wd',exist_ok=True)
json.dump({'results':{'bindings':list(g.values())}},open(CACHE+'/wd/m.json','w'))
r=json.load(open(CACHE+'/wd/m.json'))['results']['bindings']
T={x['fr']['value'] for x in r}
S=sorted(t for t in T if marque(t)[0]);print(len(T),len(S))

o=CACHE+'/wd/wp.json';D=json.load(open(o)) if os.path.exists(o) else {}
S=[t for t in S if t not in D]
from api import api
C=[S[i:i+50] for i in range(0,len(S),50)]
for c in C:
    j=api('fr.wikipedia.org',dict(titles='|'.join(c),action='query',prop='revisions',rvprop='content',rvslots='main',rvsection=0,format='json',formatversion=2))
    for q in j['query']['pages']: D[q['title']]=q['revisions'][0]['slots']['main']['content'] if 'revisions' in q else ''
    json.dump(D,open(o,'w')); print(len(D),flush=True)
print('FINI')
