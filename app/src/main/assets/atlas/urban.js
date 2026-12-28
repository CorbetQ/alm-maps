import {sportActif} from './sports-sol.js'
const map={hedge:['#5c954c',.76,'#85b656'],wall:['#736658',.36,'#e6d7bd'],city_wall:['#88745c',1,'#e1d3b9'],retaining_wall:['#807161',.43,'#e0cba6'],fence:['#647875',.14],guard_rail:['#515961',.19],railing:['#4a555f',.1],handrail:['#5e7168',.11],tree_row:['#558951',1.23,'#80ba68']}
export function addDistrict(c,f,m){
 if(!f?.extra||m.layers.photo||m.layers.groundPhoto)return
 const s=m.s
 c.save();c.lineJoin='round';c.lineCap='round'
 for(const {type:k,xy,sport,id} of f.extra){
  if((k==='pitch'||k==='swimming_pool')&&sportActif(m,id))continue
  const [x,y]=xy[0]
  if(k==='front'||k==='tree'||k==='sign'||k==='stop'||k==='give_way')continue
  if(k==='swimming_pool'||k==='pitch'||map[k]){
   c.beginPath();c.moveTo(x,y)
   for(let i=1;i<xy.length;i++)c.lineTo(...xy[i])
   if(map[k]){
    const [rim,w,center]=map[k]
    c.strokeStyle=rim;c.lineWidth=Math.max(.68/s,w);c.stroke()
    if(center&&s>2.2){c.strokeStyle=center;c.lineWidth=w*.57;c.stroke()}
   }else{
    c.fillStyle=k==='swimming_pool'?'#65bfd4':sport==='tennis'?'#ca9471':'#7db990';c.fill()
    c.strokeStyle=k==='swimming_pool'?'#ebe4d4':'#f9f4e3';c.lineWidth=.165;c.stroke()
    if(k==='pitch'&&xy.length===5&&['soccer','tennis','basketball'].includes(sport)){
     const [a,b,d,e]=xy
     c.save();c.transform(b[0]-x,b[1]-y,e[0]-x,e[1]-y,x,y);c.lineWidth=.004
     c.strokeRect(.04,.04,.92,.92)
     if(Math.hypot(b[0]-x,b[1]-y)<Math.hypot(e[0]-x,e[1]-y))c.transform(0,1,1,0,0,0)
     c.beginPath();c.moveTo(.5,.04);c.lineTo(.5,.96);c.stroke()
     if(sport==='tennis'){
      c.strokeRect(.235,.133,.53,.734);c.strokeRect(.04,.133,.92,.734)
      c.beginPath();c.moveTo(.235,.5);c.lineTo(.765,.5);c.stroke()
     }else{
      c.beginPath();c.ellipse(.5,.5,.093,.132,0,0,Math.PI*2);c.stroke()
      c.strokeRect(.04,.203,.151,.594);c.strokeRect(.809,.203,.151,.594)
     }
     c.restore()
    }
   }
  }else if(!m.eye&&s>3.1&&m.layers.furniture){
   c.fillStyle=k==='post_box'?'#ffcd48':k==='street_cabinet'?'#7b8986':'#766655'
   c.fillRect(x-.26,y-.23,.52,.46)
  }
 }
 c.restore()
}
