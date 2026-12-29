"""1. Télécharge les fichiers officiels (Licence Ouverte) ; LibreOffice convertit les anciens .xls."""
import glob,json,os,re,subprocess,zipfile
CACHE=os.environ.get('CACHE_CATALOGUE') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../.cache/catalogue')
A='https://www.data.gouv.fr/api/1/datasets/53ba4c07a3a729219b7bead3/'
def lire(u,o):
    os.makedirs(os.path.dirname(o),exist_ok=True)
    subprocess.run(['curl','-sSfL','-m','90','-o',o,u],check=True)
lire('https://data.ademe.fr/data-fair/api/v1/datasets/ademe-car-labelling/raw',CACHE+'/ademe/a.csv')
lire(A,CACHE+'/liste.json');vu=set()
for r in json.load(open(CACHE+'/liste.json'))['resources']:
    m=re.match(r'\[(\d{4})\]',r['title'])
    if not m or m[1] in vu or r['format']!='zip': continue # 2002 est en 7z : ignoré
    vu.add(m[1]);z=f'{CACHE}/zips/{m[1]}.zip';lire(r['url'],z)
    zipfile.ZipFile(z).extractall(f'{CACHE}/x/{m[1]}')
    if int(m[1])<=2011:
        subprocess.run(['soffice','--headless','--convert-to','csv:Text - txt - csv (StarCalc):59,34,76,1,,0,false,true,false,false,false,-1','--outdir',f'{CACHE}/csv/{m[1]}',*glob.glob(f'{CACHE}/x/{m[1]}/*.xls')],check=True,capture_output=True)
