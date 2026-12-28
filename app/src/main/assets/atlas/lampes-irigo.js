// Géométrie locale commune aux deux vues. La tête est alignée sur l’index nocturne.
export function luminaireTram(r,line,box,detail){
 const {h,arm:d}=r,flat=r.form==='dalle',led=r.lampType==='led'
 const metal=flat?0x394857:0x495f68,edge=0x8c9ca3,trim=0x273b42,light=led?0xe5f4ed:0xffe6af
 const stem=(a,b,w,c)=>line([0,0,a],[0,0,b],w,c)
 // Le tube interne protège aussi la vue quand la couche caténaire est masquée.
 const radius=r.shared?.078:h>7?.095:.078
 stem(-.13,h-.36,radius,metal)
 if(!r.shared){
  stem(0,.27,radius+.051,trim)
  stem(.25,h*.36,radius+.019,metal)
  if(detail){
   stem(.27,.34,radius+.026,edge)
   box(-radius-.02,0,.68,.032,.105,.36,trim)
   box(-radius-.023,0,.7,.035,.086,.32,metal)
  }
 }
 if(r.form==='lanterne'){
  stem(h-.44,h-.28,.115,trim)
  stem(h-.28,h-.07,.154,light)
  stem(h-.072,h-.038,.234,metal)
  stem(h-.046,h,.172,trim)
  if(detail){
   for(const a of [-.16,.16])line([0,a,h-.28],[0,a,h-.068],.015,metal)
  }
  return
 }
 const rise=Math.min(.43,d*.43)
 stem(h-.53,h-.07-rise,.087,metal)
 line([0,0,h-.07-rise],[d*.63,0,h-.07],.058,metal)
 line([d*.63,0,h-.07],[d,0,h-.07],.061,trim)
 if(flat){
  box(d,0,h-.125,.73,.322,.125,metal)
  box(d,0,h-.17,.59,.276,.055,light)
  if(detail)for(const u of [-.23,-.14,-.05,.04])box(d+u,0,h,.036,.294,.012,edge)
 }else{
  line([d,0,h-.11],[d,0,h-.018],.294,metal)
  line([d,0,h-.17],[d,0,h-.112],.228,light)
  if(detail){
   line([d,0,h-.1],[d,0,h-.071],.306,edge)
   line([d,0,h-.025],[d,0,h+.016],.148,trim)
  }
 }
}
