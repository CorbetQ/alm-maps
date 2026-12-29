// Exporte les mêmes points que les comparateurs hors ligne dans le menu natif.
import {readFileSync,writeFileSync} from 'node:fs'
import {lignesTemps} from '../../app/src/main/assets/atlas/reseaux-temps.js'
const racine=new URL('../../',import.meta.url)
const fichier=p=>new URL(p,racine)
const json=p=>JSON.parse(readFileSync(fichier(p)))
const assets='app/src/main/assets/'
const dates=[1900,1950,1965,1980,2000,2010]
const tram=json(assets+'chrono/tram1900.json')
const reseaux=Object.fromEntries(dates.map(a=>[a,lignesTemps(a,tram)]))
const noms=Object.fromEntries(json(assets+'atlas/data/territoire.json').cities.map(c=>[c.code,c.name]))
const sites=[]
for(const [f,t] of [['disparus_vues','Bâtiment disparu'],['cadrages_plateformes','Relief avant travaux']]){
 for(const [code,xy,an,z,r] of json('tests/'+f+'.json'))sites.push([noms[code],t,xy,an,z,r,''])
}
for(const [id,commune,nom,xy,z,r,an] of json('versions/controles/Epoques/Routes.json')){
 const typ=id.startsWith('desserte')?'Avant aménagement':'Ancien carrefour'
 sites.push([commune,typ+' · '+nom,xy,an,z,r,''])
}
sites.sort((a,b)=>a[0].localeCompare(b[0],'fr'))
for(const an of dates){
 for(const {nom,type,id,statut,centre} of reseaux[an]){
  if(['déposée','désaffectée'].includes(statut))continue
  const t=type==='train'?'Train':'Tramway'
  sites.push(['',t+' · '+statut+' · '+nom,centre,an,id==='std'?17.55:18.25,-.3,an===1900&&type==='tram'?id:''])
 }
}
const sortie=fichier(assets+'chrono/visites-temps.json')
const texte='[\n'+sites.map(l=>' '+JSON.stringify(l)).join(',\n')+'\n]\n'
if(process.argv[2]==='--check'){
 if(texte!==readFileSync(sortie,'utf8'))throw Error('Relancer node outils/chrono/visites.mjs')
}else writeFileSync(sortie,texte)
if(process.argv[2]==='--traces')process.stdout.write(JSON.stringify(reseaux))
