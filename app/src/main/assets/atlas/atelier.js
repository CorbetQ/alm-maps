// Les deux caméras construisent exactement les mêmes maquettes. Les générateurs
// renvoient uniquement les emprises effectivement reconstruites dans la vue.
import {variantes} from './variantes.js'
import {tours} from './atelier-tours.js'
import {glace} from './atelier-glace.js'

export function architecture(z){
 if(!z.m.layers.buildings)return
 const done=new Set([...tours(z,true),...glace(z,true),...variantes(z)])
 if(done.size)z.F.bati=z.F.bati.filter(f=>!done.has(f.id))
 if(z.aerial)z.code=0
}
