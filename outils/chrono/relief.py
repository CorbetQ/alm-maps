"""Restituer les niveaux de terrain sans l'empreinte des travaux postérieurs.

Exécution après eaux.mjs. Les limites des interventions sont données en WGS84.
Le résultat est une série de remplacements locaux en décimètres. Les grilles
de mesure originales restent intactes dans les quatre résolutions de l'atlas.
"""
from pathlib import Path
import argparse
from functools import lru_cache
import gzip
import json
import math
import struct
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as ndi

ICI=Path(__file__).resolve().parent
ATLAS=ICI.parents[1]/'app/src/main/assets/atlas'
R=6378137*math.cos(math.radians(47.47))
NORD=math.asinh(math.tan(math.radians(47.47)))
SPEC={}
for nom in ('terrain','deniveles'):
    rep=ATLAS/('data/terrain' if nom=='terrain' else nom)
    for k,g in json.loads((rep/('terrain.json' if nom=='terrain' else 'grilles.json')).read_text()).items():
        SPEC[nom+'/'+k]=dict(g,rep=rep,code=k)

def proj(p):
    return R*math.radians(p[0]+.555),R*(NORD-math.asinh(math.tan(math.radians(p[1]))))

def tuiles(g):
    for j in range(g['ny']):
        for i in range(g['nx']):
            x,y=i*g['cw'],j*g['ch']
            yield j*g['nx']+i,x,y,min(g['cw']+1,g['width']-x),min(g['ch']+1,g['height']-y)

@lru_cache(None)
def original(cle):
    g=SPEC[cle]
    a=np.full((g['height'],g['width']),-1,dtype='<i2')
    for n,x,y,w,h in tuiles(g):
        buf=gzip.decompress((g['rep']/f"{g['code']}-{n}.bin").read_bytes())
        q=np.frombuffer(buf,dtype='<i2').reshape(h,w).cumsum(axis=0,dtype='<i2')
        region=a[y:y+h,x:x+w]
        assert np.all((region==-1)|(region==q)),(cle,n)
        region[:]=q
    return a

def coord(g,rect):
    x,y,x1,y1=rect
    i=max(0,math.ceil((x-g['x'])/g['step']))
    j=max(0,math.ceil((y-g['y'])/g['step']))
    u=min(g['width'],math.floor((x1-g['x'])/g['step'])+1)
    v=min(g['height'],math.floor((y1-g['y'])/g['step'])+1)
    if i>=u or j>=v:
        return None
    return i,j,u,v

def interpolation(cle,x,y):
    g=SPEC[cle]
    pts=[(y-g['y'])/g['step'],(x-g['x'])/g['step']]
    return ndi.map_coordinates(original(cle),pts,order=1,output='float32',cval=-1)

def pentes(z,masque):
    """Prolongement harmonique multirésolution. Les terres hors chantier sont fixes."""
    z=z.astype('float32')
    if not masque.any():return z
    tranche=np.s_[::2,::2]
    if min(z.shape)>30 and masque.sum()>600:
        petit=ndi.maximum_filter(masque,3)[tranche]
        # Préserver le bord fixe à chaque niveau, y compris au niveau
        # grossier où une maille peut dépasser la marge d'étude.
        petit[[0,-1],:]=False
        petit[:,[0,-1]]=False
        brut=pentes(z[tranche],petit)
        surface=ndi.affine_transform(brut,np.eye(2)*.5,output_shape=z.shape,order=1,mode='nearest')
        z[masque]=surface[masque]
        n=22
    else:
        z[masque]=np.mean(z[~masque])
        n=130
    # Voisinage à quatre directions, sans traverser les limites des dalles.
    ij=np.where(masque)
    t=z.ravel()
    ids=ij[0]*z.shape[1]+ij[1]
    d=z.shape[1]
    for _ in range(n):
        t[ids]=.25*(t[ids-d]+t[ids+d]+t[ids-1]+t[ids+1])
    return z

def rampe(v):
    u=np.clip(v,0,1)
    return u*u*(3-2*u)

