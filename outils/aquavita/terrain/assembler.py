"""Resample IGN's bare-earth model in the metric atlas grid, feathering nested grids."""
from fetch import *
import scipy.ndimage as ndi, gzip, hashlib, sys
output=Path(sys.argv[2]);output.mkdir(exist_ok=True,parents=True)
def write(name,item,Z):
    cw=ch=512
    h,w=Z.shape
    item.update(cw=cw,ch=ch,nx=ceil((w-1)/cw),ny=ceil((h-1)/ch))
    for j in range(item['ny']):
        for i in range(item['nx']):
            z=Z[j*ch:(j+1)*ch+1,i*cw:(i+1)*cw+1].copy()
            z[1:]-=z[:-1].copy()
            body=gzip.compress(z.astype('<i2').tobytes(),compresslevel=7,mtime=0)
            (output/(name+'-'+str(j*item['nx']+i)+'.bin')).write_bytes(body)
def source(key):
    files=[cache/(r[1]+'.tif')for r in rows() if r[0]==key]
    ds=gdal.BuildVRT('/vsimem/'+key+'.vrt',[str(path) for path in files])
    gt=ds.GetGeoTransform()
    res=gt[1]
    a=ds.ReadAsArray().astype(np.float32,copy=False)
    invalid=~np.isfinite(a)|(a<(10 if key=='metro' else 14))|(a>200)
    stats=dict(pixels=a.size,invalid=int(invalid.sum()))
    if invalid.any():
        ih=ndi.binary_dilation(invalid,iterations=1)
        stats['filled']=int(ih.sum())
        dem=gdal.GetDriverByName('MEM').Create('',a.shape[1],a.shape[0],1,gdal.GDT_Float32)
        band=dem.GetRasterBand(1)
        a[ih]=-9999;band.SetNoDataValue(-9999);band.WriteArray(a)
        gdal.FillNodata(band,None,int(600/res),6)
        a=band.ReadAsArray()
        assert a.min()>=10
    print(key,'L93',a.shape,stats,flush=True)
    stats['min_m']=round(float(a.min()),2)
    stats['max_m']=round(float(a.max()),2)
    return a,gt,stats
def grid(key,old,oldmeta):
    a,gt,stats=source(key)
    x,y,x1,y1,step,res=grids[key]
    w=round((x1-x)/step)+1;h=round((y1-y)/step)+1
    assert x+(w-1)*step==x1 and y+(h-1)*step==y1
    meta=dict(x=x,y=y,step=step,width=w,height=h)
    # Anti-alias filter before decimation, avoiding integer stair-steps.
    a=ndi.gaussian_filter(a,0.30*step/res,mode='nearest')
    z=np.empty((h,w),np.float32)
    for start in range(0,h,200):
        stop=min(start+200,h)
        X,Y=np.meshgrid(x+step*np.arange(w),y+step*np.arange(start,stop))
        l93x,l93y=toL93(X,Y)
        i=(l93y-gt[3])/gt[5]-.5
        j=(l93x-gt[0])/gt[1]-.5
        assert min(i.min(),j.min())>=0 and i.max()<len(a)-1 and j.max()<a.shape[1]-1
        z[start:stop]=ndi.map_coordinates(a,[i,j],order=1)
        if old is not None:
            # Taper so nested grids share the same heights at the four outer edges.
            margin=2*oldmeta['step']
            d=np.minimum.reduce([X-x,Y-y,x1-X,y1-Y])
            m=d<margin
            blend=d[m]/margin
            blend=blend**2*(3-2*blend)
            oldsample=ndi.map_coordinates(old,[(Y[m]-oldmeta['y'])/oldmeta['step'],(X[m]-oldmeta['x'])/oldmeta['step']],order=1,output=np.float32)*.1
            z[start:stop][m]=oldsample*(1-blend)+z[start:stop][m]*blend
    zz=np.rint(z*10).astype('<i2')
    write(key,meta,zz)
    print(key,meta,'altitudes',zz.min()/10,zz.max()/10,flush=True)
    return zz,meta,stats
if __name__=='__main__':
    source_stats={};z=meta=None;allmeta={}
    for key in grids:
        z,meta,stats=grid(key,z,meta)
        source_stats[key]=stats;allmeta[key]=meta
    (output/'grilles.json').write_text(json.dumps(allmeta))
    urls={p.stem:[p.read_text(),hashlib.sha256(p.with_suffix('.tif').read_bytes()).hexdigest()]for p in sorted(cache.glob('*.url'))}
    (root/'sources.json').write_text(json.dumps(dict(stats=source_stats,rasters=urls),indent=2))
