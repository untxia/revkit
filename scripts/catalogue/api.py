import subprocess,json,time
def api(host,params,essais=25):
    """Une requête à la fois ; attend le délai demandé par le serveur."""
    a=[]
    for k,v in params.items(): a+=['--data-urlencode',f'{k}={v}']
    for _ in range(essais):
        p=subprocess.run(['curl','-sS','-m','40','--compressed','-A','vehicle-catalogue-script/1.0 (python)','-w','\n%{http_code} %header{retry-after}',f'https://{host}/w/api.php',*a],capture_output=True,text=True)
        corps,_,fin=p.stdout.rpartition('\n');f=fin.split()
        if f and f[0]=='200':
            j=json.loads(corps)
            if 'error' not in j: return j
        time.sleep(min(int(f[1]) if len(f)>1 and f[1].isdigit() else 5,60)+.5)
    raise SystemExit('abandon '+p.stdout[-200:]+p.stderr)
