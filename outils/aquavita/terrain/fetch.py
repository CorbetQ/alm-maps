#!/usr/bin/python3
from pathlib import Path
import numpy as np, requests, time, subprocess, json, concurrent.futures
from math import *
from osgeo import gdal,osr
from pyproj import Transformer
gdal.UseExceptions()
proj=Transformer.from_crs('EPSG:3857','EPSG:2154',always_xy=True)
a=cos(radians(47.47));x0,y0=Transformer.from_crs('EPSG:4326','EPSG:3857',always_xy=True).transform(-.555,47.47)
def toL93(x,y):return proj.transform(x0+x/a,y0-y/a)
grids={
    # Plan local, points extrêmes inclus. Pas source indépendant du pas final
    'metro':[-18000,-19300,22200,15700,5, 5],
    'angers':[-4950,-6480,3900,3850,2, 2],
    'centre':[-1600,-1900,1400,1300,1, 1],
}
import sys
root=Path(sys.argv[1])
root.mkdir(parents=True,exist_ok=True)
cache=root/'cache';cache.mkdir(exist_ok=True)
layer='IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93'
def chunks(key,grid):
    x,y,x1,y1,step,res=grid
    xs,ys=toL93(np.array([x,x,x1,x1]),np.array([y,y1,y1,y]))
    xmin=floor(min(xs)/res-8)*res;ymin=floor(min(ys)/res-8)*res
    xmax=ceil(max(xs)/res+8)*res;ymax=ceil(max(ys)/res+8)*res
    def slice_axis(lo,hi):
        n=(hi-lo)//res
        k=ceil(n/1750)
        return [lo+round(n*i/k)*res for i in range(k+1)]
    XX=slice_axis(xmin,xmax)
    YY=slice_axis(ymin,ymax)
    for i,(l,r) in enumerate(zip(XX,XX[1:])):
        for j,(b,t) in enumerate(zip(YY,YY[1:])):
            yield key, f'{key}-{res}-{i}{j}',l,b,r,t,res
def fetch(row):
    key,fn,l,b,r,t,res=row
    params=dict(SERVICE='WMS',VERSION='1.3.0',REQUEST='GetMap',LAYERS=layer,STYLES='normal',FORMAT='image/geotiff',CRS='EPSG:2154',BBOX=f'{l},{b},{r},{t}',WIDTH=(r-l)//res,HEIGHT=(t-b)//res)
    url=requests.Request('GET','https://data.geopf.fr/wms-r/wms',params=params).prepare().url
    print(fn,params['BBOX'],params['WIDTH'],params['HEIGHT'],flush=True)
    file=cache/(fn+'.tif')
    if not file.exists() or file.with_suffix('.url').read_text()!=url:
        tmp=file.with_suffix('.part')
        for k in range(3):
            p=subprocess.run(['curl','-sSL','--max-time','110','--fail-with-body','-D',file.with_suffix('.headers'),url,'-o',tmp])
            if p.returncode==0 and tmp.stat().st_size>10000:
                tmp.rename(file);file.with_suffix('.url').write_text(url)
                break
            if tmp.exists():print(tmp.read_bytes()[:400],flush=True)
            time.sleep(6+10*k)
        else: raise RuntimeError(url)
    ds=gdal.Open(str(file))
    z=ds.ReadAsArray()
    good=(z>0)&(z<500)
    print(fn,'valid',good.mean(),'range',np.percentile(z,[0,1,50,99,100]),flush=True)
    return file
def rows():
    return [r for key,grid in grids.items() for r in chunks(key,grid)]
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(2) as pool:list(pool.map(fetch,rows()))
