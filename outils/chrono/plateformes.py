"""Restituer les abords des constructions postérieures à la visite.
Les observations mesurent la présence possible d'une surface ouverte et non l'altitude.
Travail sur champs continus avant découpage selon le tuilage de l'atlas.
"""
from pathlib import Path
import math, json, csv, gzip, argparse, struct
from collections import Counter
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
from relief import SPEC,ATLAS,ICI,R,NORD,original,proj,pentes,rampe,tuiles
DATES=[1900,1950,1965,1980,2000,2010]
G=SPEC['deniveles/metro']
X,Y,S=G['x'],G['y'],G['step']
L,H=G['width'],G['height']
U=2*math.pi*R/2**23
def convertir(p):
    return [(int((x-X+S/2)//S),int((y-Y+S/2)//S)) for x,y in p]
def wgs(x,y):
    return [round(math.degrees(x/R)-.555,7),round(math.degrees(math.atan(math.sinh(NORD-y/R))),7)]

def supports(cache):
    # Le repère 1965 ne signifie pas que le cliché soit de 1965.
    # Écarter toute construction voisine des années de prise de vue.
    bat=np.loadtxt(cache.parent/'empreintes.csv',delimiter=',')
    ident,d,u,v,w,h,_=bat.T
    assert len(set(ident))==len(ident)==165383
    ok=(np.maximum(w,h)<=38)&(w*h>=6)&(np.minimum.reduce([u%256,255-u%256,v%256,255-v%256])>=6)
    dernier=np.zeros(len(d),'uint8')
    etat=np.load(cache.parent/'indices-1900.npy')[:,0]
    # Pré-1914, ne retenir aucun terrassement déduit de l'état-major seul.
    # Le cliché de 1949 doit aussi indiquer un espace ouvert.
    for i,(an,limite) in enumerate([(1950,1955),(1965,1981),(1980,1994),(2000,2004),(2010,2013)]):
        f=np.load(cache.parent/f'indices-{an}.npy')
        vide=(f[:,0]<19)&(f[:,7]<25)&ok
        if i==0:dernier[vide&(d>=1910)&(etat==0)]=1
        dernier[vide&(d>=limite)]=2+i
    return dict(zip(ident.astype(int),dernier))

def terrain(cache):
    limite=supports(cache)
    encre=Image.new('L',(L,H))
    libre=Image.new('L',(L,H))
    p=ImageDraw.Draw(encre);b=ImageDraw.Draw(libre)
    for row in (cache.parent/'eaux.ndjson').read_text().splitlines():
        _,polys=json.loads(row)
        # Les contours MVT sont orientés dans le repère écran. Une île est
        # un trou du fleuve. Construire le masque par objet pour ne jamais
        # effacer un éventuel étang dessiné dans son île.
        if len(polys)==1:
            if len(polys[0])>2:b.polygon(convertir(polys[0]),255)
            continue
        coords=[convertir(pol) for pol in polys if len(pol)>2]
        if not coords:continue
        xx,yy=zip(*(p for pol in coords for p in pol));x0,y0=min(xx),min(yy)
        eau=Image.new('1',(max(xx)-x0+1,max(yy)-y0+1));stylo=ImageDraw.Draw(eau)
        for pol in coords:
            cote=sum(x*v-u*y for (x,y),(u,v) in zip(pol,pol[1:]+pol[:1]))
            stylo.polygon([(x-x0,y-y0) for x,y in pol],int(cote>0))
        libre.paste(255,(x0,y0,x0+eau.width,y0+eau.height),eau)
    entrees=[]
    with (cache/'assises.ndjson').open() as f:
        for ligne in f:
            code,polys=json.loads(ligne)
            if code<0:
                for pol in polys:b.line(convertir(pol),255,width=3)
            elif limite[code]:
                entrees.append((limite[code],code,polys))
            else:
                for pol in polys:
                    if len(pol)>2:b.polygon(convertir(pol),110)
    # Les trois chantiers reconstitués par coupes ont toujours priorité.
    for nom in ['a11','berges','chantier']:
        for q in json.loads((ICI/(nom+'.json')).read_text()):
            b.line(convertir(map(proj,q['ligne'])),255,width=2*math.ceil((q['rayon']+17)/S)+1)
    for fin,_,polys in sorted(entrees):
        for pol in polys:
            if len(pol)>2:p.polygon(convertir(pol),int(fin))
    # Béhuard. Ce terre-plein isolé en bord de pré est absent des
    # mosaïques jusqu'en 2002. Le relief est visible sur la couverture 2008.
    # Les bords de Loire et le chemin voisin restent des contraintes.
    p.polygon(convertir([(-6925,10004),(-6885,9960),(-6867,9968),
                         (-6871,10003),(-6893,10033),(-6914,10024)]),5)
    print(len(entrees),'emprises de travail',flush=True)
    # Marge extérieure aux bâtiments. Garder les points voisins du plan
    # d'eau, les grands axes, le chemin de fer et les maisons environnantes.
    champ=ndi.maximum_filter(np.asarray(encre),size=7)
    interdit=ndi.maximum_filter(np.asarray(libre),size=3)
    champ[interdit>0]=0
    z=original('deniveles/metro')
    champ[ndi.minimum_filter(z,3)<0]=0
    champ[:2]=champ[-2:]=0
    champ[:,:2]=champ[:,-2:]=0
    # Les plateformes sont estimées uniquement sur les groupes de plus
    # de 40 cellules, jamais le long d'un mur isolé ou d'une falaise.
    groupes,n=ndi.label(champ>0)
    nt=np.bincount(groupes.ravel())
    masque=nt[groupes]>=40
    champ[~masque]=0
    del groupes,masque,interdit
    cible=pentes(z,champ>0)
    # Un gros écart peut indiquer une rupture naturelle. Ne pas extrapoler
    # plus de 4 m. Diminuer progressivement la correction dès 2,5 m.
    confiance=rampe((40-np.abs(cible-z))/15)
    print(n,'groupes, cellules',np.count_nonzero(champ),flush=True)
    np.savez(cache/'terrain.npz',champ=champ,cible=cible,confiance=confiance)
    return champ,cible,confiance

def encoder(cache,champ,cible,confiance):
    meta=[];bloc=bytearray()
    regions=json.loads((ATLAS/'data/territoire.json').read_text())['cities']
    codes=[v['code'] for v in regions]
    grille=Image.new('L',(L,H))
    dessin=ImageDraw.Draw(grille)
    for n,v in enumerate(regions,1):
        for ring in v['border']:
            if len(ring)>2:dessin.polygon(convertir(map(proj,ring)),n)
    secteur=np.asarray(grille)
    champ[secteur==0]=0
    gardes=ndi.minimum_filter(champ,size=3)
    centre=ndi.minimum_filter(champ,size=5)
    # Le profil final utilise 3 poids croissants au pied du talus.
    # Recalculer les marges à chaque date. L'assemblage est indépendant
    # du nombre de tuiles visibles, y compris au niveau 25 m.
    stats=[]
    scenes={}
    for cle,g in SPEC.items():
        z=original(cle)
        p=g['step']
        total=0
        for n,x,y,w,h in tuiles(g):
            u=(g['x']+(x+np.arange(w))*p-X)/S
            v=(g['y']+(y+np.arange(h))*p-Y)/S
            if not np.any(champ[max(0,int(v[0])-1):int(v[-1])+2,max(0,int(u[0])-1):int(u[-1])+2]):continue
            zone=np.s_[y:y+h,x:x+w]
            avant=z[zone]
            lignes,colonnes=np.meshgrid(v,u,indexing='ij')
            indices=np.array([lignes,colonnes])
            j=(v+.5).astype(int).clip(0,H-1)[:,None]
            i=(u+.5).astype(int).clip(0,L-1)[None,:]
            masque=champ[j,i]>0
            if not np.any(masque):continue
            index=indices[:,masque]
            # Bilinéaire jusque sur les bords. Un jour de maille dans le
            # masque des cours d'eau reste intouché, y compris à 1 m.
            ap=avant[masque]
            c=ndi.map_coordinates(cible,index,order=1)
            f=ndi.map_coordinates(confiance,index,order=1)
            f*=rampe((42-np.abs(c-ap))/16)
            f[ap<=0]=0
            precedent=ap
            for fin in range(6,0,-1):
                def prendre(q):
                    # Interpoler les 4 voisins du masque au point lu.
                    yy,xx=index;iy=yy.astype(int);ix=xx.astype(int)
                    tx=xx-ix;ty=yy-iy
                    ny=np.minimum(iy+1,H-1);nx=np.minimum(ix+1,L-1)
                    return ((q[iy,ix]>=fin)*(1-tx)+(q[iy,nx]>=fin)*tx)*(1-ty)+((q[ny,ix]>=fin)*(1-tx)+(q[ny,nx]>=fin)*tx)*ty
                poids=prendre(champ)*.19+prendre(gardes)*.46+prendre(centre)*.35
                nv=np.rint(ap+(c-ap)*poids*f).astype('<i2')
                if cle=='deniveles/metro':
                    diff=(nv-ap).astype(int)
                    if np.any(diff):
                        a,b=np.where(masque)
                        lot=secteur[y+a,x+b]
                        for numero in np.unique(lot):
                            if numero==0:continue
                            code=codes[numero-1]
                            ici=(lot==numero)&(diff!=0)&(a<g['ch'])&(b<g['cw'])
                            if not np.any(ici):continue
                            stats.append([code,fin,int(ici.sum()),int((ici&(np.abs(diff)>=5)).sum()),int(np.max(np.abs(diff[ici])))])
                            # Privilégier les groupes dont une surface visible
                            # change, le plan reste identique entre révisions.
                            carte=np.zeros((h,w),'float32')
                            carte[a[ici],b[ici]]=np.abs(diff[ici])
                            mag=ndi.uniform_filter(carte,15)
                            yy,xx=np.unravel_index(mag.argmax(),mag.shape)
                            score=float(mag[yy,xx])*(1.12 if fin==3 else 1)
                            if code not in scenes or score>scenes[code][0]:
                                scenes[code]=(score,[code,wgs(X+(xx+x)*S,Y+(yy+y)*S),DATES[fin-1],17.65,-.26])
                mod=nv!=precedent
                precedent=nv
                if not mod.any():continue
                ids=np.flatnonzero(masque)[mod]
                valeurs=nv[mod]
                debut=len(bloc)//2
                coupes=np.where(np.diff(ids)>1)[0]+1
                for a,b in zip(np.r_[0,coupes],np.r_[coupes,len(ids)]):
                    bloc.extend(struct.pack('<IH',int(ids[a]),int(b-a)))
                    bloc.extend(valeurs[a:b].tobytes())
                meta.append([cle+'-'+str(n),DATES[fin-1],w*h,debut,len(bloc)//2])
                total+=len(ids)
        print(cle,total,flush=True)
    noms={v['code']:v['name'] for v in regions}
    with (cache/'Plateformes.csv').open('w') as f:
        print('insee;commune;visite;points_5m;ecart_ge_50cm;ecart_max_m',file=f)
        for code in codes:
            for no,an in enumerate(DATES,1):
                rows=[r for r in stats if r[0]==code and r[1]==no]
                print(code,noms[code],an,sum(r[2] for r in rows),sum(r[3] for r in rows),max([r[4] for r in rows]+[0])/10,sep=';',file=f)
    assert len(meta)>0
    entete=json.dumps(meta,separators=(',',':')).encode()
    if len(entete)%2:entete+=b' '
    paquet=struct.pack('<I',len(entete))+entete+bloc
    fichier=ATLAS/'plateformes.bin'
    fichier.write_bytes(gzip.compress(paquet,compresslevel=7,mtime=0))
    print(len(scenes),'communes',len(meta),'blocs',fichier.stat().st_size,'octets')
    (cache/'plateformes.json').write_text(json.dumps([scenes[c][1] for c in sorted(scenes)],indent=1)+'\n')

if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('cache',type=Path)
    args.add_argument('--reprendre',action='store_true')
    a=args.parse_args()
    if a.reprendre:
        donnees=np.load(a.cache/'terrain.npz')
        encoder(a.cache,**donnees)
    else:
        encoder(a.cache,*terrain(a.cache))
