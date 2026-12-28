import {color} from './formes.js'
import {entreeDediee} from './frontons.js'
// Les coordonnées du MNS sont absolues. La scène de marche et le survol
// choisissent leur propre zéro vertical. Conserver celui de facades.js.
import {modules,batiments,abords} from './volumes-reperes.js'

const visible=(z,x,y,r,range)=>z.aerial?z.inView(x,y,r,81):z.close(x,y,range+r)
const xy=[]
// La scène copie les sommets dans un tampon typé à chaque z.tri. Réutiliser
// ensuite le même espace de travail pour toutes les instances.
function instance(z,key,x,y,base,w,d,h,a,u=0,v=0,feuille){
 const [coords,faces]=modules[key],s=Math.sin(a),c=Math.cos(a)
 for(let i=0,j=0;i<coords.length;i+=3,j++){
  const dx=coords[i]*w*.0001,dy=coords[i+1]*d*.0001
  const p=xy[j]??=([])
  p[0]=x+dx*c-dy*s
  p[1]=y+dx*s+dy*c
  p[2]=base+coords[i+2]*h*.0001+dx*u+dy*v
 }
 for(let i=0;i<faces.length;i+=4){
  const k=faces[i+3],g=(k>>8)&255
  // Les verts sont les couronnes. Conserver les ombres peintes et le bois.
  const teinte=feuille&&g>(k>>16)?color(feuille,g/139):k
  z.tri(xy[faces[i]],xy[faces[i+1]],xy[faces[i+2]],teinte)
 }
}

export function commerces(table){
 for(const [id,b] of Object.entries(batiments)){
  if(!b.entree)continue
  const [name,line]=b.entree
  const type=b.look==='etages'?'parking':b.depot?'depot':'mall'
  const roof=b.look==='tuffeau'?0x586579:b.gris>195?0xe5e4d8:b.gris<128?0x808d93:0xbac0c0
  table.set(+id,{i:100+Number(id),name,type,body:b.depot?0xb7c4c6:0xdbdcd7,line,roof})
 }
}

function porche(z,b,eave){
 const [name,line,x,y,nx,ny,L]=b.entree
 if(!visible(z,x,y,9,92)||z.aerial&&z.m.s<1.1)return
 const a=Math.atan2(-nx,ny),base=z.level(x,y)
 const parking=b.look==='etages',w=Math.min(L*.91,parking?6.7:b.depot?9.2:7.6)
 const h=Math.min(parking?2.75:3.85,eave-base-1.08)
 if(h<1.96)return
 const d=parking?3.5:Math.min(4.5,w*.66)
 instance(z,parking?'abri':'portique',x,y,base,w,d,h,a)
 const p=(u,v,t)=>[x+ny*u+nx*v,y-nx*u+ny*v,base+t]
 const l=Math.min(.91*L,Math.max(w,name.length*.38)),H=Math.min(1,l*.215)
 z.box(...p(0,.23,h-.04),l,.46,H,line,a)
 const uv=z.page.piece('site/enseigne/'+name,480,88,(c,W,T)=>{
  c.fillStyle='#'+line.toString(16).padStart(6,'0')
  c.fillRect(0,0,W,T)
  c.fillStyle='#fffef9';c.font='bold 54px sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  c.fillText(name,W*.5,T*.51,W*.94)
 })
 if(uv)z.quad(p(-l/2,.478,h-.04),p(l/2,.478,h-.04),p(l/2,.478,h+H-.04),p(-l/2,.478,h+H-.04),undefined,uv)
}

const bord={
 tuffeau:['corniche',.47,.43],
 acier:['acrotere',.39,.32],
 etages:['acrotere',.52,.41],
 coque:['membrane',1.22,1.52]
}
export function reliefsBlender(z,f,edges,tops,eave,ground){
 const b=batiments[f.id]
 if(!b)return
 if(b.entree&&!entreeDediee(f.id))porche(z,b,eave)
 const scale=z.aerial?z.m.s:Infinity
 if(scale<.82)return
 if(tops&&b.marks.length){
  const ref=z.aerial?(z.m.model.get(f.X,f.Y)||f.p.a||0)-ground:z.origin
  for(const [k,x,y,w,d,h,Z,a,u,v] of b.marks){
   const radius=Math.hypot(w,d)*.5
   if(scale*w<2.8||!visible(z,x,y,radius,h>1?135:88))continue
   // Les modules répétitifs éloignés passent à deux triangles, en gardant
   // l'orientation et le dévers de l'emprise au lieu d'un rectangle horizontal.
   if(h<1&&(scale*d<3.1||!z.aerial&&!z.close(x,y,49))){
    const c=Math.cos(a),s=Math.sin(a)
    const p=(i,j)=>[x+i*c-j*s,y+j*c+i*s,Z-ref+h+i*u+j*v]
    z.quad(p(-w/2,-d/2),p(w/2,-d/2),p(w/2,d/2),p(-w/2,d/2),k==='solaire'?0x3e526a:k==='zinc'?0x758993:0x9ecbd1)
   }else instance(z,k,x,y,Z-ref,w,d,h,a,u,v)
  }
 }
 const lip=bord[b.look]
 if(!lip||scale<(b.look==='coque'?1.1:2.1))return
 const [k,w,h]=lip
 for(const {A,B,len,u,v} of edges){
  const x=(A[0]+B[0])/2,y=(A[1]+B[1])/2,H=(A[2]+B[2])/2
  if(len<1.45||!visible(z,x,y,len*.51+1,65))continue
  const slope=(B[2]-A[2])/len,a=Math.atan2(v,u)
  if(Math.abs(slope)<.17)instance(z,k,x,y,H-h*.73,len+.035,w,h,a,slope)
  if(b.look==='etages'&&len>3.1){
   for(let top=ground+2.94;top<Math.min(A[2],B[2])-.58;top+=2.94){
    instance(z,'etage',x,y,top-.13,len+.032,.6,.28,a)
   }
  }
 }
}

export function espacesBlender(z){
 for(const [k,x,y,w,d,h,a] of abords){
  if(k in histoire||!visible(z,x,y,Math.hypot(w,d)/2,102))continue
  if(z.aerial&&z.m.s*w<3.7)continue
  instance(z,k,x,y,z.level(x,y),w,d,h,a)
 }
}

export function arbreBlender(z,x,y,level,h,r,seed,teinte){
 const ratio=h/r
 const k=ratio>4?'fastigie':ratio<2.25?'etale':'rond'
 instance(z,k,x,y,level,2*r,2*r,h,seed,0,0,teinte)
}

// Supprimer les enveloppes génériques à la même distance que leur remplacement.
// Les instances patrimoniales suivent le commutateur des bâtiments.
const histoire={donjon:44934969,moulin:44958789,dolmen:0}
export function histoireBlender(z){
 for(const [k,x,y,w,d,h,a] of abords){
  if(!(k in histoire)||!z.close(x,y,150))continue
  const id=histoire[k]
  if(z.m.temps&&!z.m.temps.detail(z,{bid:id,id:k}))continue
  if(z.aerial&&id&&z.m.selected===id)continue
  if(z.aerial)z.code=z.codes.get(id)||0
  if(id&&z.F.bati)z.F.bati=z.F.bati.filter(f=>f.id!==id)
  instance(z,k,x,y,z.level(x,y),w,d,h,a)
 }
}

export function abriBlender(z,x,y,h,l,w,a){
 instance(z,'halte',x,y,h,l,w,2.73,a)
}
export function amarrageBlender(z,x,y,h,a){
 instance(z,'bitte',x,y,h,.57,.29,.26,a)
}
