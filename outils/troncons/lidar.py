"""Lecture séquentielle des tuiles officielles et découpe d'une bande de 30 m par côté."""
from reseau import *
import laspy, requests, time
from scipy.ndimage import distance_transform_edt
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from hashlib import sha256
base='https://data.geopf.fr/telechargement/download/LiDARHD-NUALID/NUALHD_1-0__LAZ_LAMB93_FH_2025-06-13/LHD_FXX_{}_PTS_LAMB93_IGN69.copc.laz'
xy0=np.concatenate([sample(trace,.7) for trace in segments.values()])
u,v=lam(*xy0.T)
tiles=sorted({(int((a+dx)//1000),int((b+dy)//1000+1)) for a,b in zip(u,v) for dx in (-29,29) for dy in (-29,29)})
def filtre(i,j):
    x,y=u-i*1000,v-(j-1)*1000
    z=(x>=-32)&(x<1032)&(y>=-32)&(y<1032)
    mask=np.ones((1064,1064),bool)
    mask[np.floor(x[z]+32).astype(int),np.floor(y[z]+32).astype(int)]=False
    return distance_transform_edt(mask)[32:-32,32:-32]<=30
def fetch(tile):
    i,j=tile
    name=f'{i:04d}_{j:04d}'
    dest=cache/(name+'.npy')
    if dest.exists():return
    url=base.format(name)
    for k in range(3):
        try:
            t=time.monotonic()
            local=cache/(name+'.laz')
            if local.exists():
                buf=BytesIO(local.read_bytes())
            else:
                with requests.get(url,timeout=80) as res:
                    res.raise_for_status()
                    buf=BytesIO(res.content)
                del res
            sha=sha256(buf.getbuffer()).hexdigest()
            t1=time.monotonic()
            sel=laspy.DecompressionSelection.base().decompress_z().decompress_classification()
            with laspy.CopcReader.open(buf,decompression_selection=sel) as r:
                from laspy.copc import load_octree_for_query
                mask=filtre(i,j)
                nodes=load_octree_for_query(r.source,r.copc_info,r.root_page)
                size=r.header.point_count
                out=[]
                use=[]
                origin=np.array([1000*i,1000*(j-1)])
                for n in nodes:
                    a,b=(np.floor(n.bounds.mins[:2])-origin).astype(int).clip(0,1000)
                    c,d=(np.ceil(n.bounds.maxs[:2])-origin).astype(int).clip(0,1000)
                    if mask[a:c,b:d].any():use.append(n)
                for k0 in range(0,len(use),200):
                    p=r._fetch_and_decompress_points_of_nodes(use[k0:k0+200])
                    x,y=np.asarray(p.x)-1000*i,np.asarray(p.y)-1000*(j-1)
                    cut=mask[np.clip(x.astype(int),0,999),np.clip(y.astype(int),0,999)]
                    if cut.any():
                        a,b=inv(x[cut]+1000*i,y[cut]+1000*(j-1))
                        out.append(np.column_stack([a,b,np.asarray(p.z)[cut],np.asarray(p.classification)[cut]]).astype('f'))
                    del p
                data=np.concatenate(out)
            np.save(dest,data)
            dest.with_suffix('.json').write_text(json.dumps(dict(url=url,sha256=sha,total=size,points=len(data))))
            print(name,size,len(data),round(t1-t,1),round(time.monotonic()-t1,1))
            break
        except Exception as e:
            print(name,e)
            if isinstance(e,requests.HTTPError) and e.response.status_code==404:break
            time.sleep(2+k*5)
if __name__=='__main__':
    print(tiles)
    with ThreadPoolExecutor(max_workers=2) as pool:list(pool.map(fetch,tiles))
