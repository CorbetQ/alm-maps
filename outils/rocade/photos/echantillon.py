"""Choisir en priorité les nœuds, les bretelles et les points peu couverts."""
from rattacher import *
def choisir():
    (a,rows,cross),z=read()
    names=[c['name']for c in cities]
    centres=np.array([local(*c['center'])for c in cities])
    xy=z['xy'];xc=z['xc'];geo=z['geo']
    tree=cKDTree(xy)
    used=set(r['id'] for r in json.load(open(work/'ouvrages.json')))
    commands=[]
    for group in ('raccords','échangeurs'):
        for k,name in enumerate(names):
            candidates=[]
            for j in np.where((z['cc']==k)&(z['dc']<=36))[0]:
                x,y,roads,degree=cross[j]
                axes=[rows[t]for t in roads]
                if (group=='échangeurs')!=any(r.get('link') for r in axes):continue
                speed=max(r['k']for r in axes)
                named={r.get('name')or r.get('ref')for r in axes}
                score=degree*3+speed*2+len(named)+int(any(r.get('round')for r in axes))*3
                if group=='raccords':score-=min(8,math.hypot(*(centres[k]-[x,y]))/580)
                candidates.append((-score,j))
            chosen=[]
            cap=5 if group=='raccords' else 4
            if k==0:cap=10
            for _,j in sorted(candidates):
                x,y,roads,degree=cross[j]
                if len(chosen)>=cap:break
                if any(math.hypot(v[0]-x,v[1]-y)<(175 if len(candidates)>30 else 65) for v in chosen):continue
                scores=[]
                for idx in tree.query_ball_point([x,y],40):
                    r=a[idx];u,v=xy[idx];d=math.hypot(u-x,v-y)
                    if geo[idx]!=k or not r[4]or r[0]in used or d<3:continue
                    az=math.degrees(math.atan2(x-u,v-y))%360;da=abs((float(r[4])-az+180)%360-180)
                    sphere=r[5]=='equirectangular'
                    if not sphere and da>31:continue
                    scores.append((abs(d-15)+da*.019+(0 if sphere else 4)+.75*(2026-int(r[3][:4])),idx,az))
                if not scores:continue
                _,idx,az=min(scores);r=a[idx]
                commands.append(dict(id=r[0],x=float(r[1]),y=float(r[2]),nom=name,cap=round(az,2),cible=[x,y],type=group,ref=int(j+1)))
                used.add(r[0]);chosen.append([x,y])
    for k,name in enumerate(names):
        n=sum(r['nom']==name for r in commands)
        if n>=3:continue
        ids=[int(j)for j in np.where(geo==k)[0] if a[j][0] not in used]
        for j in ids[::max(1,len(ids)//4)][:4-n]:
            r=a[j];x,y=xy[j]
            commands.append(dict(id=r[0],x=float(x),y=float(y),nom=name,cap=float(r[4]or 0),cible=[x,y],type='complément',ref=cities[k]['code']))
    return commands
if __name__=='__main__':photoslot(choisir(),'raccords')
