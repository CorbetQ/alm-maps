// GTFS Realtime 2.0, sous-ensemble VehiclePositions. Pas de coordonnées
// du téléphone. Le réseau est interrogé par Android, jamais par la WebView.
import {projeterTram} from './physique.js'
const utf8=new TextDecoder('utf-8',{fatal:true})
const text=b=>b instanceof Uint8Array?utf8.decode(b).slice(0,120):null
export const fraiche=(t,maintenant)=>Number.isInteger(t)&&maintenant-t<=90&&t-maintenant<=30

function* champs(buf){
  if(!(buf instanceof Uint8Array))return
  const view=new DataView(buf.buffer,buf.byteOffset,buf.byteLength)
  let i=0
  function entier(){
    let v=0
    for(let n=0;n<10;n++){
      const octet=view.getUint8(i++)
      v+=(octet&127)*2**(7*n)
      if(octet<128)return v
    }
    throw Error('Entier protobuf invalide')
  }
  while(i<buf.length){
    const tag=entier(),id=Math.floor(tag/8)
    if(!id)throw Error('Clé protobuf invalide')
    switch(tag&7){
      case 0: yield [id,entier()];break
      case 1: i+=8;break
      case 2:{
        const n=entier()
        if(n>buf.length-i)throw Error('Bloc protobuf tronqué')
        yield [id,buf.subarray(i,i+n)];i+=n;break
      }
      case 5: yield [id,view.getFloat32(i,true)];i+=4;break
      default: throw Error('Encodage protobuf inconnu')
    }
    if(i>buf.length)throw Error('Fin protobuf incorrecte')
  }
}
const objet=buf=>Object.fromEntries(champs(buf))
export function vehicules(base64,maintenant=Date.now()/1000){
  if(typeof base64!=='string'||!base64.length||base64.length>1400000)return []
  try{
    const flot=Uint8Array.from(atob(base64),c=>c.charCodeAt(0))
    let valide=false
    const releves=new Map()
    for(const [id,entree] of champs(flot)){
      if(id===1){
        const header=objet(entree)
        valide=fraiche(header[3],maintenant)&&!header[2]
      }
      if(id!==2)continue
      const entite=objet(entree)
      if(entite[2]||!entite[4])continue
      const v=objet(entite[4]),trip=objet(v[1]),p=objet(v[2])
      const line=text(trip[5]),timestamp=v[5],numero=text(objet(v[8])[1])
      if(!['A','B','C'].includes(line)||!numero||!fraiche(timestamp,maintenant))continue
      if(!(p[1]>47.39&&p[1]<47.57&&p[2]>-.69&&p[2]<-.45))continue
      if(releves.get(numero)?.timestamp>=timestamp)continue
      releves.set(numero,{id:numero,line,tripId:text(trip[1]),timestamp,lat:p[1],lon:p[2],
        bearing:p[3]>=0&&p[3]<=360?p[3]:null,speed:p[5]>=0&&p[5]<50?p[5]*3.6:null,
        stopId:text(v[7]),station:v[4]===1})
    }
    return valide?[...releves.values()]:[]
  }catch{return []}
}

// Sur une double voie, départager les tracés proches selon le cap publié.
// Conserver dans l'API la mesure d'origine et ne pas déplacer une rame de
// plus de 25 m pour la dessiner. Les articulations suivent le tracé choisi.
export function positionner(r,sim,plane){
  const [x,y]=plane([r.lon,r.lat])
  const cap=r.bearing===null?null:(r.bearing-90)*Math.PI/180
  const rails=sim.projections?.get(r.line)
  let best=Infinity,anchor=rails?projeterTram(rails,x,y,cap):null
  const line=sim.lines.find(l=>l.id===r.line)
  if(!rails)for(const path of line.paths)for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[u,v]=path[i],dx=u-a,dy=v-b
    const sq=dx*dx+dy*dy
    if(!sq)continue
    const f=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/sq))
    const px=a+dx*f,py=b+dy*f,d2=(px-x)**2+(py-y)**2
    if(d2>625||d2>best)continue
    const angle=Math.atan2(dy,dx)
    const score=d2+(cap===null?0:10*(1-Math.cos(angle-cap)))
    if(score>=best)continue
    best=score;anchor={path,i,x:px,y:py,angle}
  }
  const pos=anchor??{x,y,angle:cap??0}
  const sample=anchor?.sample??(offset=>{
    if(!anchor)return {x:x+offset*Math.cos(pos.angle),y:y+offset*Math.sin(pos.angle),angle:pos.angle}
    const path=anchor.path,step=offset<0?-1:1
    let j=offset<0?anchor.i-1:anchor.i,left=Math.abs(offset),a=pos.x,b=pos.y
    while(j>=0&&j<path.length){
      const dx=path[j][0]-a,dy=path[j][1]-b,d=Math.hypot(dx,dy)
      if(d>0&&(d>=left||j+step<0||j+step===path.length)){
        return {x:a+dx*left/d,y:b+dy*left/d,angle:Math.atan2(step*dy,step*dx)}
      }
      left-=d;a+=dx;b+=dy;j+=step
    }
    return {x:a+step*left*Math.cos(pos.angle),y:b+step*left*Math.sin(pos.angle),angle:pos.angle}
  })
  const stop=sim.stops.find(s=>s.id===r.stopId)?.name??null
  return {...r,sample,x:pos.x,y:pos.y,angle:pos.angle,model:sim.fleet.find(t=>t.id===r.id)?.model??'Citadis',
    status:'live',destination:sim.tripName(r.tripId,r.line),limit:null,stop:r.station?stop:null,nextStop:r.station?null:stop,nextTime:null}
}

// Un flux vide, incomplet ou retardé ne doit ni faire reculer une rame
// ni invalider un point encore frais. La mesure d'origine reste datée.
export function actualiserRames(anciennes,mesures,projeter,maintenant=Date.now()/1000){
  const parId=new Map()
  for(const t of anciennes)if(fraiche(t.timestamp,maintenant))parId.set(t.id,t)
  for(const m of mesures){
    if(fraiche(m.timestamp,maintenant)&&!(parId.get(m.id)?.timestamp>=m.timestamp))
      parId.set(m.id,projeter(m))
  }
  return [...parId.values()]
}
