"""Étude des axes en coordonnées métriques de l'atlas, hors de l'application."""
import argparse
from collections import Counter, defaultdict
from pathlib import Path
import math
import csv
import gzip
import json
import numpy as np
from PIL import Image, ImageDraw
from scipy.spatial import cKDTree
import shapely

ROOT = Path(__file__).resolve().parents[2]
ATLAS = ROOT/'app/src/main/assets/atlas'
DATA = ATLAS/'data'
DOC = ROOT/'versions/controles/Epoques'
AN = [1900,1950,1965,1980,2000,2010]
VILLES = json.loads((DATA/'territoire.json').read_text())['cities']
RAD = np.pi/180
R = 6378137*np.cos(47.47*RAD)
PAS = 2*np.pi*R/2**23
Y0 = np.arcsinh(np.tan(47.47*RAD))*R
ORIGINE = 2**22 + np.array([-.555*RAD*R,-Y0])/PAS

def lonlat(xy):
    x,y = np.array(xy).T
    return np.array([x/R/RAD-.555,np.arctan(np.sinh((Y0-y)/R))/RAD]).T

def communes(xy):
    p = lonlat(xy)
    codes = np.full(len(p),-1)
    for i,c in enumerate(VILLES):
        poly = shapely.Polygon(c['border'][0])
        codes[shapely.contains_xy(poly,p[:,0],p[:,1])] = i
    return codes

def inventaire(cache):
    dst = cache/'axes.json'
    if not dst.exists():
        d = {}
        for cle in sorted(json.loads((DATA/'sols/index.json').read_text())['cells']):
            with gzip.open(DATA/f'sols/{cle}.bin') as f:
                for r in json.load(f):
                    if r['kind']=='road' and r.get('motor') and not r.get('rail'):
                        d[r['id']] = {k:r.get(k) for k in ('id','xy','k','w','round','link','name','ref','one','highway')}
        axes = [d[k] for k in sorted(d,key=str)]
        lignes = np.array([shapely.LineString(r['xy']) for r in axes])
        longueurs = shapely.length(lignes)
        centres = shapely.get_coordinates(shapely.line_interpolate_point(lignes,.5,normalized=True))
        for r,c,p,l in zip(axes,communes(centres),centres,longueurs):
            r.update(c=int(c),p=p.round(2).tolist(),l=round(l,2))
        dst.write_text(json.dumps(axes,ensure_ascii=False))
    return json.loads(dst.read_text())

def giratoires(axes):
    morceaux = defaultdict(list)
    for i,r in enumerate(axes):
        if r['round']:
            for p in (r['xy'][0],r['xy'][-1]):
                morceaux[tuple(p)].append(i)
    vus = set()
    for i,r in enumerate(axes):
        if not r['round'] or i in vus:
            continue
        groupe = set()
        pile = [i]
        while pile:
            j = pile.pop()
            if j in groupe:continue
            groupe.add(j)
            xy = axes[j]['xy']
            pile.extend(morceaux[tuple(xy[0])]+morceaux[tuple(xy[-1])])
        vus.update(groupe)
        points = np.array([p for j in groupe for p in axes[j]['xy']])
        centre = (points.min(0)+points.max(0))/2
        rayons = np.linalg.norm(points-centre,axis=1)
        if rayons.min() < .75*rayons.max() or rayons.max()<4:continue
        if sum(axes[j]['l'] for j in groupe)<5.4*rayons.max():continue
        yield min(groupe),centre,rayons.mean(),sorted(groupe)

