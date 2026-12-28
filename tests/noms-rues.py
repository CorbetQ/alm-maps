"""Comparer le placement des libellés sur la même projection. Nécessite Playwright et Chromium."""
import argparse
import csv
import json
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('temoin',type=Path,help='atlas.js de la version 2.8.0')
parser.add_argument('csv',type=Path)
parser.add_argument('--chromium',default='/usr/bin/chromium')
parser.add_argument('--serie',choices=['tout','temoins','communes'],default='tout')
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]
atlas=root/'app/src/main/assets/atlas'
class Source(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw):
        super().__init__(*a,directory=str(atlas),**kw)
    def log_message(self,*a): pass
    def do_GET(self):
        if self.path=='/mobile.js':
            data=(atlas/'mobile.js').read_bytes().replace(b'const bridge=window.Angers',b'window.mm=map;window.wgs=wgs;const bridge=window.Angers')
        elif self.path=='/temoin.js':
            data=args.temoin.read_bytes()
        else:
            return super().do_GET()
        self.send_response(200)
        self.send_header('Content-type','text/javascript')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)

controle="""async () => {
 const ancien=(await import('./temoin.js')).Atlas.prototype.labels
 const {W,H,pick,silhouettes}=mm.model
 const volume=mm.rendered3D
 const F=(volume?mm.reliefCache:mm.planCache).F
 const boxes=mm.showPins(0)
 const w=volume?W:mm.el.width,h=volume?H:mm.el.height
 const sx=w/mm.w,sy=h/mm.h
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d',{willReadFrequently:true})
 c.setTransform(sx,0,0,sy,0,0)
 const camera=Object.assign(Object.create(mm),{c,transit:null})
 await document.fonts.ready
 function essai(labels){
  const copie={...F,labelKey:null,visibleLabels:null}
  const t=performance.now()
  labels.call(camera,copie,[...boxes])
  const dt=performance.now()-t
  const rues=copie.visibleLabels.filter(r=>r[5]===520)
  const impacts=[]
  if(volume)for(const [txt,x,y,size,color,weight,angle,style,a,b] of rues){
   const l=Math.max(0,Math.floor((x-a-8)*sx)),t=Math.max(0,Math.floor((y-b-8)*sy))
   const r=Math.min(W,Math.ceil((x+a+8)*sx)),d=Math.min(H,Math.ceil((y+b+8)*sy))
   c.save();c.resetTransform();c.clearRect(l,t,r-l,d-t);c.restore()
   c.save();c.translate(x,y);c.rotate(angle)
   c.font='520 '+size+'px Atlas, sans-serif';c.lineWidth=3.5
   c.strokeText(txt,0,0);c.fillText(txt,0,0);c.restore()
   const rgba=c.getImageData(l,t,r-l,d-t).data
   let count=0
   for(let j=t,k=3;j<d;j++)for(let i=l;i<r;i++,k+=4){
    const p=j*W+i
    if(rgba[k]>=16&&(pick[p]||(silhouettes&&(silhouettes[p>>3]&(1<<(p&7))))))count++
   }
   if(count)impacts.push([txt,count])
  }
  return {rues,dt,impacts,all:copie.visibleLabels}
 }
 const a=essai(ancien),b=essai(mm.labels)
 if(!volume&&JSON.stringify(a.all)!==JSON.stringify(b.all))throw Error('Différence sur le plan')
 if(!volume)return {n:[a.rues.length,0,b.rues.length,0],test:true}
 return {n:[a.rues.length,a.impacts.length,b.rues.length,b.impacts.length],avant:a.impacts,apres:b.impacts,noms:b.rues.map(v=>v[0]),temps:[a.dt,b.dt]}
}"""
views=json.loads((root/'outils/ardoisieres/cadrages.json').read_text())
temoins={k:views[k]['vue'] for k in ['49007','49015','49020','49028','49353','49377','Ice','Arb','Mét','moulin','plan','quai']}
temoins.update({
 'Mail Ouest':[240.5,-452.21,6,.86,2.1],
 'Mail Est':[240.5,-452.21,4,.65,-1.7],
 'Ralliement':[211,-109,6,.95,.14],
 'Doutre':[-430,-660,4,.88,-.77],
 'Saint-Laud':[-137,596,3,.75,.32],
 'Saint-Serge':[512,-1020,2.45,.64,1.77],
 'La Fayette':[210,970,1.7,.76,-1.07],
 'Roseraie':[245,2590,1.19,.85,.39],
})
angles=[0,.79,1.57,2.36,3.14,-2.36,-1.57,-.79]
communes={v['commune']:[*v['vue'][:2],3.2,.76,angles[i%8]]
          for i,(k,v) in enumerate(views.items()) if k.isdecimal()}
assert len(temoins)==20 and len(communes)==29
cases=temoins if args.serie=='temoins' else communes if args.serie=='communes' else {**temoins,**communes}
server=ThreadingHTTPServer(('127.0.0.1',0),Source)
Thread(target=server.serve_forever,daemon=True).start()
errors=[];volumes=[];plans=0
portrait=dict(width=420,height=720)
paysage=dict(width=726,height=448)
with sync_playwright() as pw, args.csv.open('w',newline='',encoding='utf-8-sig') as file:
    rows=csv.writer(file,delimiter=';',lineterminator='\n')
    rows.writerow(['vue','x','y','echelle','inclinaison','angle','noms_avant','superposes_avant','noms_apres','superposes_apres','largeur','hauteur'])
    b=pw.chromium.launch(executable_path=args.chromium,headless=True,args=['--enable-unsafe-swiftshader'])
    p=b.new_page(viewport=portrait if args.serie=='communes' else paysage,device_scale_factor=1.45,is_mobile=True,has_touch=True,locale='fr-FR',timezone_id='Europe/Paris')
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.add_init_script('window.Angers={message:()=>{}}')
    p.set_default_timeout(220000)
    p.goto('http://127.0.0.1:%s/index.html'%server.server_port)
    ready='window.mm&&mm.transit&&mm.rendered3D&&!mm.model.job&&mm.model.view&&mm.reliefCache?.F&&mm.model.viewKey()===mm.model.key&&!mm.model.loading&&!mm.streets.pending'
    p.wait_for_function(ready)
    p.evaluate('carte("settings",[true,false,{trams:false}]);carte("ambiance",["day",0,0,0,0])')
    for code,v in cases.items():
        if code in communes and p.viewport_size!=portrait:
            p.set_viewport_size(portrait)
            p.wait_for_function('mm.w===420 && mm.h===720',timeout=20000)
        p.evaluate('v=>carte("view",[wgs(v),v[2],v[4],v[3],true])',v)
        p.wait_for_timeout(300)
        state=ready if v[3] else '!mm.moving&&!mm.rendered3D&&mm.planCache?.F&&!mm.streets.pending&&!mm.roads.pending'
        p.wait_for_function(state)
        assert not errors,errors
        assert p.evaluate('v=>Math.hypot(mm.X-v[0],mm.Y-v[1])<.1',v)
        result=p.evaluate(controle)
        print(code,result,flush=True)
        rows.writerow([code,*v,*result['n'],p.viewport_size['width'],p.viewport_size['height']]);file.flush()
        if v[3]:
            assert 'apres' in result,code
            volumes.append(result['n'])
        else:
            assert result['test'],code
            plans+=1
    b.close()
server.shutdown()
avant,anciens,apres,nouveaux=map(sum,zip(*volumes))
print(len(volumes),'vues 3D,',plans,'plans identiques')
print('Noms et conflits avant',avant,anciens,'puis',apres,nouveaux)
assert nouveaux==0 and apres>0
