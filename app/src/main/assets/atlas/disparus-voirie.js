// Les axes non couverts de l’atlas qui croisent les socles historiques.
// L'index associe chaque tracé actuel à la dernière visite sans ce tracé.
// Les sorties de parking de Saint-Serge sont solidaires de leur accès.
// Détail et protocole dans versions/controles/Epoques/Disparus.md.
const retirer=new Map(),plan=new Map()
function ligne(k,x,y){return (x+y*65536)*16+k}
function secteur(fin,axes,traces){
 for(const id of axes)retirer.set(id,fin)
 // MVT z10, 12 et 14. Les planches généralisées n’ont pas l’identifiant
 // de la chaussée individuelle. Le centre de leur emprise est stable.
 for(const [k,x,y] of traces)plan.set(ligne(k,x,y),fin)
}
secteur(2010,[726881136,726881137,977506504,977506505,977506507],
 [[0,522,-1283],[0,565,-1296],[0,609,-1295],[0,608,-1316]])
// Pistes latérales et stop du parking au sud de Vaucanson.
secteur(2010,[1313774320,1313774321,14052351337],[])
secteur(2010,[1254647866,1418489212,1544916981,1544916982,1544916983,1544916984,1544916985,1544916986],
 [[1,605,-1490],[1,606,-1524],[1,613,-1569],[1,627,-1554],[1,618,-1510],[1,619,-1510],
  [1,616,-1514],[1,617,-1513],[1,624,-1500],[0,649,-1503],[0,663,-1499]])
secteur(2010,[1454188524],[[1,-2517,-3730]])
secteur(2010,[1124205867,1123937298],[[3,9545,-3505],[3,9546,-3505],[3,9559,-3452]])
secteur(2000,[1414630006,'w1414630009','w1414630010'],[[1,-534,5425]])
secteur(2010,[1312983196,1418849202,'t-50_19_1','t-50_19_2'],
 [[3,-11082,4383],[3,-11081,4383],[0,-11083,4381]])
secteur(2000,[625349522],[[1,12941,-3567],[1,12940,-3566]])
secteur(2010,[1334579077],[[1,761,-11832]])

export function axeRecouvert(r,an){
 return an>0&&an<=retirer.get(r.id)&&!r.rail&&!['bridge','tunnel','covered','deck'].includes(r.kind)
}
export function voieRecouverte(f,an){
 const {p,X,Y}=f
 return an>0&&!p.b&&!p.t&&an<=plan.get(ligne(p.k,Math.round(X),Math.round(Y)))
}

// Au sud de Vaucanson un tronçon de 133 m traverse les trois nefs.
// Le reste de la rue vers le nord est fusionné dans la même entité MVT.
// Couper au dernier nœud du coude plutôt que retirer la rue entière.
export function vaucanson(f,an){
 if(!an||an>2010||f.p.name!=='Rue Vaucanson'||f.p.b||f.p.t||
    f.X<750||f.X>780||f.Y< -1730||f.Y> -1690)return f
 const points=f.lines?.[0]
 if(!points||points.length<3||points[0].y< -1455)return f
 const i=points.findLastIndex(p=>Math.abs(p.x-633)<3&&Math.abs(p.y+1570)<3)
 if(i<=0||i===points.length-1)return f
 const ligne=points.slice(i),x=ligne.map(p=>p.x),y=ligne.map(p=>p.y)
 const b=[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)]
 return {p:f.p,id:f.id,type:2,lines:[ligne],b,X:(b[0]+b[2])/2,Y:(b[1]+b[3])/2,
  get path(){
   const p=new Path2D()
   for(const [j,pt] of ligne.entries())if(j)p.lineTo(pt.x,pt.y);else p.moveTo(pt.x,pt.y)
   return p
  }}
}