def champ(zones,eaux,pas,conserver=()):
    # Une seule surface continue par chantier, avant redécoupage des tuiles.
    lignes=[(q,np.array(list(map(proj,q['ligne'])))) for q in zones]
    points=np.concatenate([p for q,p in lignes])
    marge=int(max(q['rayon'] for q,p in lignes)+120)
    x,y=(np.floor(points.min(axis=0)/pas)*pas-marge).astype(int)
    w,h=(np.ceil((points.max(axis=0)+marge-[x,y])/pas).astype(int)+1)
    rect=(x,y,x+(w-1)*pas,y+(h-1)*pas)
    def pixels(P):
        return [((X-x)/pas,(Y-y)/pas) for X,Y in P]
    eau=Image.new('1',(w,h))
    dess=ImageDraw.Draw(eau)
    for bounds,rings in eaux:
        if bounds[2]>=x and bounds[3]>=y and bounds[0]<=rect[2] and bounds[1]<=rect[3]:
            # Inclure les îlots par prudence. Les contours ne sont pas altérés.
            for ring in rings:
                if len(ring)>2:dess.polygon(pixels(ring),1)
    interdit=ndi.maximum_filter(np.asarray(eau),3)
    poids=np.zeros((h,w),'float32')
    somme=np.zeros_like(poids)
    cote=np.zeros_like(poids)
    for q,ligne in lignes:
        r=q['rayon']
        assert r>pas*2 and r<=400
        for (u,v),(a,b) in zip(ligne,ligne[1:]):
            if a==u and b==v:continue
            i,j=np.floor((np.minimum([u,v],[a,b])-[x,y]-r)/pas).astype(int)
            U,V=np.ceil((np.maximum([u,v],[a,b])-[x,y]+r)/pas).astype(int)+1
            X=np.arange(i,U)*pas+x-u
            Y=(np.arange(j,V)*pas+y-v)[:,None]
            t=np.clip((X*(a-u)+Y*(b-v))/((a-u)**2+(b-v)**2),0,1)
            dist=np.hypot(X-t*(a-u),Y-t*(b-v))
            rayon=rampe((r-dist)/(.35*r))
            box=np.s_[j:V,i:U]
            poids[box]=np.maximum(poids[box],rayon)
            if 'cote' in q:
                s=rayon**2
                cote[box]+=q['cote']*10*s
                somme[box]+=s
    if not np.any(poids):raise ValueError('emprise vide')
    # Les berges documentées ont leur propre profil. Les autres ouvrages
    # n'utilisent ni le lit d'une rivière, ni le bas d'un canal comme cote.
    if not np.any(somme):
        # Inclure le pied des talus et les petites poches isolées entre
        # bretelles. Garder les îlots agricoles plus étendus, ainsi que les
        # abords du lit mineur. La transition est extérieure à la chaussée.
        noyau=poids>0
        # Plateformes visibles sur la vue de 2008, encore agricoles en
        # 2002. Le terre-plein compris entre les voies a également changé.
        if any(q['id']=='beaucouze-d775' for q in zones):
            plateaux=Image.new('1',(w,h))
            dessin=ImageDraw.Draw(plateaux)
            for anneau in [
               [(-.62792,47.49403),(-.62482,47.49479),(-.62354,47.49473),
                (-.62275,47.49468),(-.61910,47.49498),(-.61775,47.4946),
                (-.61829,47.49384),(-.62126,47.49331),(-.62247,47.49337),
                (-.62404,47.49357),(-.62612,47.49344),(-.62780,47.49346)],
               [(-.69057,47.46580),(-.68876,47.46651),(-.68656,47.46652),
                (-.68648,47.46562),(-.68896,47.46522),(-.69035,47.46537)]
            ]:
                dessin.polygon(pixels(map(proj,anneau)),1)
            for u,v,a,b in [(-5288,-2761,-5225,-2716),(-5016,-2594,-4961,-2522)]:
                dessin.rectangle(pixels([(u-4,v-4),(a+4,b+4)]),1)
            # ALC-002. L’ancienne route longeait des parcelles rurales.
            # Interpoler aussi le fond des bassins et les deux giratoires.
            for u,v,a,b in [(-811,-3018,-765,-2912),(-737,-2994,-702,-2958),
                            (-717,-2769,-683,-2735)]:
                dessin.rectangle(pixels([(u,v),(a,b)]),1)
            noyau|=np.asarray(plateaux)
        vides=ndi.binary_fill_holes(noyau)&~noyau
        ids,n=ndi.label(vides)
        if n:
            petit=np.bincount(ids.ravel())*pas**2<7000
            petit[0]=False
            noyau|=petit[ids]
        # Le pas du profil vaut 2 m. Élargissement progressif de 14 m
        # pour éviter une rupture de pente visible sur les flancs.
        poids=noyau.astype('float32')
        front=noyau
        for distance in range(1,8):
            front=ndi.maximum_filter(front,3) if distance%3 else ndi.binary_dilation(front)
            np.maximum(poids,rampe(1-distance/8)*front,out=poids)
    if conserver:
        # La RN 260 est déjà en service aux deux derniers repères avant
        # l'A87. Protéger ses chaussées et fondre la correction à leur bord.
        route=Image.new('1',(w,h))
        d=ImageDraw.Draw(route)
        for q in conserver:
            d.line(pixels(map(proj,q['ligne'])),fill=1,width=1)
        if route.getbbox():
            distance=ndi.distance_transform_edt(~np.asarray(route))*pas
            poids*=rampe((distance-12)/9)
    poids[interdit]=0
    Y,X=np.mgrid[y:rect[3]+1:pas,x:rect[2]+1:pas].astype('float32')
    z=interpolation('deniveles/metro',X,Y)
    for cle in ('deniveles/angers','deniveles/centre'):
        g=SPEC[cle]
        if coord(g,rect):
            hd=interpolation(cle,X,Y)
            np.copyto(z,hd,where=hd>=0)
    del X,Y
    assert np.all(z[poids>0]>=0)
    calc=poids>0
    if (somme[calc]>0).all():
        futur=np.where(calc,cote/np.maximum(somme,1e-12),z)
        # Exclure les hauts murs et les escarpements en bord de château.
        poids*=rampe((55-(z-futur))/22)
    else:
        futur=pentes(z,calc)
        # Les cotes explicites, lorsqu'il y en a, sont prioritaires.
        futur=np.where(somme>0,cote/np.maximum(somme,1e-12),futur)
    return rect,poids,futur,interdit

