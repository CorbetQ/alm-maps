// Portique ferroviaire simplifié. Les fûts et fils de contact sont localisés
// dans l'atlas. La console, les isolateurs et la suspente sont illustratifs.
export function catenaire(r,floor,level,bar,detail){
 const [x,y]=r.xy[0],h=r.h||8
 const mast=0x516470,gray=0x8c999d,base=0xc6bda8,black=0x353d43
 const up=z=>[x,y,floor+z]
 bar(up(-.16),up(.28),.24,base)
 bar(up(.26),up(h),.127,mast)
 bar(up(h-.13),up(h),.14,gray)
 if(detail){
  bar(up(.31),up(.47),.154,black)
  bar(up(1.34),up(1.6),.132,base)
 }
 for(const [a,b,z] of r.attach||[]){
  const wire=level(a,b)+(z||5.55)
  const pt=(t,k)=>[x+t*(a-x),y+t*(b-y),wire+k]
  const top=pt(1,.85),tip=pt(.76,.38)
  const arm=(v,t)=>{
   bar(v,t,.043,mast)
   if(!detail)return
   const at=f=>v.map((q,i)=>q+(t[i]-q)*f)
   bar(at(.12),at(.24),.062,black)
   for(const f of [.12,.16,.20,.24])bar(at(f),at(f+.012),.093,gray)
  }
  arm(up(h-.31),top)
  arm(up(h-2.14),tip)
  bar(tip,top,.033,gray)
  bar(tip,pt(1,0),.029,mast)
  bar(top,pt(1,0),.014,black)
  bar(pt(1,.81),pt(1,.92),.059,black)
 }
}
