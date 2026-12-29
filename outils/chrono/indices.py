"""Contexte urbain des volumes non datés. Traitement hors ligne, aucune inférence sur le téléphone."""
import argparse
from pathlib import Path
import os
for k in ('OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS'):
    os.environ[k]='2'

import numpy as np
from PIL import Image
from sklearn.ensemble import HistGradientBoostingClassifier
from vues import DATES

ROOT=Path(__file__).resolve().parents[2]
DEST=ROOT/'app/src/main/assets/atlas'
# Marge sur les deux bornes de chaque série locale, cf IGN.md.
# Les dates proches des prises de vue sont écartées des références.
BORNES=[(1944,1956),(1961,1985),(1976,1998),(1996,2007),(2004,2014)]

def mesures(p,x,y):
    with Image.open(p) as im:
        rgb=np.asarray(im.convert('RGBA'),dtype=np.float32)
    l=(rgb[:,:,0]*.299+rgb[:,:,1]*.587+rgb[:,:,2]*.114)
    r=np.arange(-6,7)
    a=np.clip(x[:,None]+r,0,255)
    b=np.clip(y[:,None]+r,0,255)
    g=l[b[:,:,None],a[:,None,:]]
    # Écarter chaque fenêtre touchant une lacune de mosaïque, même quand
    # les autres fenêtres de la tuile sont correctement renseignées.
    disponible=rgb[b[:,:,None],a[:,None,:],3].min(axis=(1,2))==255
    if p.parent.name=='1900':
        # Les inscriptions ou limites sombres de la carte ancienne invitent à
        # s'abstenir. On ne déduit jamais de date de construction de cette carte.
        return ((np.percentile(g,3,(1,2))<137)|~disponible)[:,None].astype('float32')
    c=rgb[:,:,1]-rgb[:,:,0]
    vert=c[b[:,:,None],a[:,None,:]]
    sortie=[]
    for i in [2,4,6]:
        bloc=g[:,6-i:7+i,6-i:7+i]
        couleur=vert[:,6-i:7+i,6-i:7+i]
        du=np.abs(np.diff(bloc,axis=1))
        dv=np.abs(np.diff(bloc,axis=2))
        d=(1,2)
        sortie.extend([bloc.std(d),bloc.max(d)-bloc.min(d),
                       du.mean(d)+dv.mean(d),np.maximum(du.max(d),dv.max(d)),
                       np.minimum(du.mean(d),dv.mean(d)),couleur.mean(d),couleur.std(d)])
    mesures=np.stack(sortie,axis=1)
    mesures[~disponible]=np.nan
    return mesures

def extraire(cache,bat,annee):
    x,y=bat[:,2:4].T.astype('int64')
    dest=cache/f'indices-{annee}.npy'
    if dest.exists():
        return np.load(dest)
    code=(x//256)*32768+y//256
    result=np.empty((len(x),1 if annee==1900 else 21),dtype='float32')
    ordre=np.argsort(code)
    for ix in np.split(ordre,np.nonzero(np.diff(code[ordre]))[0]+1):
        p=cache/f'{annee}/{x[ix[0]]//256}-{y[ix[0]]//256}.img'
        result[ix]=mesures(p,x[ix]%256,y[ix]%256)
    np.save(dest,result)
    return result

def apprendre(cache,bat):
    ids,dates,x,y,w,h,premier=bat.T
    assert len(set(ids))==len(ids)==165383
    # Toutes les constructions d'une même tuile restent dans le même lot.
    controle=((x//256)*31+(y//256)*17)%5==0
    interieur=(np.minimum.reduce([x%256,255-x%256,y%256,255-y%256])>=6)
    retrait=np.zeros(len(ids),'uint8')
    etat=extraire(cache,bat,1900)[:,0]
    stats=[]
    for no,an in enumerate(DATES[:-1]):
        debut,fin=BORNES[no]
        valeurs=extraire(cache,bat,an)
        connu=np.isfinite(valeurs[:,0])&interieur&(dates>0)&((dates<=debut)|(dates>=fin))
        cible=dates>=fin
        ajuster=connu&~controle
        modele=HistGradientBoostingClassifier(max_iter=70,max_leaf_nodes=15,min_samples_leaf=65,
            l2_regularization=2,random_state=49,early_stopping=False,class_weight="balanced")
        modele.fit(valeurs[ajuster],cible[ajuster])
        score=modele.predict_proba(valeurs)[:,1]
        # Le manque de contraste doit aussi s'observer directement à proximité
        # du bâtiment. Pas de correction en bord de tuile ni sur un grand hangar.
        calme=(valeurs[:,0]<19)&(valeurs[:,7]<24)
        suspect=(score>=.971)&interieur&calme
        eligibles=(dates==0)&suspect&(np.maximum(w,h)<=15)
        # 1949 seule ne permet pas de trancher pour 1900. L'état-major
        # sert de veto supplémentaire là où son dessin est dense.
        if no==0:
            retrait[eligibles&(etat==0)]=1
        retrait[eligibles]|=2<<no
        # Protéger les situations où l'absence de 1949 pourrait résulter de
        # destructions. Pas de purge rétrospective des secteurs bombardés.
        test=controle&connu
        retenu=suspect&test
        stats.append([an,ajuster.sum(),test.sum(),retenu.sum(),(retenu&cible).sum(),(retenu&~cible).sum(),eligibles.sum()])
        print(*stats[-1],flush=True)
    # Dès qu'un milieu potentiellement bâti est observé, ne plus faire
    # disparaître le volume lors d'une seule prise de vue peu contrastée.
    # Les corrections forment un préfixe continu des cinq séries aériennes.
    # Le filtre de 90 m s'applique d'abord. Commencer seulement lorsque
    # celui-ci aurait effectivement affiché le bâtiment pour la première fois.
    retrait[premier<0]=0
    for i in range(6):
        retrait[(premier==i)&((retrait&(1<<i))==0)]=0
        debut=(premier==i)&(retrait>0)
        retrait[debut]|=(1<<i)-1
    for i in range(1,6):
        retrait[(retrait&(1<<(i-1)))==0]&=np.uint8(255^(1<<i))
    # Protéger la dernière époque seule, le vol local est antérieur à 2010.
    retrait[premier==5]=0
    selection=np.where(retrait>0)[0]
    selection=selection[np.argsort(ids[selection])]
    libelle='serie;apprentissage;controle;retraits_temoins;posterieures;anciennes;indications_brutes'
    np.savetxt(cache/'validation.csv',stats,delimiter=';',header=libelle,comments='',fmt='%i')
    print('Indications conservées',[(int(v),int((retrait==v).sum())) for v in np.unique(retrait)])
    assert np.all(dates[selection]==0)
    # 26 bits pour les identifiants de cet atlas, 6 pour les millésimes.
    assert ids.max()<2**26
    paquet=ids[selection].astype('uint32')*64+retrait[selection]
    (DEST/'indices-temps.bin').write_bytes(paquet.astype('<u4').tobytes())

if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('cache',type=Path)
    p=args.parse_args()
    apprendre(p.cache,np.loadtxt(p.cache/'empreintes.csv',delimiter=','))
