// Un profil par portion de voie, partagé par toutes les journées et cadencé
// sur le GTFS, sans accélérer au-delà de l'enveloppe pour rattraper un retard.
import {voiesLimitees} from './vitesses.js'

const contraintes=new Map()
for(const [,limite,points] of voiesLimitees)for(let i=1;i<points.length;i++){
  contraintes.set(points[i-1]+';'+points[i],limite)
  contraintes.set(points[i]+';'+points[i-1],limite)
}

// Une mémoire par simulateur. Les adresses des voies et des profils restent
// stables, même si le tampon grandit. Aucun tableau WASM ne sort de ce module.
export async function preparerTram(bytes){
  if(bytes===false)return null
  try{
    if(!bytes){
      const response=await fetch(new URL('./tram.wasm',import.meta.url))
      if(!response.ok)return null
      bytes=await response.arrayBuffer()
    }
    const {instance}=await WebAssembly.instantiate(bytes,{math:Math})
    const e=instance.exports
    for(const nom of ['voie','profil','ajuster','position','cadencer','repere','projeter','articulation'])
      if(typeof e[nom]!=='function')return null
    const sortie=e.__heap_base.value
    let libre=sortie+32
    const stats={moteur:'C++ / WebAssembly',voies:0,profils:0,positions:0,reperes:0,projections:0,articulations:0,replis:0}
    const m={e,sortie,stats,out:new Float64Array(e.memory.buffer,sortie,4),reserver(octets){
      const fin=libre+octets
      if(!Number.isSafeInteger(fin)||fin>25165824)return 0
      if(fin>e.memory.buffer.byteLength){
        try{
          e.memory.grow(Math.ceil((fin-e.memory.buffer.byteLength)/65536))
          m.out=new Float64Array(e.memory.buffer,sortie,4)
        }catch{return 0}
      }
      stats.octets=e.memory.buffer.byteLength
      libre=fin
      return fin-octets
    }}
    return m
  }catch{return null}
}
export function voieTram(m,points){
  const n=points.length
  if(!m||n<2)return null
  const p=m.reserver(32*n)
  if(!p){m.stats.replis++;return null}
  const a=new Float64Array(m.e.memory.buffer,p,n*4)
  for(let i=0;i<n;i++){
    a[4*i]=points[i][0];a[4*i+1]=points[i][1]
    a[4*i+3]=i===0?50:contraintes.get(points[i-1]+';'+points[i])??50
  }
  m.e.voie(p,n)
  m.stats.voies++
  return {m,p,n}
}
const lieu=m=>({x:m.out[0],y:m.out[1],angle:m.out[2]})
export function repereTram({m,p,n},at,sign){
  m.e.repere(p,n,at,sign,m.sortie)
  m.stats.reperes++
  return lieu(m)
}
export function projeterTram(rails,x,y,cap){
  let anchor=null,best=Infinity
  for(const rail of rails){
    const {m,p,n}=rail
    const i=m.e.projeter(p,n,x,y,cap??0,cap!==null,best,m.sortie)
    m.stats.projections++
    if(i){
      best=m.out[3]
      const pos=lieu(m)
      anchor={...pos,sample(offset){
        m.e.articulation(p,n,i,pos.x,pos.y,pos.angle,offset,m.sortie)
        m.stats.articulations++
        return lieu(m)
      }}
    }
  }
  return anchor
}
function profilTram(rail,a,b,vide){
  const {m,p,n}=rail
  const distance=Math.abs(b-a),count=Math.max(2,Math.ceil(distance/4))
  if(!distance)return null
  const base=m.reserver(16*(count+1))
  if(!base)return null
  const duree=m.e.profil(p,n,a,b,Number(vide),base,count)
  if(!Number.isFinite(duree))return null
  m.stats.profils++
  const cache=new Map()
  function position(t,duration){
    if(t<=0||t>=duration){
      const fin=t>0
      return [fin?distance:0,0,new Float64Array(m.e.memory.buffer,base+16*(fin?count:0),1)[0],0]
    }
    let item=cache.get(duration)
    if(!item){
      let slot=cache.size<6?m.reserver(24*(count+1)):0
      if(!slot){
        if(!cache.size)return null
        const first=cache.keys().next().value
        slot=cache.get(first).slot
        cache.delete(first)
      }
      item={slot,ratio:m.e.ajuster(base,count,distance,duration,slot)}
      cache.set(duration,item)
    }
    m.e.position(base,item.slot,count,distance,t,item.ratio,m.sortie)
    m.stats.positions++
    return [m.out[0],m.out[1],m.out[2],m.out[3]]
  }
  return {duree,position}
}

