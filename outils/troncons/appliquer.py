"""Compiler les corrections pour les deux vues en conservant les identifiants de la voirie."""
from detection import *
from ouvertures import centres,lateraux,transversales,reperes
from collections import Counter
roads=s.STRtree(s.get_parts(s.from_wkb((cache/'routes.wkb').read_bytes())))
rail=s.STRtree([s.LineString(raw['paths'][i])for i in raw['rails']])
tracks=s.STRtree(list(segments.values()))
obs={k:json.loads((cache/(k+'.scan')).read_text()) for k in segments}
index={o['uid']:o for o in inventory}
added={}
actions={}
before={}
def nearest(p):
    z=s.Point(p);i=tracks.nearest(z)
    return list(segments)[i],tracks.geometries[i].distance(z)
def onroad(p):
    return bool(len(roads.query(s.Point(p),predicate='intersects')))
def safe(p,d=1.38):
    z=s.Point(p)
    return not onroad(p) and rail.geometries[rail.nearest(z)].distance(z)>=d
def free(p,r,kind=None):
    if any((kind is None or inventory[i]['kind']==kind)for i in terrain.query(s.Point(p),predicate='dwithin',distance=r)):return False
    return all((kind and o['kind']!=kind)or math.dist(o['xy'][0],p)>r for o in added.values())
def clear(line,t,h):
    # Écarter un pied de l'asphalte uniquement sur le même accotement.
    u=-1 if h<0 else 1
    for ds in [0,.25,.5,.75,1,1.25,1.5,1.75]:
        p=position(line,t,h+ds*u)
        if safe(p,1.6):return p
    return None
def v2(v):return [round(float(i),2)for i in v]
def bearing(p,q):return round(math.atan2(q[1]-p[1],q[0]-p[0]),4)
def target(p):
    return [*v2(p),5.8]
def middle(k,t):
    l=segments[k]
    p=position(l,t,-1.7)
    a=axes(p)
    if len(a)<2:return
    d=math.dist(a[0][1],a[1][1])
    if not 2.90<d<6.45:return
    return (a[0][1]+a[1][1])/2
def record(k,p,kind,h,angle,why,old=None,**changes):
    p=v2(p)
    if old:
        row=old.copy()
        before[row['uid']]=old
    else:
        uid=-851000-len(added)
        row=dict(uid=uid,id='irigo-ign-'+str(-uid),kind=kind,equipment=True,w=1)
    if kind=='support':
        row.update(rail='tram',metal='argent' if k[:1]=='A' else 'graphite')
    else:
        row.update(form='lanterne' if old and old.get('arm',0)<.21 else 'dalle' if k in ('B13','B14','B15','B16','B17','A10') else 'disque')
    x,y=p
    row.update(xy=[p],h=round(float(h),2),angle=round(float(angle),4),bounds=v2([x-15,y-15,x+15,y+15]),estimated=True,source='IGN + OSM',**changes)
    uid=row['uid']
    actions[uid]=(k,why)
    if not old:added[uid]=row
    index[uid]=row
    return row
