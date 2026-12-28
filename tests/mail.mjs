// Test de toutes les emprises livrées. Aucune connexion réseau.
import {readFileSync as file,writeFileSync as save} from 'node:fs'
import {gunzipSync as inflate,gzipSync as deflate} from 'node:zlib'
import assert from 'node:assert/strict'
import {mvt} from '../app/src/main/assets/atlas/vendor/mvt.js'
import {profilLocal} from '../app/src/main/assets/atlas/quartiers.js'
import {mitoyen,nuance,colonne,teinte,travéesDuPan,nbTravees} from '../app/src/main/assets/atlas/architecture.js'
import {panPhoto} from '../app/src/main/assets/atlas/mesures.js'
import {prise} from '../app/src/main/assets/atlas/prises.js'
import {teinteRue} from '../app/src/main/assets/atlas/mail.js'

const table=b=>b.toString().trim().split(/\r?\n/).slice(1).map(l=>l.split(';'))
const gzip=name=>table(inflate(file('docs/'+name+'.csv.gz')))
const codes=new Map(gzip('saint-aubin/controle/inventaire').map(([id,c])=>[+id,c]))
const data=new Map(table(file('docs/ardoisieres/communes.csv')).map(([code,nom,n,k])=>[code,
 {code,nom,n:+n,k:+k,total:0,kits:0,complements:0,techniques:0,autres:0,pans:0,bi_vues:0,prises:0,observes:0}]))
const images=new Map(gzip('mail/angles').map(row=>[row[0],row]))
const pans=new Map()
for(const [code,id,key,rgb,p1,c1,k1,p2,c2,k2] of gzip('mail/mesures')){
 const a=images.get(p1),b=images.get(p2)
 assert.equal(code,codes.get(+id))
 assert(a&&b&&p1!==p2&&+k1>=36&&+k2>=36)
 assert(Math.hypot(+a[4]-b[4],+a[5]-b[5])>=2.6-1e-6)
 for(let i=0;i<6;i+=2){
  const read=s=>parseInt(s.substring(i,i+2),16)
  assert(Math.abs(read(c1)-read(c2))<=32)
  assert(Math.abs(read(rgb)-(read(c1)+read(c2))/2)<=.5)
 }
 assert.equal(panPhoto(+id,+key),parseInt(rgb,16))
 if(!pans.has(+id))pans.set(+id,[])
 pans.get(+id).push(+key)
}
const axes=new Map([
 [44279340,[[0,7]]],[44279345,[[4,1]]],[44279355,[[5,2],[6,1]]],[44279601,[[0,2]]],
 [44279603,[[0,3]]],[44279606,[[3,1]]],[44279620,[[1,2]]]
])
const balance=['insee;id_bdtopo;tuile;traitement;style;pan_principal;panoramas_pans;prise_ciblee;travees_pans;releve_couleur']
let rythme=0
const atlas='app/src/main/assets/atlas/data/bati/'
for(const path of JSON.parse(file(atlas+'index.json'))){
 const couche=mvt(inflate(file(atlas+path+'.bin'))).batiments
 for(let j=0;j<couche.length;j++){
  const item=couche.feature(j),id=item.id,f={id,p:item.properties}
  const t=data.get(codes.get(id)),s=f.style=profilLocal(f)
  assert(t);t.total++
  if(s.complement){
   const g=s.complement
   assert(g.pan>=0&&!mitoyen(g,g.pan)&&g.origine!==0&&g.kit&&f.p.h>=2.8)
   const col=colonne(f,g.pan,7.4,1.3,null,false,g)
   assert(teinte(col,.43,s.wall)>0)
   t.complements++
  }else if(s.g?.kit)t.kits++
  else if(s.tech)t.techniques++
  else t.autres++
  if(axes.has(id)){
   const r=item.loadGeometry()[0],unit=Math.cos(47.47*Math.PI/180)*2*Math.PI*6378137/(16384*item.extent)
   for(const [k,n] of axes.get(id)){
    const len=Math.hypot(r[k+1].x-r[k].x,r[k+1].y-r[k].y)*unit
    const kit=travéesDuPan(id,k,s.g,len)
    assert.equal(nbTravees(kit,len),n)
    assert.notEqual(kit,s.g.kit)
    assert.equal(travéesDuPan(id,k,s.g,len+2),s.g.kit)
    assert(!mitoyen(s.g,k))
    if(id===44279601)assert.equal(kit.boisMail,0x5069b5)
    rythme+=n
   }
  }
  const detail=prise(id),edges=pans.get(id)
  const famille=s.g?.kit?'style':s.complement?'analogie':s.tech||'autre'
  const g=s.g||s.complement||s.second
  balance.push([t.code,id,path,famille,g?.kit?.id||'',g&&g.pan>=0?g.pan:'',
    edges?.join('|')||'',detail?.n||0,axes.get(id)?.map(a=>a[0]).join('|')||'',edges||detail?'oui':'non'].join(';'))
  if(detail)t.prises++
  if(edges||detail)t.observes++
  if(edges){
   t.bi_vues++
   const lines=item.loadGeometry()
   for(const k of edges){
    assert(k>=0&&k<lines[0].length-1)
    const col=teinteRue(s.wall,id,k)
    assert(Number.isInteger(col)&&col>0&&col<=0xffffff)
    t.pans++
   }
  }else if(!detail)assert.equal(teinteRue(s.wall,id,0),s.wall)
 }
}
for(const mode of ['annexe','serre','halle']){
 const color=new Set()
 for(let x=0;x<64;x++)for(let y=0;y<96;y++)color.add(nuance(mode,x/64,y/96,0xabcdff,true))
 assert(color.size>=7)
}
const fields=['code','nom','total','kits','complements','techniques','autres','pans','bi_vues','prises','observes']
const lines=[fields.join(';')],total={}
assert.equal(data.size,29)
assert.equal(rythme,19)
for(const v of data.values()){
 assert(v.observes&&v.prises&&v.observes<=v.total)
 assert.equal(v.total,v.n)
 assert.equal(v.kits,v.k)
 assert.equal(v.total,v.kits+v.complements+v.techniques+v.autres)
 for(const k of fields.slice(2))total[k]=(total[k]||0)+v[k]
 lines.push(fields.map(k=>v[k]).join(';'))
}
assert.equal(total.total,165383)
assert.equal(total.bi_vues,pans.size)
const texte='\ufeff'+lines.join('\n')+'\n',dest='docs/mail/communes.csv'
if(process.argv.includes('--export'))save(dest,texte)
else assert.equal(texte,file(dest,'utf8'))
console.log({images:images.size,communes:data.size,...total})

const ledger='docs/mail/inventaire.csv.gz'
assert.equal(balance.length,total.total+1)
const bytes=Buffer.from('\ufeff'+balance.join('\n')+'\n')
if(process.argv.includes('--export'))save(ledger,deflate(bytes,{level:9}))
else assert(bytes.equals(inflate(file(ledger))),'Inventaire de façades à régénérer')
