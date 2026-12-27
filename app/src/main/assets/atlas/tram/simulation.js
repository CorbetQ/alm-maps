// Irigo, Angers. Positions locales en mètres, x est et y sud comme atlas.plane.
// Les horaires GTFS sont statiques. Les numéros de rame et les manœuvres sont simulés.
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

function buildRoute(points) {
  const dist = [0]
  for (let i=1;i<points.length;i++) {
    const [x,y]=points[i], [u,v]=points[i-1]
    dist.push(dist[i-1]+Math.hypot(x-u,y-v))
  }
  return {points,dist}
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
  const [x,y] = point(path,at)
  const [x0,y0]=point(path,at-sign*2.7), [x1,y1]=point(path,at+sign*2.7)
  return {x,y,angle:Math.atan2(y1-y0,x1-x0)}
}
function sample(rame, offset = 0) {
  const {path,at,sign} = rame[pose]
  return frame(path,at+offset*sign,sign)
}

// Profil trapézoïdal continu, vitesse nulle aux arrêts. Le GTFS impose la durée.
function motion(t, duration, metres) {
  const ramp = Math.max(.02,Math.min(duration*.21,14,metres/duration*1.25,duration-metres/(50/3.6)))
  const v = metres/(duration-ramp), a = v/ramp
  if (t <= ramp) return [a*t*t/2, a*t*3.6]
  if (t >= duration-ramp) {
    const left=duration-t
    return [metres-a*left*left/2, a*left*3.6]
  }
  return [v*(t-ramp/2), v*3.6]
}

function createSimulator(data) {
  const {days, stops, trips, runs, depot}=data
  const plans=dispatch(data,data.plans)
  const paths=data.paths.map(buildRoute)
  const lines=data.lines.map(l=>({...l,paths:l.paths.map(i=>paths[i].points),stops:l.stops.map(k=>stops[k])}))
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
    let at=s0,speed=0,stop=null,nextStop=null,destination=ref,tripId=null
    let status=kind==='p'?'depot':kind==='d'?'deadhead':kind==='l'?'layover':'service'
    let nextTime=null
    const elapsed=clamp(sec-start,0,end-start)
    if(kind==='s'){
      tripId=ref
      const [head,scheduled,dwell]=trips[ref]
      const times=event.arrival??data.regulation?.[ref]??scheduled
      const [,platforms,dist]=runs[extra]
      const idx=Math.min(times.length-2,lower(times,elapsed))
      destination=head
      adjustment=event.shifts?.[idx]||0
      platform=platforms[idx]
      nextStop=stops[platforms[idx+1]].name
      nextTime=(start+times[idx+1])%86400
      const span=times[idx+1]-times[idx], metres=dist[idx+1]-dist[idx]
      // L'heure publiée est celle d'arrivée. Si le temps d'arrêt est absent,
      // réserver en général 12 s dans l'intervalle suivant, sans décaler l'horaire.
      const wait=event.depart?event.depart[idx]-times[idx]:dwell[idx] ?? data.holds?.[ref]?.[idx] ?? (idx===0?0:clamp(span-metres/(47/3.6)-7,0,12))
      const t=elapsed-times[idx]
      at=dist[idx]
      if(t<wait){
        stop=stops[platforms[idx]].name
        status='stop'
      } else {
        const [progress,v]=motion(t-wait,span-wait,metres)
        at+=progress
        speed=v
      }
    } else if (kind==='d'){
      const [progress,v]=motion(elapsed,end-start,Math.abs(s1-s0))
      at+=sign*progress
      speed=v
      nextStop=destination
      nextTime=end%86400
    } else if (kind==='l') {
      stop=extra
    }
    const p=frame(path,at,sign)
    return {id,model:model(id),line,...p,speed,adjustment,platform,status,destination,stop,nextStop,tripId,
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
    return plans[plan].map((v,i)=>vehicle(ids[i],v,t)).sort((a,b)=>a.id<b.id?-1:1)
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
  return {lines,rails,depot,dates,defaultDate,stops:Object.values(stops),state,sample,fleet,firstDeparture}
}
export async function loadTram(data) {
  if(data)return createSimulator(data)
  if(typeof DecompressionStream==='function'){
    try {
      const packed=await fetch(new URL('./circulations.pack',import.meta.url))
      if(packed.ok){
        const decoded=packed.body.pipeThrough(new DecompressionStream('gzip'))
        return createSimulator(await new Response(decoded).json())
      }
    } catch {
      // Some static hosts unpack .gz on delivery. The original feed remains available.
    }
  }
  const r=await fetch(new URL('./circulations.json', import.meta.url))
  if(!r.ok) throw Error('Horaires Irigo indisponibles ('+r.status+')')
  return createSimulator(await r.json())
}
