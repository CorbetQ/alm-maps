// Grille de classes de terrain, au pas de 12,9 m. Les couleurs indiquent une
// ambiance végétale probable, jamais une identification de culture à la parcelle.
const rad=Math.PI/180,R=6378137*Math.cos(47.47*rad)
const taille=2*Math.PI*R/8192
const x0=(.555-180)*R*rad,y0=R*(Math.asinh(Math.tan(47.47*rad))-Math.PI)
const emprise=new Set()
export async function chargerTerres(){
 const r=await fetch('./terres/index.json')
 if(!r.ok)throw Error('Index des sols manquant')
 for(const [x,y] of await r.json())emprise.add(x+'-'+y)
}

export function paysageRural(an){
 const images=new Map()
 let delai
 function tuiles(m,rayon){
  const debutX=Math.floor((m.X-rayon-x0)/taille),finX=Math.floor((m.X+rayon-x0)/taille)
  const debutY=Math.floor((m.Y-rayon-y0)/taille),finY=Math.floor((m.Y+rayon-y0)/taille)
  const liste=[]
  for(let x=debutX;x<=finX;x++)for(let y=debutY;y<=finY;y++){
   const k=x+'-'+y
   if(!emprise.has(k))continue
   let f=images.get(k)
   if(!f){
    const img=new Image()
    f={img,x:x0+x*taille,y:y0+y*taille}
    images.set(k,f)
    f.pret=new Promise(resolve=>{
     img.onload=()=>{
      f.charge=true
      resolve()
      if(!m.eye&&!delai)delai=setTimeout(()=>{
       delai=0
       if(m.temps?.terres===peindre&&!m.el.hidden){
        m.tileVersion++;m.redraw()
       }
      },50)
     }
     img.onerror=()=>{console.warn('Teinte de terrain absente',an,k);resolve()}
     img.src='./terres/'+an+'/'+k+'.png'
    })
   }
   liste.push(f)
  }
  // Ne pas conserver les images de l'agglomération entière après un zoom.
  if(images.size>32&&liste.length<24){
   for(const [k,f] of images)if(!liste.includes(f)&&f.charge)images.delete(k)
  }
  return liste
 }
 function peindre(m,c){
  const r=Math.hypot(m.w,m.h/Math.max(.35,m.cp))/(2*m.s)+260
  if(!Number.isFinite(r))return
  const liste=tuiles(m,r)
  c.save()
  c.imageSmoothingEnabled=true
  for(const f of liste)if(f.charge)c.drawImage(f.img,f.x,f.y,taille+.45/m.s,taille+.45/m.s)
  c.restore()
 }
 peindre.preparer=m=>Promise.all(tuiles(m,225).map(f=>f.pret))
 return peindre
}
