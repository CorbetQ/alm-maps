"""Constituer un cache de travail IGN limité aux tuiles habitées, sans les redistribuer."""
from pathlib import Path
from collections import Counter
import csv
import time
import sys
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed

sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'tests'))
import epoques_ign as ign

DATES = [1950, 1965, 1980, 2000, 2010, 1900]
def emprise(cache):
    with (cache/'empreintes.csv').open() as f:
        return Counter((int(float(x)//256),int(float(y)//256)) for _,_,x,y,*_ in csv.reader(f))

def lire(cache, an, x, y):
    p=cache/f'{an}/{x}-{y}.img'
    if p.exists():
        return
    q=ign.HISTORY/'fonds'/str(an)/'15'/str(x)/(str(y)+'.img')
    if q.exists():
        data=q.read_bytes()
    else:
        time.sleep(.48)
        data=ign.download(ign.url(an,15,x,y))
    ign.validate(data,(an,15,x,y))
    p.write_bytes(data)

def telecharger(cache, dates):
    grille=emprise(cache)
    for an in dates:
        (cache/str(an)).mkdir(exist_ok=True,parents=True)
    total=len(grille)*len(dates)
    erreurs=[]
    print(len(grille),sum(grille.values()),'constructions',total,'tuiles',flush=True)
    with ThreadPoolExecutor(12) as pool:
        travaux={pool.submit(lire,cache,an,x,y):(an,x,y)
                 for (x,y),_ in grille.most_common() for an in dates}
        for n,t in enumerate(as_completed(travaux),1):
            try:
                t.result()
            except Exception as e:
                erreurs.append(travaux[t])
                if len(erreurs)<=8:
                    print(travaux[t],str(e),flush=True)
            if n%200==0 or n==total:
                print(time.strftime('%H:%M:%S'),n,'sur',total,'erreurs',len(erreurs),flush=True)
    if erreurs:
        raise SystemExit(f'{len(erreurs)} tuiles à réessayer')

if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('cache',type=Path)
    args.add_argument('--dates',type=int,nargs='+',default=DATES)
    a=args.parse_args()
    telecharger(a.cache,a.dates)