function rayon(a,b,c){
  const u=b[0]-a[0],v=b[1]-a[1],x=c[0]-b[0],y=c[1]-b[1]
  const cross=Math.abs(u*y-v*x)
  return cross<1e-6?Infinity:Math.sqrt((u*u+v*v)*(x*x+y*y)*((x+u)**2+(y+v)**2))/(2*cross)
}

// Limites de simulation. Le maxspeed des voies partagées peut viser la
// chaussée. Les rayons sont estimés sur une corde de 24 m.
export function courbe(r){return r<40?15:r<85?25:r<165?30:50}

const demiFenetre=.65,acceleration=1,freinage=1.15
function profil(path,a,b,point,lower,manoeuvre){
  if(path.rail){
    const natif=profilTram(path.rail,a,b,manoeuvre)
    if(natif){
      let secours
      return {duree:natif.duree,position(t,duration){
        const result=natif.position(t,duration)
        if(result)return result
        // Allocation impossible. Garder la même enveloppe physique.
        if(!secours){
          path.rail.m.stats.replis++
          secours=profil({...path,rail:null},a,b,point,lower,manoeuvre)
        }
        return secours.position(t,duration)
      }}
    }
    path.rail.m.stats.replis++
  }
  const distance=Math.abs(b-a),dir=b<a?-1:1
  const n=Math.max(2,Math.ceil(distance/4)),pas=distance/n
  const limites=new Uint8Array(n+1),v=new Float64Array(n+1)

  path.limites??=path.points.map((p,i,list)=>i===0?50:contraintes.get(list[i-1]+';'+p)??50)
  for(let i=0;i<=n;i++){
    const s=a+i*pas*dir
    const j=Math.min(path.points.length-1,lower(path.dist,s)+1)
    const r=rayon(point(path,s-12),point(path,s),point(path,s+12))
    limites[i]=Math.min(manoeuvre&&distance<250?15:50,path.limites[j],courbe(r))
  }
  // Anticiper la zone de ralentissement. La marge protège aussi la convolution.
  const marge=Math.ceil(10/pas)+1
  for(let i=1;i<n;i++){
    let max=50
    for(let k=Math.max(0,i-marge);k<=Math.min(n,i+marge);k++)max=Math.min(max,limites[k])
    v[i]=Math.min(max/3.6,Math.sqrt(v[i-1]**2+2*pas*acceleration))
  }
  for(let i=n-1;i>0;i--)v[i]=Math.min(v[i],Math.sqrt(v[i+1]**2+2*pas*freinage))
  // Un horaire moins serré réduit la vitesse de croisière au lieu d'imposer
  // des freinages anormalement longs et de ralentir une seconde fois les courbes.
  const cache=new Map()
  function parcours(cap){
    let t=2*demiFenetre
    for(let i=0;i<n;i++)t+=2*pas/(Math.min(v[i],cap)+Math.min(v[i+1],cap))
    return t
  }
  const duree=parcours(50/3.6)
  function ajuster(duration){
    let lo=distance/duration,hi=50/3.6
    for(let i=0;i<15;i++){
      const cap=(lo+hi)/2
      if(parcours(cap)>duration)lo=cap
      else hi=cap
    }
    const vit=v.map(x=>Math.min(x,hi))
    const temps=new Float64Array(n+1),integrale=new Float64Array(n+1)
    for(let i=0;i<n;i++){
      const dt=2*pas/(vit[i]+vit[i+1])
      temps[i+1]=temps[i]+dt
      integrale[i+1]=integrale[i]+i*pas*dt+dt*dt*(2*vit[i]+vit[i+1])/6
    }
    // Primitive de la distance, distance, vitesse du profil trapézoïdal de base.
    function etat(t){
      if(t<=0)return [0,0,0]
      if(t>=temps[n])return [integrale[n]+distance*(t-temps[n]),distance,0]
      const i=lower(temps,t),dt=t-temps[i],dv=dt*(vit[i+1]-vit[i])/(temps[i+1]-temps[i])
      return [integrale[i]+dt*(i*pas+dt*(vit[i]/2+dv/6)),i*pas+dt*(vit[i]+dv/2),vit[i]+dv]
    }
    return {etat,rapport:(temps[n]+2*demiFenetre)/duration}
  }
  function position(t,duration){
    if(t<=0)return [0,0,limites[0],0]
    if(t>=duration)return [distance,0,limites[n],0]
    if(!cache.has(duration)){
      if(cache.size>=6)cache.delete(cache.keys().next().value)
      cache.set(duration,ajuster(duration))
    }
    const {etat,rapport}=cache.get(duration),dt=2*demiFenetre
    const g=etat(t*rapport-dt),d=etat(t*rapport)
    const s=Math.max(0,Math.min(distance,(d[0]-g[0])/dt))
    // Moyenne glissante exacte de la vitesse. Accélération continue jusque sur le quai.
    return [s,(d[1]-g[1])*rapport*3.6/dt,limites[Math.round(s/pas)],(d[2]-g[2])*rapport*rapport/dt]
  }
  return {duree,position}
}

