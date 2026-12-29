import {ajouterLisieres} from './lisieres.js'
import {arbresProches} from './arbres-proches.js'
import {debutVent,feuillage,branchage} from './saisons.js'
import {luminaireTram} from './lampes-irigo.js'
import {catenaire} from './catenaire.js'
import {supportTram} from './tram-supports.js'
import {lacPas} from './tram-profil.js'
import {color,clamp} from './formes.js'
const metal=0x465b64,post=0x344653,al=0xa9b8ba,cream=0xffefcf,red=0xc5393b
function leaf(z,x,y,b,r,h,seed,teinte){
 const n=r>2.4?9:7,L=seed%13*1.7+1
 const base=teinte||[0x6da751,0x71a958,0x588f51,0x619c52,0x80b453,0x83a953][(seed>>>0)%6]
 let ring
 for(let j=0;j<=5;j++){
  const rad=Math.sin(j/5*Math.PI),a=[]
  for(let i=0;i<n;i++){
   const k=i*Math.PI*2/n+j%2*.25,scale=rad*r*(.98+.081*Math.sin(i*18+L*j))
   a.push([x+Math.cos(k)*scale,y+Math.sin(k)*scale,b+h*.5*(1-Math.cos(j/5*Math.PI))+.09*rad*Math.cos(i*13+L)])
  }
  if(j)for(let i=0;i<n;i++){
   const k=(i+1)%n,f=.57+j*.117+.105*Math.cos(i*6.28/n+1.6)+.047*Math.sin(i*L+j)
   z.tri(ring[i],ring[k],a[i],color(base,f))
   z.tri(a[i],ring[k],a[k],color(base,f+.05))
  }
  ring=a
 }
}
export function tree(z,x,y,h,r,id){
 if(z.m.temps?.sansArbre?.(x,y))return
 if(x>-264&&x< -106&&Math.abs(y+484.8-.436*(x+242.5))<4.2)return
 if(z.m.layers.trees===false||!z.close(x,y,122))return
 const b=z.z(x,y),teinte=feuillage(z.m.saison,x,y)
 debutVent(z,x,y,b,h)
 if(teinte===0){
  branchage(z,x,y,b,h,r)
  z.vent=null
  return
 }
 z.bar([x,y,b-.2],[x,y,b+h*.79],Math.min(.34,h*.031),0x795442,7,h*.009)
 if(z.close(x,y,54)){
  for(let i=0;i<3;i++){
   const a=id+i*2.08,u=x+r*.56*Math.cos(a),v=y+r*.56*Math.sin(a)
   z.bar([x,y,b+h*.34],[u,v,b+h*.68],h*.016,0x6b513d,5,h*.007)
   leaf(z,u,v,b+h*(.37+(i%2)*.08),r*.62,h*.45,id+i,teinte)
  }
 }
 leaf(z,x,y,b+h*.44,r*.94,h*.57,id,teinte)
 z.vent=null
 for(const c of (z.aerial?[z.ctx]:[z.ctx,z.nearby])){c.fillStyle='rgba(57,61,73,.18)';c.beginPath()
 c.ellipse(x+h*.28,y+h*.37,r,r*.75,.6,0,Math.PI*2);c.fill()}
}
function barrier(z,r){
 const k=r.type,a=r.xy,wall=k.includes('wall'),fol=k==='hedge'||k==='tree_row'
 const h=r.h||(fol?1.54:k==='city_wall'?3.3:wall?1.37:1.04)
 const w=fol?.4:wall?.145:.043
 for(let i=1;i<a.length;i++){
  const [x,y]=a[i-1],[u,v]=a[i],dx=u-x,dy=v-y,l=Math.hypot(dx,dy)
  if(l<.05)continue
  const n=Math.ceil(l/(k==='tree_row'?8:fol?2.16:wall?4.3:2.9)),ang=Math.atan2(dy,dx)
  for(let j=0;j<n;j++){
   const px=x+j/n*dx,py=y+j/n*dy,bx=x+(j+1)/n*dx,by=y+(j+1)/n*dy
   if(!z.close(px,py,99))continue
   const b=z.level(px,py),t=z.level(bx,by),X=(px+bx)/2,Y=(py+by)/2,D=l/n
   if(k==='tree_row'){tree(z,px,py,6.6,2.1,100+i+j);continue}
   if(wall||fol){
    z.box(X,Y,Math.min(b,t)-.21,D+.07,w*2,h+Math.abs(b-t)+.21,fol?0x65934e:0xc2b299,ang)
    if(wall)z.box(X,Y,Math.max(b,t)+h-.05,D+.08,.34,.12,0xe8dbc4,ang)
    else if(z.close(px,py,62))leaf(z,X,Y,Math.max(b,t)+h-.45,Math.min(1.05,D*.63),.88,j+i)
   }else{
    z.bar([px,py,b-.1],[px,py,b+h],.045,metal,4)
    for(const f of [.48,.94])z.bar([px,py,b+h*f],[bx,by,t+h*f],k==='guard_rail'?.087:.033,al,4)
    if(z.close(px,py,20))for(let w=1;w<9;w++){
     const x=px+(bx-px)*w/9,y=py+(by-py)*w/9,q=b+(t-b)*w/9
     z.bar([x,y,q+.09],[x,y,q+h*.93],.013,metal,3)
    }
   }
  }
 }
}
function sign(z,r,p,a,b){
 const s=r.type,c=r.code||'',stop=s==='stop',yielding=s==='give_way',blue=/C115|C20/.test(c)
 const h=2.19,rad=yielding?.515:.401,N=stop?8:yielding?3:blue?4:20
 const center=p(.016,0,h),tilt=yielding?-Math.PI/2:stop?Math.PI/8:blue?Math.PI/4:0
 const circle=(i,r,u)=>{const a=i/N*2*Math.PI+tilt;return p(u,Math.cos(a)*r,h+Math.sin(a)*r)}
 const label=stop?'STOP':c.match(/B14\[(\d+)/)?.[1]||(/B30/.test(c)?'30':null)
 for(let i=0;i<N;i++){
  z.tri(center,circle(i,rad,.016),circle(i+1,rad,.016),blue?0x356097:red)
  z.tri(p(-.04,0,h),circle(i,rad,-.04),circle(i+1,rad,-.04),al)
  if(!blue&&!stop&&c!=='FR:B1')z.tri(p(.028,0,h),circle(i,rad*.74,.028),circle(i+1,rad*.74,.028),0xfff9e9)
  if(stop)z.quad(circle(i,rad,.022),circle(i+1,rad,.022),circle(i+1,rad*.935,.022),circle(i,rad*.935,.022),0xfff8ea)
 }

 if(c==='FR:B1')z.quad(p(.04,-.3,h-.065),p(.04,.3,h-.065),p(.04,.3,h+.065),p(.04,-.3,h+.065),cream)
 if(label||blue){
  const uv=z.page.piece('panel'+(label||c),112,52,(q,w,H)=>{
   q.fillStyle=stop?'#c5393b':blue?'#356097':'#fff9e9';q.fillRect(0,0,w,H)
   q.fillStyle=stop||blue?'white':'#1f3643';q.font='900 43px sans-serif';q.textAlign='center';q.textBaseline='middle'
   q.fillText(label||'▲',56,28,106)
  })
  if(uv)z.quad(p(.048,-.31,h-.14),p(.048,.31,h-.14),p(.048,.31,h+.14),p(.048,-.31,h+.14),undefined,uv)
 }
}
export function streetObjects(z){
 const f=z.F.street
 // Même sans paquet de mobilier, conserver les arbres de la carte.
 const points=f?(f.extra||[]).filter(r=>r.type!=='front').concat(f.equipment):[]
 const treePts=[]
 for(const t of z.aerial||z.m.layers.trees===false?[]:arbresProches(z.m.temps?z.m.model.trees:ajouterLisieres(z.m.model.trees),z.x,z.y,117)){
  const x=t[0]*.1,y=t[1]*.1
  if(z.close(x,y,117))treePts.push([x,y,t[2]*.1,t[3]*.1,Math.abs(t[0]+t[1])])
 }
 for(const v of treePts)tree(z,...v)
 if(!f&&!z.aerial&&z.m.layers.trees!==false){
  for(const a of z.F.tree||[]){
   if(z.close(a.X,a.Y,117)&&!treePts.some(([x,y])=>Math.hypot(x-a.X,y-a.Y)<2.6))
    tree(z,a.X,a.Y,6+a.id%5,2.4+a.id%9*.19,a.id)
  }
 }
 for(const r of points){
  const k=r.type||r.kind,[x,y]=r.xy[0],h=r.h||1
  if(k==='wire'){
   for(let i=1;i<r.xy.length;i++){
    const [a,b]=r.xy[i-1],[u,v]=r.xy[i]
    if(!z.close(a,b,172))continue
    const l=Math.hypot(a-u,b-v),n=Math.ceil(l/(r.rail==='tram'?lacPas:6))
    for(let j=0;j<n;j++){
     const pt=(t,w=0)=>{const x=a+(u-a)*t/n,y=b+(v-b)*t/n;return [x,y,z.level(x,y)+h+w]}
     z.bar(pt(j),pt(j+1),.023,post,4)
     if(r.rail!=='tram'){
      z.bar(pt(j,.85),pt(j+1,.85),.024,metal,4)
      z.bar(pt(j),pt(j,.85),.012,metal,3)
     }
    }
   }
   continue
  }
  if(['wall','retaining_wall','city_wall','hedge','tree_row','guard_rail','handrail','railing','fence','chain'].includes(k)){barrier(z,r);continue}
  if(!z.close(x,y,k==='tree'?116:90))continue
  const a=r.angle??r.a??0,u=Math.cos(a),v=Math.sin(a),b=z.z(x,y),low=b-.18
  const p=(j,l,t)=>[x+u*j-v*l,y+v*j+u*l,b+t]
  const box=(j,l,t,w,d,h,col)=>z.box(x+u*j-v*l,y+v*j+u*l,b+t,w,d,h,col,a)
  const pole=(H,w=.075,K=metal)=>z.bar([x,y,low],[x,y,b+H],w,K,7)
  const line=(A,B,w,k)=>z.bar(p(...A),p(...B),w,k,6)
  const seed=Math.abs(parseInt(String(r.id).replace(/^\D+/,''))||12)
  if(k==='tree'){
   if(!treePts.some(([a,b])=>Math.hypot(a-x,b-y)<2.6))tree(z,x,y,r.h||5.5+seed%5,1.8+seed%13/10,seed)
   continue
  }
  if(k==='pitch'||k==='swimming_pool'||k==='mini_roundabout')continue
  if(z.close(x,y,57)){
   for(const c of (z.aerial?[z.ctx]:[z.ctx,z.nearby])){c.fillStyle='rgba(24,36,51,.23)';c.beginPath();c.ellipse(x+.1,y+.14,k==='bench'?.5:.23,k==='bench'?1:.2,a,0,Math.PI*2);c.fill()
   if(r.h){c.lineWidth=.12;c.strokeStyle='rgba(31,53,70,.24)';c.beginPath();c.moveTo(x,y);c.lineTo(x+.34*h,y+.43*h);c.stroke()}}
  }
  switch(k){
   case 'lamp':case 'support':case 'pole':{
    if(k==='support'){
     const model=r.rail==='tram'?supportTram:catenaire
     model(r,b,(x,y)=>z.level(x,y),(a,d,w,col)=>z.bar(a,d,w,col,w>.09?7:4),z.close(x,y,48))
     break
    }
    if(k==='lamp'&&r.form){
     luminaireTram(r,line,box,z.close(x,y,48))
     if(!z.aerial)(z.lamps??=[]).push(p(r.arm,0,h-.14))
     break
    }
    pole(h,.094,k==='pole'?al:metal);pole(.64,.142,post)
    if(k==='lamp'){
     const d=r.arm??.34,led=r.lampType==='led'
     pole(h*.4,.11,metal)
     box(.095,0,.94,.045,.086,.32,post)
     line([0,0,.61],[0,0,.705],.147,al)
     if(d>.2){
      let prev=[0,0,h-.87]
      for(let j=1;j<=6;j++){
       const t=j/6,q=[d*t*t,0,h-.87*(1-t)**2]
       line(prev,q,.057,metal);prev=q
      }
      if(h>7)line([0,0,h-1.11],[d*.72,0,h-.08],.037,metal)
      box(d,0,h-.04,led?.85:.69,.36,.127,post)
      box(d,0,h-.125,led?.74:.52,.31,.09,0xffedb7)
     }else{
      line([0,0,h-.51],[0,0,h-.38],.228,post)
      line([0,0,h-.38],[0,0,h-.06],.185,0xffedb7)
      for(let i=0;i<4;i++){const a=i*Math.PI/2;line([.15*Math.sin(a),.15*Math.cos(a),h-.39],[.212*Math.sin(a),.212*Math.cos(a),h-.06],.022,metal)}
      line([0,0,h-.07],[0,0,h+.015],.251,post)
      line([0,0,h],[0,0,h+.123],.117,post)
     }
     if(!z.aerial)(z.lamps??=[]).push(p(d,0,h-.14))
    }
    break
   }
   case 'stop':case 'give_way':case 'sign':pole(2.28,.049,al);sign(z,r,p,x,y);break
   case 'signal':case 'pedLight':{
    const ped=k==='pedLight',hh=ped?.53:.91,l=ped&&r.shared?.29:0
    pole(h-.16,.07,post);pole(.26,.13,metal);box(.063,l,h-hh,.26,.38,hh,0x21343e)
    for(let i=0;i<(ped?2:3);i++){
     const q=h-hh*(i+.5)/(ped?2:3)
     line([.183,l,q],[.241,l,q],.108,i===0?0xf93d33:i===1&&!ped?0x915736:0x26685b)
     box(.233,l,q+.106,.134,.24,.036,post)
    }
    if(!ped&&h>2.9)box(.1,0,1.34,.154,.19,.42,post)
    break
   }
   case 'shelter':{
    const w=clamp(r.w||3.8,2.25,8)
    for(const d of [-w*.46,w*.46]){
     box(-.43,d,0,.082,.08,2.47,metal)
     box(.44,d,0,.067,.067,2.45,metal)
     box(0,d,1,.96,.04,.066,al)
    }
    box(0,0,2.45,1.48,w,.14,post)
    box(0,0,2.57,1.35,w-.1,.036,0x9bd9dd)
    box(-.45,0,1.91,.083,w,.33,0x157978)
    box(-.45,0,.92,.071,w,.062,al)
    box(-.27,0,.46,.39,w*.56,.075,0xb47c48)
    box(-.07,w*.44,.65,.76,.095,1.37,0xf5ebca)
    break
   }
   case 'bench':
    for(const j of [-.68,.68])box(0,j,-.03,.47,.06,.52,metal)
    for(let j=0;j<4;j++)box(j*.143-.22,0,.46,.126,1.73,.058,0xb07344)
    for(const j of [.65,.8])box(-.23,0,j,.052,1.73,.12,0xbd8453)
    for(const j of [-.72,.72])box(-.21,j,.42,.057,.073,.45,metal)
    break
   case 'bin':pole(.86,.206,0x3e645d);pole(.16,.218,metal);box(0,0,.82,.39,.39,.033,post);break
   case 'post_box':pole(.93,.06);box(0,0,.89,.34,.5,.55,0xf8c92b);box(.17,0,1.21,.04,.31,.04,metal);break
   case 'bollard':pole(h,.092,post);box(0,0,h-.18,.17,.17,.084,cream);break
   case 'cycleRack':
    for(const j of [-.33,.33]){
     for(const i of [-.34,.34])line([j,i,0],[j,i,.81],.043,metal)
     line([j,-.34,.81],[j,.34,.81],.043,metal)
    }break
   case 'hydrant':pole(.86,.145,0xc34035);pole(.15,.193,metal);line([0,-.24,.63],[0,.24,.63],.081,0xc53529);break
   case 'stopPost':pole(2.52,.055);box(0,0,1.9,.12,.58,.6,0x0d807a);box(0,0,2.31,.14,.53,.11,0xf9cd55);break
   case 'parking_entrance':case 'information':case 'poster':pole(2,.061);box(0,0,1.24,.115,k==='poster'?1.04:.56,k==='poster'?1.33:.65,k==='poster'?0xdbbb8a:0x286183);break
   case 'tower':case 'mast':pole(r.h||11,.107,al);break
   case 'flagpole':{
    const haut=r.h||11,w=Math.min(1.95,haut*.26)
    pole(haut,.107,al)
    // Pavillon neutre, sans attribuer d'emblème à un mât non documenté.
    const F=(i,j)=>p(w*i/6,.066*Math.sin(i*1.6),haut-.08-w*(.62*j+.019*i))
    debutVent(z,x,y,b,w,true)
    for(let i=0;i<6;i++)z.quad(F(i,0),F(i+1,0),F(i+1,1),F(i,1),i%3?0xfff9ee:0xe9e9da)
    z.vent=null
    break
   }
   case 'street_cabinet':case 'charging_station':case 'recycling':case 'transformer':box(0,0,-.06,.53,.78,1.21,k==='charging_station'?0x29917e:0xa8b1a6);box(0,0,1.15,.59,.84,.065,0x75837e);break
   case 'gate':case 'swing_gate':case 'lift_gate':case 'cycle_barrier':case 'block':pole(.91,.093,metal);break
   case 'artwork':case 'memorial':box(0,0,0,.72,.72,1.14,0xb9ac94);box(0,0,1.15,.53,.53,.86,0x5c726d);break
   case 'wayside_cross':case 'cross':box(0,0,0,.22,.21,2.94,0x726252);box(0,0,2.05,.21,1.44,.2,0x726252);break
   case 'clock':case 'drinking_water':pole(k==='clock'?2.37:1,.126,metal);break
  }
 }
}
