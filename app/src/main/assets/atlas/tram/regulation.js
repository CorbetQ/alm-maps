// The static feed and the original manoeuvres stay untouched. Each entry
// reserves a delay before a leg. Recovery uses only available dwell time.
export function dispatch(data,plans){
 if(!data.dispatch)return plans
 const arranged=plans.slice(),changed=new Set()
 for(const [k,i,event,leg,seconds]of data.dispatch){
  if(arranged[k]===plans[k])arranged[k]=plans[k].slice()
  if(arranged[k][i]===plans[k][i])arranged[k][i]=plans[k][i].map(e=>e.slice())
  const duty=arranged[k][i]
  changed.add(duty)
  const e=duty[event]
  if(!e||!['s','d'].includes(e[2])||seconds<0)throw Error('Régulation incompatible')
  if(leg===-3){e[1]+=seconds;e.slower=seconds}
  else (e.shifts??=[])[Math.max(0,leg)]=seconds
 }
 for(const duty of changed){
  for(const [j,e]of duty.entries()){
   if(!e.shifts)continue
   const rawStart=e[0],delay=e.shifts[0]||0
   e[0]+=delay
   if(e[2]==='s'){
    const [,scheduled,dwell]=data.trips[e[7]]
    const times=data.regulation?.[e[7]]??scheduled
    const dist=data.runs[e[8]][2]
    e.arrival=[0];e.depart=[]
    for(let i=0;i<times.length-1;i++){
     const span=times[i+1]-times[i],metres=dist[i+1]-dist[i]
     const wait=dwell[i]??data.holds?.[e[7]]?.[i]??(i===0?0:Math.min(12,Math.max(0,span-metres/(47/3.6)-7)))
     const adjustment=(e.shifts[i]||0)-delay
     e.depart[i]=times[i]+wait+adjustment
     e.arrival[i+1]=times[i+1]+adjustment
     if(e.arrival[i]>e.depart[i]+1e-6||e.arrival[i+1]<=e.depart[i])throw Error('Enchaînement impossible '+JSON.stringify(duty.slice(i-1,i+2)))
    }
    e[1]=e[0]+e.arrival.at(-1)
   }else e[1]+=delay
   e.plannedStart=rawStart
  }
  for(const [i,e]of duty.entries()){
   if(e[2]==='p'||e[2]==='l'){
    if(i)e[0]=duty[i-1][1]
    if(i+1<duty.length)e[1]=duty[i+1][0]
   }
  }
  for(const [i,e]of duty.entries()){
   const prev=duty[i-1]
   if(i&&e[0]>prev[1]+.001){
    // In particular a departure may wait at the depot throat.
    duty.splice(i,0,[prev[1],e[0],'l',prev[3],prev[5],prev[5],e[6],e[7],'Attente simulée'])
    continue
   }
   if(e[0]>e[1]||i&&e[0]<prev[1]-.001)throw Error('Discontinuité de programme '+JSON.stringify(duty.slice(i-1,i+2)))
  }
 }
 return arranged
}
