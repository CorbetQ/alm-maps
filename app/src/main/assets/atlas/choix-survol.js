// Grille régulière de contrôle avant de confier le survol au GPU. Elle vit
// dans le worker, sans adresse, sans image sur disque ni mesure télémétrique.
export function temoin(pix,pick,front,bits){
 const n=pix.length,stride=Math.max(1,Math.floor(n/4096)),count=Math.ceil(n/stride)
 const colors=new Uint32Array(count),ids=new Uint32Array(count),depth=new Float32Array(count)
 const mask=bits?bits.slice():null
 for(let i=0,k=0;i<n;i+=stride,k++){
  colors[k]=pix[i];ids[k]=pick[i];depth[k]=front[i]
 }
 return buf=>{
  if(!(buf instanceof ArrayBuffer)||buf.byteLength!==12*n+(mask?Math.ceil(n/32)*4:0))return false
  const p=new Uint32Array(buf,0,n),sel=new Uint32Array(buf,4*n,n),z=new Float32Array(buf,8*n,n)
  if(mask){
   const flags=new Uint8Array(buf,12*n,mask.length)
   for(let i=0;i<mask.length;i++)if(flags[i]!==mask[i])return false
  }
  for(let i=0,k=0;i<n;i+=stride,k++){
   if(ids[k]!==sel[i]||!(Math.abs(z[i]-depth[k])<=.04))return false
   if(colors[k]===p[i])continue
   for(let s=0;s<32;s+=8)if(Math.abs((p[i]>>>s&255)-(colors[k]>>>s&255))>1)return false
  }
  return true
 }
}
export function choisirSurvol(reference,natif,conforme){
 if(!conforme||!(reference>0&&natif>0))return false
 return natif<reference*.9
}