def known():
    for o in inventory:
        p=o['xy'][0]
        k,d=nearest(p)
        if d>19:continue
        support=o['kind']=='support'
        lab='post' if support else 'lamp'
        h=o['h'];angle=o['angle'];other={}
        cand=[x for x in obs[k][0]if x[lab][1]==o['uid']]
        why='silhouette'
        if support:
            if k!='A13':
                cand=[x for x in cand if 7.72<=x['z']<=10.35 and x['post'][0]<1.4 and (x['v']>=2 or x['n']>=2 and x['score']>=4)]
                if cand:
                    x=max(cand,key=lambda q:q['v']+min(4,q['n'])+.21*q['score']-4*q['post'][0])
                    q=v2([x['x'],x['y']])
                    if x['post'][0]<.16 or not safe(q,1.42):q=p
                    a=axes(q)
                    if len(a)>=len(o['attach'])>0 and all(1.34<dist<8.6 for dist,_ in a[:len(o['attach'])]):
                        new=[target(pt) for dist,pt in a[:len(o['attach'])]]
                        if all(min(math.dist(v,t)for t in o['attach'])<1.6 for v in new):
                            if q!=p:
                                other['attach']=new;angle=bearing(q,new[0]);p=q
                            h=x['z'];why='sommet et console LiDAR'
        else:
            arm=o.get('arm',0)
            if arm<.21:
                record(k,p,'lamp',h,angle,why,o)
                continue
            end=np.array(p)+arm*np.array([math.cos(angle),math.sin(angle)])
            cand=[x for x in cand if x['n']>=2 and x['obstacles']<5 and x['post'][1] is None and x['lamp'][0]>.29 and abs(x['z']-h)<=2.23 and math.dist(end,[x['x'],x['y']])<1.23]
            if cand and k not in ('A13','B10'):
                q=min(cand,key=lambda x:math.dist(end,[x['x'],x['y']]))
                b=[q['x'],q['y']]
                h=q['z'];angle=bearing(p,b)
                other['arm']=round(math.dist(p,b),2);why='tête lumineuse LiDAR'
                # Chercher les échos du fût sous le luminaire, disjoints de la tête.
                raw=np.load(cache/(k+'.profil'),mmap_mode='r')
                dist=(raw[:,0]-p[0])**2+(raw[:,1]-p[1])**2
                q=raw[(dist<.62**2)&(raw[:,2]>1.35)&(raw[:,2]<h-.98)]
                if len(q)>=4 and len(np.unique(np.floor(q[:,2])))>=3 and max(np.ptp(q[:,:2],axis=0))<.43:
                    foot=v2(np.median(q[:,:2],axis=0))
                    if math.dist(p,foot)>.15 and safe(foot) and .28<math.dist(foot,b)<2.8:
                        p=foot;other['arm']=round(math.dist(p,b),2);angle=bearing(p,b);why='fût et tête LiDAR'
        record(k,p,o['kind'],h,angle,why,o,**other)
def support(k,p,why,h=8.13):
    if p is None or not free(p,5.5,'support')or not free(p,1.6) or not safe(p):return
    a=axes(p)
    if len(a)<2 or a[0][0]<1.38 or a[1][0]>8.7:return
    if not 2.82<math.dist(a[0][1],a[1][1])<6.5:return
    return record(k,p,'support',h,bearing(p,a[0][1]),why,attach=[target(pt)for _,pt in a[:2]])
def lac():
    for k,line in segments.items():
        heads,arms=obs[k]
        if k in ('A13','B10','B11','C10','A22','A23'):continue
        for x in heads:
            if not (7.8<x['z']<10.3 and x['score']>=4 and x['span']>=2.3 and x['obstacles']<=3 and x['n']+x['v']>=3):continue
            p=[x['x'],x['y']];a=axes(p)
            if len(a)<2 or a[0][0]>3.5:continue
            if (x['score']<7 or x['span']<3.1) and x['v']<2 and a[1][0]>2.5:continue
            support(k,p,'échos sommet et console',x['z'])
        for t,h in lateraux.get(k,[]):
            support(k,position(line,t,h),'console latérale estimée')
        for t in centres.get(k,[]):
            p=middle(k,t)
            if p is None or math.dist(p,position(line,t,-1.7))>1.3:continue
            support(k,p,'entrevoie et ombre estimée')
        # Les traverses latérales ont deux pieds distincts et un milieu commun.
        for t,left,right in transversales.get(k,[]):
            p=clear(line,t,left);q=clear(line,t,right)
            if p is None or q is None or not all(free(u,4.2)for u in (p,q)):continue
            a=middle(k,t)
            if a is None:continue
            points=[pt for d,pt in axes(a)[:2]]
            points.sort(key=lambda u:math.dist(u,p))
            if max(math.dist(u,v)for u,v in zip(points,(p,q)))>12:continue
            for u,v,arm in [(p,q,points[0]),(q,p,points[1])]:
                record(k,u,'support',9.15,bearing(u,arm),'paire latérale estimée',attach=[target(arm)],span=v2(a))
