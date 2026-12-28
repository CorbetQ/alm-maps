"""Planche locale de lecture des images, sans dépôt de photographies."""
from voir import *
def vue(v,w,h):
    pid=v['id'];fiche=json.load(open(photos/(pid+'.json')))
    im=Image.open(photos/(pid+'.jpg')).convert('RGB')
    p=fiche['properties']
    fov=p.get('pers:interior_orientation',{}).get('field_of_view')
    if fov==360 and p.get('view:azimuth') is not None:
        # Projection perspective vers le point cible à partir de la sphère.
        delta=math.radians(v['cap']-p['view:azimuth'])
        y,x=np.mgrid[0:h,0:w]
        f=w/(2*math.tan(math.radians(49)))
        alpha=np.arctan((x-w*.5)/f)
        beta=np.arctan((y-h*.43)/f*np.cos(alpha))
        u=np.mod((.5+(alpha+delta)/(2*math.pi))*im.width,im.width).astype(int)
        vv=np.minimum(im.height-1,np.maximum(0,(.5+beta/math.pi)*im.height)).astype(int)
        return Image.fromarray(np.asarray(im)[vv,u])
    im.thumbnail((w,h),Image.Resampling.LANCZOS)
    return im
def planche(name,i0,n=20,nx=4,w=336,h=185):
    r=json.load(open(work/(name+'.json')))
    ny=math.ceil(min(len(r)-i0,n)/nx)
    im=Image.new('RGB',(w*nx,(h+20)*ny),'#152b36');dr=ImageDraw.Draw(im)
    for k,item in enumerate(r[i0:i0+n]):
        x=k%nx*w;y=k//nx*(h+20)
        t=f"{i0+k:03} {item['nom'][:25]} ({round(item['x'])},{round(item['y'])})"
        dr.text((x+4,y+h+3),t,fill='white')
        try: q=vue(item,w,h)
        except Exception as e: print(t,str(e)[:76]);continue
        im.paste(q,(x+(w-q.width)//2,y+(h-q.height)//2))
    im.save(work/(name+str(i0)+'.jpg'),quality=92)
if __name__=='__main__':planche(sys.argv[2],*map(int,sys.argv[3:]))