export function horaires(data,paths,point,lower){
  const profils=new Map(),roulements=new WeakMap()
  function segment(path,a,b,empty){
    const key=[path,a,b,empty].join('/')
    if(!profils.has(key))profils.set(key,profil(paths[path],a,b,point,lower,empty))
    return profils.get(key)
  }
  // Le calendrier brut n'est jamais modifié. Les écarts ne peuvent être
  // récupérés que par les marges disponibles sur les sections suivantes.
  return function prepare(events){
    if(roulements.has(events))return roulements.get(events)
    let fin=events[0][0]
    const result=events.map(e=>{
      const [debut,finPrevue,type,path,a,b,,ref,run]=e
      const p=Object.assign(e.slice(),e)
      p[0]=fin
      if(type==='s'){
        const [,scheduled,dwell]=data.trips[ref]
        const times=e.arrival??data.regulation?.[ref]??scheduled
        const dist=data.runs[run][2]
        p.arrival=[0];p.depart=[];p.profiles=[];p.shifts=[]
        for(let i=0;i<times.length-1;i++){
          const length=dist[i+1]-dist[i]
          const profile=segment(path,dist[i],dist[i+1],false)
          const plannedDeparture=e.depart?.[i]??times[i]+(dwell[i]??data.holds?.[ref]?.[i]??(i===0?0:Math.min(12,Math.max(0,times[i+1]-times[i]-length/(47/3.6)-7))))
          const target=debut-fin+times[i+1]
          const minimum=p.arrival[i]+(dwell[i]??(i===0?0:6))
          const moteur=paths[path].rail?.m
          if(moteur){
            moteur.e.cadencer(debut,fin,plannedDeparture,times[i+1],profile.duree,minimum,e.shifts?.[i]||0,moteur.sortie)
            p.depart.push(moteur.out[0])
            p.arrival.push(moteur.out[1])
            p.shifts.push(moteur.out[2])
          }else{
            const departure=Math.max(minimum,Math.min(debut-fin+plannedDeparture,target-profile.duree))
            p.depart.push(departure)
            p.arrival.push(Math.max(target,departure+profile.duree))
            p.shifts.push(Math.max(0,(e.shifts?.[i]||0)+fin-debut+departure-plannedDeparture))
          }
          p.profiles.push(profile)
        }
        p[1]=fin+p.arrival.at(-1)
      }else if(type==='d'){
        p.profile=segment(path,a,b,true)
        p[1]=Math.max(finPrevue,fin+p.profile.duree)
      }else p[1]=Math.max(fin,finPrevue)
      fin=p[1]
      return p
    })
    roulements.set(events,result)
    return result
  }
}