def traiter(cache,entrees):
    eaux=[]
    for l in (cache/'eaux.ndjson').read_text().splitlines():
        surface,rings=json.loads(l)
        x,y=zip(*(q for r in rings for q in r))
        # Les formes 2198 et 2549 sont des bassins de l'échangeur de la
        # D 775. Eux aussi sont postérieurs à la mosaïque IGN de 2002.
        u,v=(min(x)+max(x))/2,(min(y)+max(y))/2
        if (surface==2105 and -813<u<-764 and -3021<v<-2910 or
            surface==2198 and -5300<u<-5210 and -2770<v<-2705 or
            surface==2549 and -5030<u<-4950 and -2605<v<-2510):
            continue
        eaux.append(((min(x),min(y),max(x),max(y)),rings))
    operations=[]
    for nom in entrees:
        param=json.loads((ICI/(nom+'.json')).read_text())
        for fin in sorted({v['fin'] for v in param}):
            zones=[v for v in param if v['fin']==fin]
            pas=1 if nom=='berges' else 2
            proteger=[q for q in param if q['id'] in (
                'haute-perche-nord','aubance-grand-pressoir','aubance-murs','aubance-ancienne-rn260')
                and q['fin']<fin]
            rect,poids,futur,interdit=champ(zones,eaux,pas,proteger)
            print(nom,fin,rect,round((poids>0).sum()*pas**2/1e4,1),'ha',flush=True)
            operations.append((nom,fin,rect,poids,futur,interdit,pas))
    ecrire(operations,cache)

def ecrire(operations,cache,sortie='relief-temps.bin',statistiques='relief.csv'):
    infos=[]
    bloc=bytearray()
    rapport=[]
    for cle,g in SPEC.items():
        # L'ordre garantit que les zones dont la date de fin est la plus
        # ancienne priment dans un recouvrement, à la date concernée.
        for nom,fin,rect,poids,cible,interdit,pas in sorted(operations,key=lambda a:-a[1]):
            xy=coord(g,rect)
            if not xy:continue
            x,y,x1,y1=xy
            ancien=original(cle)[y:y1,x:x1]
            j,i=np.mgrid[y:y1,x:x1].astype('float32')
            uv=[(g['y']+j*g['step']-rect[1])/pas,(g['x']+i*g['step']-rect[0])/pas]
            p=ndi.map_coordinates(poids,uv,order=1)
            nouveau=ndi.map_coordinates(cible,uv,order=1)
            veto=ndi.map_coordinates(interdit,uv,order=0)
            p[(ancien<0)|veto]=0
            modif=np.rint(ancien+p*(nouveau-ancien)).astype('<i2')
            change=modif!=ancien
            delta=modif[change].astype(int)-ancien[change]
            if not delta.size:continue
            assert np.max(np.abs(delta))<350
            assert not np.any(change&veto) and np.all(modif[change]>0)
            rapport.append([nom,fin,cle,g['step'],len(delta),delta.min()/10,delta.max()/10,
                            round(np.mean(np.abs(delta))/10,2),int((np.abs(delta)>=10).sum())])
            for n,u,v,w,h in tuiles(g):
                if u>=x1 or v>=y1 or u+w<=x or v+h<=y:continue
                ys,xs=np.where(change[max(v-y,0):v+h-y,max(u-x,0):u+w-x])
                if not len(xs):continue
                xs+=max(u-x,0)
                ys+=max(v-y,0)
                ids=(ys+y-v)*w+xs+x-u
                mots=np.where(np.diff(ids)>1)[0]+1
                debut=len(bloc)//2
                valeurs=modif[ys,xs]
                for a,b in zip(np.r_[0,mots],np.r_[mots,len(ids)]):
                    bloc.extend(struct.pack('<IH',int(ids[a]),int(b-a)))
                    bloc.extend(valeurs[a:b].tobytes())
                infos.append([f'{cle}-{n}',int(fin),w*h,debut,len(bloc)//2])
    meta=json.dumps(infos,separators=(',',':')).encode()
    if len(meta)%2:meta+=b' '
    paquet=struct.pack('<I',len(meta))+meta+bloc
    fichier=ATLAS/sortie
    fichier.write_bytes(gzip.compress(paquet,compresslevel=9,mtime=0))
    print(len(infos),'blocs',len(paquet),'octets, gzip',fichier.stat().st_size)
    bilan=['zone;fin;grille;pas_m;noeuds_modifies;minimum_m;maximum_m;moyenne_absolue_m;au_moins_1_m']
    for row in rapport:
        bilan.append(';'.join(str(v) for v in row))
    (cache/statistiques).write_text('\n'.join(bilan)+'\n')

if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('cache',type=Path)
    args.add_argument('zones',nargs='*',default=['a11','berges','chantier','vrigne'])
    a=args.parse_args()
    traiter(a.cache,a.zones)
