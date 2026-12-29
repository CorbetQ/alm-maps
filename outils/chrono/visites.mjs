// Exporte les mêmes points que les comparateurs hors ligne dans le menu natif.
import {readFileSync,writeFileSync} from 'node:fs'
import {lignesTemps,garesTemps} from '../../app/src/main/assets/atlas/reseaux-temps.js'
const racine=new URL('../../',import.meta.url)
const fichier=p=>new URL(p,racine)
const json=p=>JSON.parse(readFileSync(fichier(p)))
const assets='app/src/main/assets/'
const dates=[1900,1925,1950,1965,1980,2000,2010]
const tram=json(assets+'chrono/tram1900.json')
const tram25=json(assets+'chrono/tram1925.json')
const reseaux=Object.fromEntries(dates.map(a=>[a,lignesTemps(a,a===1925?tram25:tram)]))
for(const an of dates)reseaux[an].push(...garesTemps(an))
const noms=Object.fromEntries(json(assets+'atlas/data/territoire.json').cities.map(c=>[c.code,c.name]))
const sites=[]
const temoins=Object.fromEntries(json('versions/controles/Epoques/Temoins1925.json').map(t=>[t.code,t.site]))
for(const [code,xy,an,z,r] of json('tests/sites_1925.json'))
 sites.push([noms[code],temoins[code],xy,an,z,r,'',code])
sites.push(['Avrillé','Champ d’aviation',[-.579378605,47.49943069],1925,16.75,-.4,''])
for(const [,code,titre,xy,an,z,r,ajouter] of json('tests/cadrages_archives1925.json'))
 if(ajouter)sites.push([noms[code],titre,xy,an,z,r,''])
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
  const t=type==='train'?'Train':type==='gare'?'Gare':'Tramway'
  sites.push(['',t+' · '+statut+' · '+nom,centre,an,id==='std'?17.55:18.25,-.3,an<=1925&&type==='tram'?id:''])
 }
}
const sortie=fichier(assets+'chrono/visites-temps.json')
const texte='[\n'+sites.map(l=>' '+JSON.stringify(l)).join(',\n')+'\n]\n'
if(process.argv[2]==='--check'){
 if(texte!==readFileSync(sortie,'utf8'))throw Error('Relancer node outils/chrono/visites.mjs')
}else if(process.argv[2]!=='--traces')writeFileSync(sortie,texte)
if(process.argv[2]==='--traces')process.stdout.write(JSON.stringify(reseaux))
