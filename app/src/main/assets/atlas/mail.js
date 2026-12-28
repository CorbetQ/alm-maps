// Les modèles particuliers restent prioritaires. Une analogie ne change
// ni le profil de toit, ni les hauteurs, ni la classe cadastrale de la maison.
import {styles} from './styles-angers.js'
import {panPhoto} from './mesures.js'
import {prise} from './prises.js'

export function complement(p,i,g){
 if(!g||g.kit||p.h<2.8||p.m2<16||p.n!=='Indifférenciée')return
 // Les extensions sans façade dégagée ne reçoivent pas de devanture.
 if(g.pan<0||!g.origine)return
 if(p.u==='Commercial et services')return {...g,kit:styles[p.m2>=520?48:i===9?40:45]}
 if(p.u!=='Résidentiel'&&p.u!=='Indifférencié')return
 if(p.u==='Indifférencié'&&(p.m2<32||p.m2>300||p.h>10))return
 const id=p.h>=8.8?i===9?22:25:
  i===3?16:i===11?17:i===12?14:i===9?1:
  p.h<4.8?12:p.m2<78?10:i===13||i===0?15:4
 return {...g,kit:styles[id]}
}

// Remonter avec précaution la lumière des zones à l'ombre. Conserver
// le modelé de la palette illustrée. Le grain reste en unités métriques.
export function teinteRue(base,id,pan){
 const direct=panPhoto(id,pan)
 const mesure=direct||prise(id)?.mur
 if(!mesure)return base
 const v=mesure>>16,w=mesure>>8&255,z=mesure&255
 const l=(v*3+w*6+z)/10
 const compensation=Math.max(-7,Math.min(53,(193-l)*.65))
 const poids=direct?.47:.31
 const c=(k,d)=>Math.round((base>>d&255)*(1-poids)+Math.min(255,k+compensation)*poids)
 return c(v,16)<<16|c(w,8)<<8|c(z,0)
}
