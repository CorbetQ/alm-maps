// Exporte les objets réellement embarqués dans l'application. Node >= 22.
import {readFileSync as lire} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {mvt} from '../../app/src/main/assets/atlas/vendor/mvt.js'
import {ajouterRaccords} from '../../app/src/main/assets/atlas/raccords-chaussee.js'
import {construireReseau, sections, rapide} from '../../app/src/main/assets/atlas/corridors.js'
const racine=new URL('../../app/src/main/assets/atlas/data/',import.meta.url)
const fichier=p=>lire(new URL(p,racine))
const json=p=>JSON.parse(fichier(p))
const decode=p=>JSON.parse(gunzipSync(fichier(p+'.bin')))
const emit=r=>process.stdout.write(JSON.stringify(r)+'\n')
if(process.argv[2]==='bati'){
  const r=Math.PI/180,R=6378137*Math.cos(47.47*r),u=2*Math.PI*R,pas=u/16384
  const dx=-u/2+R*.555*r,dy=-u/2+R*Math.asinh(Math.tan(47.47*r))
  for(const key of json('bati/index.json')){
    const [x,y]=key.split('/').map(Number)
    const couche=mvt(gunzipSync(fichier('bati/'+key+'.bin'))).batiments
    for(let i=0;i<couche.length;i++){
      const b=couche.feature(i),k=pas/b.extent
      // Les anneaux intérieurs sont aussi protégés (cours).
      for(const ring of b.loadGeometry())if(ring.length>=3)emit(ring.map(q=>[x*pas+dx+k*q.x,y*pas+dy+k*q.y]))
    }
  }
}else if(process.argv[2]==='sols'){
  const uniques=new Set()
  for(const cle of json('sols/index.json').cells){
    for(const o of decode('sols/'+cle)){
      if(!(o.motor||['asphalte','island','terrePlein','plaza'].includes(o.kind)))continue
      if(uniques.has(o.uid))continue
      uniques.add(o.uid)
      emit(o)
    }
  }
  const ajouts=[]
  ajouterRaccords(ajouts,[-40000,-40000,40000,40000])
  for(const a of ajouts)emit(a)
}else{
  const rows=decode('ouvrages')
  construireReseau(rows)
  for(const r of rows){
    if(rapide(r)){
      const p=sections(r)
      if(!p)throw Error('Profil manquant '+r.id)
      const bord=s=>p.map(q=>[q.x+s*q.nx*q.w/2,q.y+s*q.ny*q.w/2])
      emit({id:r.id,kind:r.kind,xy:r.xy,w:r.w,contour:bord(1).concat(bord(-1).reverse())})
    }else if(['bridge','tunnel','covered'].includes(r.kind)&&!r.rail)emit(r)
  }
}
