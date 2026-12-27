// Une réservation se calcule sur le profil entier, avant de tracer ses rives.
// L/R suivent les points OSM. Les deux côtés doivent tenir simultanément.
// En cas de conflit, un liseré translucide ne consomme aucune largeur de
// file. Il est réservé aux côtés recoupés par une géométrie cyclable ALM.
const empty=[]
export function bikeSlots(r){
 if(!r.cycleL&&!r.cycleR||r.w<2.6||r.kind==='tunnel'||r.k<3)return empty
 const n=r.n||1,w=r.w,slots=[]
 const shoulder=r.k===8&&r.one&&!r.link&&w>n*3.35+1.4?2.05:0
 let sum=0
 for(const side of ['L','R']){
  const type=r['cycle'+side]
  if(type!=='lane'&&type!=='opposite_lane')continue
  const b=Math.max(.65,Math.min(2.4,r['cycleW'+side]||1.42))
  const sign=side==='R'?1:-1
  const dir=r.one?((r.reverse?-1:1)*(type==='opposite_lane'?-1:1)):sign
  const edge=sign*(w*.5-((sign<0)===!!r.reverse?shoulder:0))
  slots.push({side,b,offset:edge-sign*b*.5,dir,divider:edge-sign*b})
  sum+=b
 }
 if(!r.round&&w-shoulder-sum>=Math.min(n*1.95,4.2))return slots
 return slots.filter(v=>r.bikeALM?.includes(v.side)).map(v=>({...v,soft:true}))
}