def lights():
    for k,line in segments.items():
        heads,_=obs[k]
        if k in ('A13','B10'):continue
        # Séries de lampes basses hors des consoles LAC, à Avrillé et vers Molière.
        bas={'A23':[(170.9,3.2,5.55),(190,3.3,5.55),(228.3,3.5,5.55),
                    (248.4,3.6,5.55),(266.9,3.8,5.55),(282.9,4,5.55)],
             'C10':[(455.6,6.9,7.01)]}
        for t,h,z in bas.get(k,[]):
            p=clear(line,t,h+.6)
            if p is None or not free(p,3.8):continue
            record(k,p,'lamp',z,bearing(p,position(line,t,0)),'tête basse estimée',arm=.65)
        for t,h in reperes.get(k,[]):
            p=clear(line,t,h)
            if p is None or not free(p,3.8,'lamp'):continue
            cand=sorted(heads,key=lambda x:math.hypot(x['t']-t,x['h']-h))
            if not cand:continue
            h0=cand[0]
            if abs(h0['t']-t)>1.1 or not 7.7<h0['z']<9.5:continue
            anchor=next((v for v in added.values()if v['kind']=='support'and math.dist(v['xy'][0],p)<2.05),None)
            if anchor:p=anchor['xy'][0]
            elif not free(p,2.4):continue
            record(k,p,'lamp',h0['z'],bearing(p,position(line,t,0)),'tête latérale estimée',arm=1.35,shared=bool(anchor))
        for x in heads:
            if x['post'][1] or x['lamp'][1]or x['obstacles']>2 or x['n']<3:continue
            if not (4.15<x['z']<4.82 or 7.89<x['z']<8.75 or 5.85<x['z']<6.24):continue
            if not (5.6<abs(x['h'])<18.6 and x['score']<4 and x['span']<1.65):continue
            close=[a for a in heads if abs(a['z']-x['z'])<.26 and abs(a['h']-x['h'])<1.1 and 14<abs(a['t']-x['t'])<65 and a['n']>=2]
            if not close:continue
            p0=[x['x'],x['y']]
            if not free(p0,4.5,'lamp') or not free(p0,3.1):continue
            arm=1.32 if x['z']>=7 else .55
            p=clear(line,x['t'],x['h']+math.copysign(arm,x['h']))
            if p is None or not free(p,4.5) or abs(math.dist(p,p0)-arm)>.51:continue
            record(k,p,'lamp',x['z'],bearing(p,p0),'alignement de têtes LiDAR',arm=round(math.dist(p,p0),2))
def build():
    known();lac();lights()
    for k in segments:
        rows=[(id,t)for id,(z,t)in actions.items()if z==k]
        print(k,*names[k],len(rows),sum(u in before and index[u]['xy']!=before[u]['xy']for u,_ in rows),'+',sum(u in added and index[u]['kind']=='support'for u,_ in rows),sum(u in added and index[u]['kind']=='lamp'for u,_ in rows))
    print(Counter(t for k,t in actions.values()))
    print('ajouts',len(added),'recalés',sum(index[u]['xy']!=v['xy'] for u,v in before.items()))
    return dict(rows=[index[u]for u in actions],actions=actions,before=before)
if __name__=='__main__':
    data=build()
    (cache/'placements.json').write_text(json.dumps(data,ensure_ascii=False))
    def order(o):
        k=actions[o['uid']][0]
        return k,segments[k].project(s.Point(o['xy'][0]))
    rows=sorted(data['rows'],key=order)
    js='// © IGN, Licence Ouverte 2.0 et contributeurs OpenStreetMap, ODbL 1.0. Estimations, voir docs/troncons.\n'
    js+='export const implantations=[\n '+',\n '.join(json.dumps(o,separators=(',',':'),ensure_ascii=False)for o in rows)+'\n]\n'
    (A/'tram-implantations.js').write_text(js)
