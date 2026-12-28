// Irigo, Angers. Positions locales en mètres, x est et y sud comme atlas.plane.
// Les horaires GTFS sont statiques. Les numéros de rame et les manœuvres sont simulés.
import {horaires,preparerTram,voieTram,repereTram} from './physique.js'
import {dispatch} from './regulation.js'
const defaultDate = '2027-01-12'
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const pose = Symbol('pose')
const lower = (a, v, events = false) => {
  let lo = 0, hi = a.length
  while (lo < hi) {
    const m = (lo + hi) >>> 1
    if ((events ? a[m][0] : a[m]) <= v) lo = m + 1
    else hi = m
  }
  return Math.max(0, lo - 1)
}

function distances(points) {
  const dist = [0]
  for (let i=1;i<points.length;i++) {
    const [x,y]=points[i], [u,v]=points[i-1]
    dist.push(dist[i-1]+Math.hypot(x-u,y-v))
  }
  return dist
}

function buildRoute(points,moteur) {
  // Le module calcule lui-même les abscisses curvilignes. Ne construire
  // le tableau JS qu'en cas de repli.
  let dist
  return {points,rail:voieTram(moteur,points),get dist(){return dist??=distances(points)}}
}

// Le centre suit le rail. Une courte extrapolation garde la longueur des caisses
// quand l'axe de la rame atteint l'extrémité d'une portion cartographiée.
function point(path, at) {
  const {points,dist} = path
  const i = Math.min(points.length-2,lower(dist,at))
  const f = (at-dist[i])/Math.max(1e-6,dist[i+1]-dist[i])
  const [x,y] = points[i], [u,v] = points[i+1]
  return [x+f*(u-x),y+f*(v-y)]
}
function frame(path, at, sign) {
  if(path.rail)return repereTram(path.rail,at,sign)
  const [x,y] = point(path,at)
  const [x0,y0]=point(path,at-sign*2.7), [x1,y1]=point(path,at+sign*2.7)
  return {x,y,angle:Math.atan2(y1-y0,x1-x0)}
}
function sample(rame, offset = 0) {
  if(rame.status==='live')return rame.sample(offset)
  const {path,at,sign} = rame[pose]
  return frame(path,at+offset*sign,sign)
}