def planche(cache,pts,nom,taille=112,metres=360):
    """Planche temporaire pour le contrôle visuel. Pas d'images dans le dépôt."""
    w=taille
    image=Image.new('RGB',(135+w*7,len(pts)*w),'white')
    dessin=ImageDraw.Draw(image)
    for i,(ident,p,legende,axes) in enumerate(pts):
        y=i*w
        dessin.multiline_text((2,y+7),str(ident)+'\n'+legende,fill='black')
        lo=np.array(p)/PAS+ORIGINE-metres/2/PAS
        hi=lo+metres/PAS
        for j,an in enumerate(AN):
            a,b=(lo//256).astype(int)
            c,d=(hi//256).astype(int)
            pic=Image.new("RGB",(256*(1+c-a),256*(1+d-b)),'#442255')
            for tx in range(a,c+1):
                for ty in range(b,d+1):
                    f=cache.parent/f'{an}/{tx}-{ty}.img'
                    if f.exists():
                        with Image.open(f)as t:pic.paste(t.convert('RGB'),((tx-a)*256,(ty-b)*256))
            offset=[a*256,b*256]
            out=pic.resize((w,w),Image.Resampling.BICUBIC,box=tuple(np.r_[lo-offset,hi-offset]))
            image.paste(out,(135+w*j,y))
        out=Image.new('RGB',(w,w),'#f1efe9')
        trace=ImageDraw.Draw(out)
        for r,couleur in axes:
            trace.line(list(map(tuple,(np.array(r['xy'])-p)*(w/metres)+w/2)),fill=couleur,width=max(1,round(r['w']*w/metres)))
        image.paste(out,(135+w*6,y))
    image.save(cache/nom,quality=92)

def coupes(cache,axes):
    """Tracer une perpendiculaire de chaque côté de l'axe tous les 9 mètres."""
    dst=cache/'coupes.npz'
    if dst.exists():
        return np.load(dst)
    lignes=np.array([shapely.LineString(r['xy']) for r in axes])
    longueurs=shapely.length(lignes)
    compte=np.maximum(3,np.ceil(longueurs/9).astype(int))
    ix=np.repeat(np.arange(len(axes)),compte)
    s=(np.arange(len(ix))-np.repeat(np.cumsum(compte)-compte,compte)+.5)*longueurs[ix]/compte[ix]
    def points(d):
        return shapely.get_coordinates(shapely.line_interpolate_point(lignes[ix],np.clip(s+d,0,longueurs[ix])))
    p=points(0)
    tangente=points(4)-points(-4)
    normale=tangente[:,::-1]*[1,-1]/np.maximum(.01,np.linalg.norm(tangente,axis=1)[:,None])
    profils=(p[:,None,:]+normale[:,None,:]*np.arange(-12,13,3)[None,:,None])/PAS+ORIGINE
    px=np.floor(profils).astype('int32')
    tours=px.reshape(-1,2)//256
    mini,maxi=tours.min(0),tours.max(0)
    dx,dy=(maxi-mini+1)*256
    x,y=(px.reshape(-1,2)-mini*256).T
    sig={}
    for an in AN:
        dalle=np.full((dy,dx),-1,dtype='int16')
        for f in sorted((cache.parent/str(an)).glob('*.img')):
            a,b=(np.array(list(map(int,f.stem.split('-'))))-mini)*256
            if a<0 or b<0 or a>=dx or b>=dy:continue
            with Image.open(f)as image:
                tab=np.asarray(image.convert('LA'),dtype='int16')
            dalle[b:b+256,a:a+256]=np.where(tab[:,:,1]==255,tab[:,:,0],-1)
        bloc=dalle[y,x].reshape(-1,9)
        valide=bloc.min(1)>=0
        # Un contraste moyen gauche/droite seul pourrait être une haie.
        # Le cœur de chaussée doit se détacher de part et d'autre.
        centre=bloc[:,3:6].mean(1)
        contraste=np.minimum(centre-bloc[:,:2].mean(1),centre-bloc[:,-2:].mean(1))
        def taux(v):
            return np.bincount(ix,weights=valide*v)/compte
        sig[str(an)]=np.stack([taux(1),taux(np.ptp(bloc[:,1:-1],axis=1)<30),
                               taux(contraste>=10),taux(contraste>=20),taux(bloc[:,2:7].min(1)<130)],axis=1)
        print(an,valide.sum(),len(valide),flush=True)
        del dalle
    # Recenser les millésimes des constructions proches de chaque desserte.
    bat=np.loadtxt(cache.parent/'empreintes.csv',delimiter=',')
    connu=bat[:,1]>0
    b=(bat[connu,2:4]-ORIGINE)*PAS
    tree=cKDTree(b)
    d,idx=tree.query(p,k=5,distance_upper_bound=36)
    dates=np.append(bat[connu,1],0)[idx]
    for an in AN:
        avant=np.bincount(ix,weights=((dates>0)&(dates<=an+3)).any(1))/compte
        apres=np.bincount(ix,weights=(dates>an+6).sum(1)>=2)/compte
        sig[f'v{an}']=np.stack([avant,apres],axis=1)
    np.savez(dst,**sig)
    return sig

def comparer(cache,axes):
    """Deux indices indépendants obligatoires pour retirer un axe local."""
    sig=coupes(cache,axes)
    n=len(axes)
    longueur=np.array([r['l'] for r in axes])
    classe=np.array([r['k'] for r in axes])
    local=np.array([r['highway'] in ('service','residential','living_street','busway') and
                    not r['round'] and not r['link'] and r['c']>=0 for r in axes])
    rural=np.array([r['highway'] in ('residential','unclassified','service') and
                    not r['round'] and not r['link'] and r['c']>=0 for r in axes])
    depart=np.zeros(n,dtype=int)
    visible=np.zeros(n,dtype=int)
    calme=np.ones(n,dtype=bool)
    for i,an in enumerate(AN[1:],1):
        lu,uniforme,clair,fort,_=sig[str(an)].T
        avant,apres=sig[f'v{an}'].T
        # Ne pas retirer une voie dont le cœur clair ressort sur les deux
        # côtés du profil, même si les maisons datent d'un lotissement.
        calme &= (clair<=.26)|(lu<.80)
        effacer=(calme & local & (longueur>=32)&(uniforme>=.56)&(clair<=.12)
                 &(lu>.96)&(avant<.09)&(apres>=.36))
        depart[effacer]=i+1
        # Deux vues successives, avec une chaussée claire très continue.
        if i<=2:
            suite=sig[str(AN[i+1])][:,2]
            preuve=(rural&(longueur>=72)&(lu>.97)&(clair>=.66)&(fort>=.43)&
                    (suite>=.48)&(depart==0))
            visible[preuve&(visible==0)]=i+1
    # Carte d'état-major du XIXe siècle. Les inscriptions et limites
    # de parcelles sombres invitent à conserver la voie par prudence.
    ancien=sig['1900']
    avant,apres=sig['v1900'].T
    debut=(local&(depart==0)&(ancien[:,0]>.96)&(ancien[:,4]<.09)&(longueur>=32)
           &(apres>=.6)&(avant==0)&(sig['1950'][:,2]<.15)&(sig['1950'][:,1]>.55))
    depart[debut]=1
    visible[(visible==2)&(ancien[:,4]>=.52)&(ancien[:,0]>.95)]=1
    visible[depart>0]=0
    return depart,visible

# Identifiant d'un arc de l'anneau actuel, dernière visite sans l'anneau,
# décalage métrique du croisement antérieur par rapport au centre de l'anneau,
# repère et observation des mosaïques IGN, dans l'ordre des visites.
CARREFOURS = {
 177186891:(2000,0,0,'Route de Champigné','La route nord-sud longe les champs. Le chemin oblique rejoint la chaussée à niveau.'),
 4607716:(2000,5,4,'Route de Montreuil','La fourche se lit dans la haie. Le nouvel anneau est visible sur la dernière série.'),
 27044711:(1980,0,9,'Route du Plessis','Le débouché de la rue de Baulieu forme un T au sud des cultures.'),
 1188364279:(2000,0,-2,'Route de Brain','Plusieurs chemins convergent au même point avant le réaménagement du carrefour.'),
 142270717:(2000,0,-4,'Route de Saint-Clément-de-la-Place','La route est-ouest se prolonge au pied du bois. Les parcelles du sud ne portent pas encore la déviation.'),
 164429700:(2000,0,-2,'Route de Nantes','Les clichés anciens montrent un croisement oblique. Les élargissements intermédiaires sont simplifiés.'),
 1321558707:(1980,0,0,'Rue de la Croix Tout Blanc','Le chemin rejoint la voie traversante au milieu des premières maisons.'),
 252724203:(2000,-6,0,'Route de Feneu','Les deux routes longent un îlot triangulaire. Le petit anneau moderne est absent des premières vues.'),
 624095112:(2000,-2,0,'Route de Feneu','La route traverse le carrefour et ses chemins latéraux. Les lotissements se développent ensuite à l’est.'),
 189424248:(1980,0,0,'Rue des Moissonneurs','Le croisement à plusieurs branches est lisible avant le développement des rues résidentielles.'),
 669083400:(2000,0,0,'Route d’Angers','Le chemin secondaire s’insère sur un axe nord-ouest vers sud-est.'),
 152742147:(1980,0,0,'Rue Félix Pauger','La chaussée suit la limite des champs au droit de la haie. L’accès à la zone d’activité est plus tardif.'),
 1188361397:(2000,0,0,'Route de Nantes','L’ancienne route rectiligne traverse les terres agricoles. Le croisement actuel apparaît sur la série suivante.'),
 1187939972:(2010,0,0,'Route de l’Ardoise','Au nord des cultures, la voie traverse le carrefour sans anneau visible sur les séries étudiées.'),
 336711252:(1980,0,0,'Route de Mozé','Le débouché de la route de Mozé forme un T entre les vignes.'),
 745712142:(2010,-8,-14,'Route de l’Océane','Les alignements d’arbres bordent la chaussée oblique. Le carrefour en anneau ne figure pas sur la dernière vue.'),
 1171985544:(1965,0,0,'Route de la Moncellière','Les deux chemins se croisent entre les cultures, avant les nouveaux quartiers.'),
 1185977514:(1980,0,0,'Route de la Plotinière','Le chemin venant du nord rencontre la route principale avant la création du giratoire.'),
 1300060597:(2000,0,0,'Rue de Juigné','La voie principale garde un tracé direct. Des chemins secondaires la croisent.'),
 119873045:(1965,0,0,'Route de Paris','La grande route croise un chemin venant du nord-ouest entre les champs.'),
 1427346891:(1965,0,0,'Route de Laval','La route de Laval coupe la voie des champs. La série suivante montre le giratoire.'),
}
# Desserte du parc de stationnement de Béhuard, accès récents ou secondaires.
# Le tracé principal de l’île n’est pas retiré.
AJOUTS = {974932414+q:2000 for q in (2,3,4,5,8)}
AJOUTS.update({162045419:2000,610855545:2000,37773502:1965,589889382:2000})
# Continuités et branches contrôlées directement sur les planches de carrefours.
ANCIENS=dict.fromkeys((153266029,126467539,119086665,27049248,27044854),1900)
# Pruniers, IGN 1949. Les parcelles du Petit Vivier ne sont pas encore
# traversées par la rue. La rue Merveille y aboutit à partir de la vue 1965.
ANCIENS[47370980]=1965
BRAS_DES={144033546:1965,144033548:1965,582152552:1980,252864840:2000,152742152:1980,153189082:1980}
# Deux branches qui aboutissent à des prolongements non présents sur les vues.
SANS_BRAS = {1188361397:{625236533,625236544},142270717:{153192077},119873045:{119873044,37773502},1427346891:{1337679621},1300060597:{589889382}}

def raccords(axes,depart,visible):
    ab=np.array([p for r in axes for p in (r['xy'][0],r['xy'][-1])])
    tree=cKDTree(ab)
    fiches=[]
    for i,p,rayon,anneau in giratoires(axes):
        ident=axes[i]['id']
        if ident not in CARREFOURS:continue
        fin,dx,dy,lieu,texte=CARREFOURS[ident]
        ep=AN.index(fin)+1
        sommet=(p+[dx,dy]).round(2).tolist()
        supp=set(anneau)
        jonctions=defaultdict(list)
        for j in sorted(set(x//2 for x in tree.query_ball_point(p,rayon+1))-supp):
            r=axes[j]
            xy=np.array(r['xy'])
            if np.linalg.norm(xy[0]-p)>np.linalg.norm(xy[-1]-p):xy=xy[::-1]
            # Pas de branche sur la seule foi d'une proximité spatiale.
            if min(np.linalg.norm(xy[0]-v) for t in anneau for v in axes[t]['xy'])>.1:continue
            jonctions[tuple(xy[-1])].append((j,xy[0]))
        lignes=[]
        for bout,groupe in jonctions.items():
            r=axes[groupe[0][0]]
            k=r['k']
            debut=AN.index(BRAS_DES.get(r['id'],1900))+1
            if any(axes[j]['id'] in SANS_BRAS.get(ident,set())for j,_ in groupe):
                supp.update(j for j,_ in groupe)
                continue
            if len(groupe)>1 and all(axes[j]['one']for j,_ in groupe):
                supp.update(j for j,_ in groupe)
                points=[list(bout)]
            else:
                points=[a.tolist()for j,a in groupe if k>=3]
                if k==1:
                    # Éviter de garder une entrée goudronnée sans son giratoire.
                    supp.update(j for j,_ in groupe if axes[j]['l']<110)
            for point in points:
                if np.linalg.norm(np.array(point)-sommet)<.4:continue
                lignes.append([k,point,debut])
        for j in supp:
            depart[j]=ep
            visible[j]=0
        assert len(lignes)>=2,(ident,lignes)
        fiches.append((i,sommet,round(rayon+3),ep,lignes,sorted(supp)))
    assert len(fiches)==len(CARREFOURS)
    return fiches

def ecrire(cache):
    axes=inventaire(cache)
    depart,visible=comparer(cache,axes)
    for i,r in enumerate(axes):
        if r['id'] in ANCIENS:
            depart[i]=0
            visible[i]=AN.index(ANCIENS[r['id']])+1
        if r['id'] in AJOUTS:
            depart[i]=AN.index(AJOUTS[r['id']])+1
            visible[i]=0
    fiches=raccords(axes,depart,visible)
    corrections=[]
    for i in np.flatnonzero(depart+visible):
        r=axes[i]
        xy=np.array(r['xy'])
        x,y=np.rint((xy.max(0)+xy.min(0))*.5).astype(int).tolist()
        corrections.append([r['id'],r['k'],x,y,int(depart[i]-visible[i])])
    points=[]
    for i,p,r,e,lignes,_ in fiches:
        _,dx,dy,*_=CARREFOURS[axes[i]['id']]
        centre=(np.array(p)-[dx,dy]).round(2).tolist()
        points.append([axes[i]['id'],p,r,e,lignes,centre])
    def liste(obj):
        return '[\n'+',\n'.join(json.dumps(a,separators=(',',':'))for a in obj)+'\n]\n'
    (ATLAS/'routes-temps.js').write_text('// Généré par outils/chrono/routes.py. Indices IGN et raccords de voirie, aucune photographie.\n'
        '// Identifiant, classe, centre de l’emprise, dernière visite sans voie ou première présence (négatif).\n'
        'export const changements='+liste(corrections)+
        '// Arc témoin du giratoire, croisement, rayon, dernière visite, branches [classe, point conservé, première visite], centre actuel.\n'
        'export const carrefours='+liste(points))
    print(len(corrections),'règles',len(points),'carrefours',sum(len(p[4])for p in points),'branches')
    return axes,depart,visible,fiches

# Un cadrage supplémentaire par commune. Les noms actuels servent de repères.
CADRAGES=[142728784,77864309,47378279,974932418,144337113,176159867,
          120667747,1115254038,148970784,271791751,152122195,46709607,
          166285453,474400211,81025836,217107286,539032506,197338691,
          1016616865,165065295,164490735,164114035,462912126,838293310,
          147191445,252613182,845819126,119788334,161970162]

def cadrages(axes,d,fiches):
    vues=[]
    for i,p,r,ep,liens,_ in fiches:
        ident=axes[i]['id']
        a,_,_,nom,texte=CARREFOURS[ident]
        apres=AN[ep] if ep<len(AN) else 0
        vues.append([f'croisement-{ident}',VILLES[axes[i]['c']]['name'],nom,
                     lonlat(p).round(7).tolist(),17.8,0,1950,apres,texte+
                     ' Les axes sont ajustés sur les voies conservées. Les largeurs sont estimées.'])
    for j,r in enumerate(axes):
        if r['id']not in CADRAGES:continue
        ville=VILLES[r['c']]
        nom=r['name']or'Accès au parking de Béhuard'
        ep=d[j]
        assert ep>0
        a=AN[ep-1]
        b=AN[ep]if ep<len(AN)else 0
        texte=('Les allées du stationnement actuel occupent une ancienne parcelle cultivée.'
               if r['c']==3 else 'La desserte actuelle traverse un terrain encore peu aménagé sur les images anciennes. Le tracé est masqué jusqu’au repère '+str(a)+'.')
        vues.append(['desserte-'+ville['code'],ville['name'],nom,
                     lonlat(r['p']).round(7).tolist(),17.3,0,a,b,texte+
                     ' La date exacte des travaux reste à confirmer.'])
    assert len(vues)==len(VILLES)+len(CARREFOURS)
    (DOC/'Routes.json').write_text('[\n'+',\n'.join(json.dumps(a,ensure_ascii=False)for a in vues)+'\n]\n')

def verifier(cache,axes,d,v,fiches):
    """Refaire les planches de contrôle dans le cache de travail seulement."""
    pts=np.array([p for r in axes for p in (r['xy'][0],r['xy'][-1])])
    tree=cKDTree(pts)
    def dessiner(i,p,titre):
        trace=[(axes[j],'#a62710'if d[j]else '#297642'if v[j]else '#667886')
               for j in sorted(set(x//2 for x in tree.query_ball_point(p,310)))]
        legende=VILLES[axes[i]['c']]['name'][:18]+'\n'+titre[:18]
        return (axes[i]['id'],p,legende,trace)
    lignes=[dessiner(i,p,CARREFOURS[axes[i]['id']][3])for i,p,*_ in fiches]
    lignes.extend(dessiner(i,r['p'],r['name'])for i,r in enumerate(axes) if r['id']in CADRAGES)
    for k in range(0,len(lignes),10):
        planche(cache,lignes[k:k+10],f'controle-{k}.jpg',156,330 if k<20 else 460)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('cache',type=Path,help='Répertoire contenant empreintes.csv et les dossiers de vues IGN.')
    parser.add_argument('--planches',action='store_true')
    args=parser.parse_args()
    travail=args.cache.resolve()/'routes'
    travail.mkdir(exist_ok=True)
    axes,d,v,fiches=ecrire(travail)
    cadrages(axes,d,fiches)
    if args.planches:verifier(travail,axes,d,v,fiches)
