"""Registres des vues, des axes et des carrefours. Aucun fichier image dans les exports."""
from rattacher import *
def writer(name,header,rows):
    text=io.StringIO()
    w=csv.writer(text,delimiter=';')
    w.writerow(header.split(';'))
    w.writerows(rows)
    b=text.getvalue().encode('utf-8-sig')
    if name.endswith('.gz'):b=gzip.compress(b,compresslevel=5,mtime=0)
    (pub/name).write_bytes(b)
def photo(pid):return 'https://panoramax.xyz/#pic='+pid
def author(value,uid):
    if '@' in value:return 'Compte '+uid
    return value
def exporter():
    pub.mkdir(exist_ok=True,parents=True)
    (a,rows,cross),z=read()
    b=dict(np.load(work/'associations.npz'))
    cid=[c['code']for c in cities]
    name=[c['name']for c in cities]
    lic={p.stem:json.load(open(p))['license'] for p in (work/'sequences').glob('*.json')}
    actors={p.stem:json.load(open(p))for p in (work/'users').glob('*.json')}
    used=Counter(x[8] for x in a)
    origins={x[8]:x[6]for x in a}
    producer={k:author(v['name'],k)for k,v in actors.items()}
    for origin in used:
        assert origin in lic and origins[origin]in actors
    print('auteurs',len(set(origins.values())),'séquences',len(used),Counter(lic[x[8]]for x in a),flush=True)
    writer('sequences.csv','sequence;auteur;instance;licence;positions;fiche;compte',
     ([s,producer[origins[s]],actors[origins[s]]['instance_name'],lic[s],n,'https://api.panoramax.xyz/api/collections/'+s,'https://api.panoramax.xyz/api/users/'+origins[s]]for s,n in sorted(used.items())))
    xx,yy=geo(*z['xy'].T)
    def fiches(indices):
        for j in indices:
            pid,x,y,d,h,t,u,qual,seq=a[j]
            i=int(b['ids'][j]);r=rows[i];gap=b['dist'][j]
            yield [photo(pid),x,y,'%.7f'%xx[j],'%.7f'%yy[j],d,h,t,qual,producer[u],lic[seq],seq,r['uid'] if gap<=15 else '',r.get('name')or r.get('ref') if gap<=15 else '',round(gap,2)]
    lines=[];summary=[]
    for k,c in enumerate(cities):
        images=np.where(z['geo']==k)[0];axes=np.where(z['rc']==k)[0];carref=np.where(z['cc']==k)[0]
        km=z['length'][axes]
        parts=[]
        for j in range(0,len(images),12000):
            nom=c['code']+'-'+str(1+j//12000)+'.csv.gz'
            writer(nom,'photo;x;y;longitude;latitude;date;cap;type;precision_GPS_declaree_m;auteur;licence_sequence;sequence;uid_axe_15m;nom_axe;distance_minimum_m',fiches(images[j:j+12000]))
            parts.append('['+str(1+j//12000)+'](photos/'+nom+')')
        summary.append([c['code'],name[k],len(images),len(axes),int(np.sum(b['distance'][axes]<=15)),round(km.sum()/1000,2),round(sum(km*z['cover'][axes]/z['count'][axes])/1000,2),len(carref),int(np.sum(z['dc'][carref]<=20))])
        lines.append('| '+' | '.join(map(str,[name[k],len(images),f'{summary[-1][4]}/{len(axes)}',str(summary[-1][6]).replace('.',','),f'{summary[-1][8]}/{len(carref)}',' · '.join(parts) or '—']))+' |')
    writer('communes.csv','insee;commune;positions;axes;axes_proches_15m;total_km;proches_km;noeuds;noeuds_proches_20m',summary)
    (work/'table.md').write_text('\n'.join(lines))
    def control(r):
        p=a[r]
        return photo(p[0]),p[3],producer[p[6]],lic[p[8]]
    def byaxis():
        for i,r in enumerate(rows):
            j=b['near'][i];d=b['distance'][i]
            yield [r['uid'],r['id'],name[z['rc'][i]],r.get('name')or'',r.get('ref')or'',r['kind'],r['highway'],int(bool(r.get('link'))),round(z['length'][i],2),z['count'][i],int(z['strict'][i]),int(z['cover'][i]),b['number'][i],round(d,2),int(d<=15),*control(j)]
    writer('axes.csv.gz','uid;osm;commune_milieu;nom;route;support;type;bretelle;longueur_m;points;points_5m;points_15m;photos_affectees_15m;distance_min_m;photo_15m;photo_la_plus_proche;date;auteur;licence_sequence',byaxis())
    def bynode():
        for i,(x,y,ii,degree) in enumerate(cross):
            j=z['nc'][i];d=z['dc'][i];k=z['cc'][i]
            names=sorted({rows[e].get('name')or rows[e].get('ref')or '' for e in ii}-{''})
            yield [i+1,name[k]if k>=0 else 'limite',x,y,degree,','.join(str(rows[e]['uid'])for e in ii),' / '.join(names),round(d,2),int(d<=20),*control(j)]
    writer('carrefours.csv.gz','noeud;commune;x;y;branches;axes_uid;voies;distance_min_m;photo_20m;photo_la_plus_proche;date;auteur;licence_sequence',bynode())
    print('communes',len(lines),'carrefours bord',int(np.sum(z['cc']<0)),'au moins 1 affectation',int(np.sum(b['number']>0)),flush=True)
    print('période',min(x[3]for x in a),max(x[3]for x in a),Counter(x[5]for x in a),flush=True)
    for k,v in {'tout':rows,'bretelles':[r for r in rows if r.get('link')],**{t:[r for r in rows if r['kind']==t]for t in ('tunnel','bridge','covered','bank','cut')}}.items():
        ids={r['uid']for r in v};ii=[j for j,r in enumerate(rows)if r['uid']in ids]
        print(k,len(v),sum(b['distance'][ii]<=15))
    # Les catalogues anciens servent de contrôle de présence par identifiant.
    if len(sys.argv)>2:
        ids={v[0]for v in a}
        for fn,field in [('v7/verification/vues.json','pid'),('v8/tmp/pano.json','id'),('v9/stations/panos.json','id')]:
            path=Path(sys.argv[2])/fn
            if path.exists():
                old={r[field]for r in json.load(open(path))}
                print(fn,len(old),len(ids&old))
if __name__=='__main__':exporter()