function createSimulator(data,moteur) {
  const {days, stops, trips, runs, depot}=data
  const plans=dispatch(data,data.plans)
  const tripLines=new Map()
  for(const plan of plans)for(const duty of plan)for(const event of duty){
    if(event[2]==='s')tripLines.set(event[7],event[6])
  }
  const paths=data.paths.map(points=>buildRoute(points,moteur))
  const prepare=horaires(data,paths,point,lower)
  const lines=data.lines.map(l=>({...l,paths:l.paths.map(i=>paths[i].points),stops:l.stops.map(k=>stops[k])}))
  const projections=new Map()
  if(moteur)for(const l of data.lines){
    const list=l.paths.map(i=>paths[i].rail)
    if(list.every(Boolean))projections.set(l.id,list)
  }
  const rails=data.rails.map(i=>paths[i].points)
  const dates=Object.keys(days).filter(k=>k!=='previous').sort()
  const dayIndex=new Map(dates.map((date,i)=>[date,i]))
  const model=id=>id.startsWith('1')?'Citadis 302':'Citadis 305'

  function vehicle(id, events, sec) {
    const ix=lower(events,sec,true)
    const event=events[ix]
    const [start,end,kind,route,s0,s1,line,ref,extra]=event
    let adjustment=event.shifts?.[0]||event.slower||0,platform=null
    const path=paths[route]
    const sign=s1<s0?-1:1
    let at=s0,speed=0,limit=null,acceleration=0,stop=null,nextStop=null,destination=ref,tripId=null
    let status=kind==='p'?'depot':kind==='d'?'deadhead':kind==='l'?'layover':'service'
    let nextTime=null
    const elapsed=clamp(sec-start,0,end-start)
    if(kind==='s'){
      tripId=ref
      const [head]=trips[ref]
      const times=event.arrival
      const [,platforms,dist]=runs[extra]
      const idx=Math.min(times.length-2,lower(times,elapsed))
      destination=head
      adjustment=event.shifts?.[idx]||0
      platform=platforms[idx]
      nextStop=stops[platforms[idx+1]].name
      nextTime=(start+times[idx+1])%86400
      const span=times[idx+1]-times[idx],wait=event.depart[idx]-times[idx]
      const t=elapsed-times[idx]
      at=dist[idx]
      if(t<wait){
        stop=stops[platforms[idx]].name
        status='stop'
      } else {
        const [progress,v,l,acc]=event.profiles[idx].position(t-wait,span-wait)
        limit=l;acceleration=acc
        at+=progress
        speed=v
      }
    } else if (kind==='d'){
      const [progress,v,l,acc]=event.profile.position(elapsed,end-start)
      limit=l;acceleration=acc
      at+=sign*progress
      speed=v
      nextStop=destination
      nextTime=end%86400
    } else if (kind==='l') {
      stop=extra
    }
    const p=frame(path,at,sign)
    return {id,model:model(id),line,...p,speed,limit,acceleration,adjustment,platform,status,destination,stop,nextStop,tripId,
      nextTime,until:end%86400,[pose]:{path,at,sign}}
  }
  // Journée d'exploitation de 03 h à 03 h. Les trajets traversant minuit
  // conservent le même identifiant et la même rame le lendemain.
  function state(date,seconds){
    if (!dayIndex.has(date) || !Number.isFinite(seconds)) return []
    const day=dayIndex.get(date)+Math.floor(seconds/86400)
    const sec=((seconds%86400)+86400)%86400
    const offset=day-(sec<10800?1:0)
    if(day<0 || day>dates.length || offset>=dates.length)return []
    const [plan,ids]=days[offset<0?'previous':dates[offset]]
    const t=sec<10800?sec+86400:sec
    return plans[plan].map((v,i)=>vehicle(ids[i],prepare(v),t)).sort((a,b)=>a.id<b.id?-1:1)
  }
  const fleet=days.previous[1].slice().sort().map(id=>({id,model:model(id)}))
  // Read the complete operating plan. Some holiday shifts start near noon.
  function firstDeparture(date) {
    if (!dayIndex.has(date)) return null
    const [plan]=days[date]
    let first=86400
    for (const events of plans[plan]) {
      for (const [at,,kind,,,,,destination] of events) {
        if (at>=first) break
        if (at>=10800 && kind==='d' && destination!==depot.name) first=at
      }
    }
    return first===86400 ? null : first
  }
  return {calcul:moteur?.stats??{moteur:'JavaScript'},projections,lines,rails,depot,dates,defaultDate,stops:Object.values(stops),state,sample,fleet,firstDeparture,
    tripName:(id,line)=>tripLines.get(id)===line?trips[id]?.[0]??null:null}
}
export async function loadTram(data,bytes) {
  // Télécharger le moteur en parallèle du GTFS, puis attendre son
  // initialisation avant de construire les voies et le premier horaire.
  const moteur=preparerTram(bytes)
  if(data)return createSimulator(data,await moteur)
  if(typeof DecompressionStream==='function'){
    try {
      const packed=await fetch(new URL('./circulations.pack',import.meta.url))
      if(packed.ok){
        const decoded=packed.body.pipeThrough(new DecompressionStream('gzip'))
        return createSimulator(await new Response(decoded).json(),await moteur)
      }
    } catch {
      // Some static hosts unpack .gz on delivery. The original feed remains available.
    }
  }
  const r=await fetch(new URL('./circulations.json', import.meta.url))
  if(!r.ok) throw Error('Horaires Irigo indisponibles ('+r.status+')')
  return createSimulator(await r.json(),await moteur)
}
