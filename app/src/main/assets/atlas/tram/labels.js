// Layout uses CSS pixels shared by the basemap and the moving canvas.
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
const intersects=(x,y,w,h,regions)=>regions.some(([l,t,r,b])=>x+w>l&&x-w<r&&y+h>t&&y-h<b)
const terminalFont=w=>'700 '+(w<480?12:13)+'px Atlas, sans-serif'

export function reserveTermini(map,ctx,sim,filter,boxes){
 const {w,h,s}=map,ends=[],used=new Set()
 if(s>=.92||map.sp>=.005||Math.abs(map.angle)>=.05||w<148||h<125)return ends
 ctx.save();ctx.font=terminalFont(w)
 // The screen anchor is the platform itself, not the midpoint of the map.
 for(const line of sim.lines){
  if(filter!=='*'&&line.id!==filter)continue
  for(const p of [line.stops[0],line.stops.at(-1)]){
   if(used.has(p.name))continue
   used.add(p.name)
   const [px,py]=map.screen(p.x,p.y)
   if(px<0||py<0||px>w||py>h)continue
   const half=Math.ceil(ctx.measureText(p.name).width/2)+8
   const anchor=clamp(px,half+5,w-half-5)
   const sign=py<h*.5?-1:1
   placement: for(const x of [anchor,Math.min(anchor,w-half-80),Math.min(w-half-5,anchor+half+18),Math.max(half+5,anchor-half-18)])for(const dy of [29,-29,42,-42,56,-56]){
    const y=py+sign*dy
    if(x<half+5||x>w-half-5||y<16||y>h-16||intersects(x,y,half+3,12,boxes))continue
    ends.push({name:p.name,px,py,x,y,half})
    boxes.push([x-half-4,y-13,x+half+4,y+13])
    break placement
   }
  }
 }
 ctx.restore()
 return ends
}

export function paintTermini(ctx,w,ends){
 if(!ends.length)return
 ctx.save()
 ctx.font=terminalFont(w);ctx.textAlign='center';ctx.textBaseline='middle'
 for(const {px,py,x,y,half,name} of ends){
  const k=py<y?1:-1
  ctx.beginPath();ctx.moveTo(px,py+k*4);ctx.lineTo(clamp(px,x-half+7,x+half-7),y-k*10)
  ctx.strokeStyle='#fff';ctx.lineWidth=3.4;ctx.stroke()
  ctx.strokeStyle='#354f55';ctx.lineWidth=1.3;ctx.stroke()
  ctx.fillStyle='#fff';ctx.beginPath()
  if(ctx.roundRect)ctx.roundRect(x-half,y-11,half*2,22,6)
  else ctx.rect(x-half,y-11,half*2,22)
  ctx.fill();ctx.strokeStyle='#596f72';ctx.lineWidth=1;ctx.stroke()
  ctx.fillStyle='#163638';ctx.fillText(name,x,y+.5)
 }
 ctx.restore()
}

// Prefer the exact train position. An occupied position gets a nearby callout
// and a leader, never a change to the simulated trajectory.
const shifts=[[0,0]]
for(const r of [18,27,39,52]){
 const count=r<35?8:16
 for(let i=0;i<count;i++){
  const a=i*2*Math.PI/count
  shifts.push([Math.round(r*Math.sin(a)),Math.round(-r*Math.cos(a))])
 }
}
export function arrangeBadges(badges,boxes,w,h){
 if(!badges.length)return []
 const placed=[],deferred=[]
 const attempt=(a,first,last)=>{
  const radius=a.focus?16:12
  for(let i=first;i<last;i++){
   const [dx,dy]=shifts[i],x=a.x+dx,y=a.y+dy
   if(x<radius||y<radius||x>w-radius||y>h-radius)continue
   if(intersects(x,y,radius,radius,boxes))continue
   if(placed.some(b=>(b.x-x)**2+(b.y-y)**2<(radius+b.radius+1)**2))continue
   placed.push({...a,x,y,radius,ax:a.x,ay:a.y})
   return true
  }
  return false
 }
 // Preserve priority for a selected train, then all non-overlapping badges.
 for(const a of badges)if(a.focus)attempt(a,0,shifts.length)
 for(const a of badges)if(!a.focus&&a.x>=0&&a.x<=w&&a.y>=0&&a.y<=h&&!attempt(a,0,1))deferred.push(a)
 for(const a of deferred)attempt(a,1,shifts.length)
 return placed
}
