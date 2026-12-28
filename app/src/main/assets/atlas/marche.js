import {forceVent} from './saisons.js'
// Repères piétons calés sur les façades, azimut depuis le nord, inclinaison en radians.
const architectures=[
 ['aubin-ice','Angers IceParc',418,-1046,16,.22],
 ['aubin-arbo','Arborescence',119,-820,163,.38],
 ['aubin-meta2','Métamorphose',466,-1007,70,.255],
 ['aubin-kalo','Les Kalouguine',2578,-1924,90,.33]
]
const sites=[
 ...architectures,
 ['monprofit','Place Monprofit',-946.48,-491.64,163,-.09],
 ['doutre','La Doutre · Beaurepaire',-393.84,-491.77,112,-.04],
 ['ralliement','Le Grand Théâtre',234,-133,223,.285],
 ['chateau','Château d’Angers',-224.7,107.8,303,.04],
 ['maison','Maison d’Adam',59.5,-24.2,33,.46],
 ['mairie','Boulevard Bessonneau',587.57,-157.89,90],
 ['hotel','Hôtel de ville',534.1,-105.6,307,.2],
 ['aubin','Hauts de Saint-Aubin',-1183.72,-2556.98,151],
 ['maine','Maine · Buffon',452.8,-682.36,220],
 ['capucins','Rue des Capucins',28.24,-1934.37,324],
 ['gare','Gare Saint-Laud',-218.8,579.5,173,.12],
 ['beaux-arts','Musée des Beaux-Arts',-3.2,104.7,48,.21],
 ['saint-jean','Hôpital Saint-Jean',-153.3,-887.2,285,.1],
 ['mathurin','Saint-Mathurin-sur-Loire',17665.1,6746.1,24,.25],
 ['pignerolle','Château de Pignerolle',6090.3,28.8,67,.23],
 ['anjou','Le Petit Anjou',-7691.7,1563.5,195,.1]]
const el=s=>document.getElementById(s)
const rad=Math.PI/180
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function loadImage(r){
 return new Promise((ok,fail)=>{
  const a=new Image()
  a.onload=()=>{
   try{
    const c=document.createElement('canvas'),w=c.width=a.width,h=c.height=a.height
    const g=c.getContext('2d',{willReadFrequently:true})
    g.drawImage(a,0,0)
    ok({w,h,pix:new Uint32Array(g.getImageData(0,0,w,h).data.buffer),r})
   }catch(e){fail(e)}
  }
  a.onerror=fail;a.src='./data/regards/'+r.id+'.jpg'
 })
}
function project(image,cam,target,width,height,focal,moving){
 const k=Math.min(1,Math.sqrt((moving?108000:675000)/(width*height)))
 const W=target.width=Math.round(width*k),H=target.height=Math.round(height*k),f=focal(W,H)
 const c=target.getContext('2d'),buf=c.createImageData(W,H),pix=new Uint32Array(buf.data.buffer)
 const {w,h,r,pix:src}=image,co=Math.cos(cam.pitch),si=Math.sin(cam.pitch),offset=((cam.a-r.a*rad)/(2*Math.PI)%1+2.5)*w
 for(let j=0;j<H;j++){
  const up=(H*.5-j)/f,V=co-up*si,B=si+up*co
  for(let i=0;i<W;i++){
   const X=(i-W*.5)/f
   const x=(offset+Math.atan2(X,V)*w/(2*Math.PI))%w
   const y=(.5-Math.atan2(B,Math.sqrt(V*V+X*X))/Math.PI)*h
   pix[j*W+i]=src[(x|0)+Math.min(h-1,y|0)*w]
  }
 }
 c.putImageData(buf,0,0)
}
function outside(scene,q){
 if(!scene.contains(q.x,q.y))return
 const {x,y}=q
 for(let d=.8;d<76;d+=.8){
  for(let n=0;n<40;n++){
   const u=x+d*Math.sin(n*.1571),v=y-d*Math.cos(n*.1571)
   if(!scene.contains(u,v)&&!scene.contains(u+(x-u)*.3/d,v+(y-v)*.3/d)){
    q.a=Math.atan2(x-u,v-y);q.x=u;q.y=v
    return true
   }
  }
 }
}
function location(scene,p,atlas){
 let best=32,name=''
 for(const r of scene.F.street?.all||[]){
  if(!r.name&&!r.ref)continue
  for(let i=1;i<r.xy.length;i++){
   const [x,y]=r.xy[i-1],dx=r.xy[i][0]-x,dy=r.xy[i][1]-y
   const t=Math.max(0,Math.min(1,((p.x-x)*dx+(p.y-y)*dy)/(dx*dx+dy*dy||1)))
   const d=Math.hypot(p.x-x-t*dx,p.y-y-t*dy)
   if(d<best){best=d;name=r.name||r.ref}
  }
 }
 const az=((Math.round(p.a/rad)%360)+360)%360,town=atlas.at(p.x,p.y)?.name||'Limite de la métropole'
 el('w-road').textContent=name||town
 el('w-city').textContent=(name?town+' · ':'')+['Nord','Nord-est','Est','Sud-est','Sud','Sud-ouest','Ouest','Nord-ouest'][Math.round(az/45)%8]+' '+az+'°'
 const C=el('w-plan').getContext('2d'),l=scene.maps[0],s=l.width/(scene.R*2)
 C.fillStyle='#efe5ce';C.fillRect(0,0,250,250)
 C.drawImage(l,(p.x-scene.x+scene.R-38)*s,(p.y-scene.y+scene.R-38)*s,76*s,76*s,0,0,250,250)
 C.save();C.translate(125,125);C.scale(250/76,250/76);C.translate(-p.x,-p.y)
 C.fillStyle='#aa8979'
 scene.bridgePlan?.(C)
 for(const f of scene.walls)C.fill(f.path,'evenodd')
 C.restore();C.save();C.translate(125,125);C.rotate(p.a)
 C.fillStyle='#00675543';C.beginPath();C.moveTo(0,0);C.arc(0,0,102,-2.28,-.86);C.closePath();C.fill()
 C.fillStyle='#00584c';C.lineWidth=5;C.strokeStyle='white'
 C.beginPath();C.moveTo(0,-29);C.lineTo(17,17);C.lineTo(0,10);C.lineTo(-17,17);C.closePath();C.stroke();C.fill();C.restore()
}
export function promenade(atlas,{wgs,closePop,tourSols,endCompare}){
 const dlg=el('walk'),pick=el('w-lieux'),view=el('viewport'),real=el('reel'),slider=el('w-range'),status=el('w-message'),back=el('w-back')
 const departs=[["c49007",36.46,-444.6,255],["c49015",-3200.84,-3822.33,334],["c49020",-5921.42,-541.13,100],["c49028",-6670.07,10048.66,117],["c49035",-4103.62,5333.6,238],["c49048",3663.93,-10538.63,231],["c49055",-1043.4,-6724.03,4],["c49129",1746.12,-6876.39,357],["c49130",-619.96,-16292.06,104],["c49135",-2832.84,-11302.37,147],["c49200",-8604.94,-5486.47,283],["c49214",-4282.24,-6583.66,353],["c49223",1583.61,7912.24,187],["c49241",9352.72,-3386.72,208],["c49246",2037.42,4496.81,178],["c49267",4793.28,361.01,274],["c49271",-14340.94,-6127.78,206],["c49278",-265.56,5281.48,244],["c49294",-9166.85,-1480.47,270],["c49298",-11607.17,1134.41,20],["c49306",-11250.15,4248.62,206],["c49307",17652.37,6759.62,114],["c49323",6264.16,-5556.16,201],["c49326",12836.8,-3506.36,265],["c49329",-7685.45,9668.2,337],["c49338",2415.84,11746.06,254],["c49339",267.73,-12144.3,97],["c49353",6869.02,2297.07,349],["c49377",9920.66,-10027.93,297]]
 const spots=[...sites,...tourSols.filter(r=>r.id.startsWith('c4')).sort((a,b)=>a.title.localeCompare(b.title,'fr')).map(v=>[v.id,v.title,...(departs.find(r=>r[0]===v.id)?.slice(1)||[v.x,v.y,v.angle||0])])]
 const option=(e,label,value)=>{const a=document.createElement('option');a.value=value;a.textContent=label;e.append(a)}
 option(pick,'Centre de la carte','ici')
 for(const [label,isTown] of [['Lieux repères',false],['Les 29 communes',true]]){
  const group=document.createElement('optgroup');group.label=label
  for(const [id,title] of spots)if(id.startsWith('c4')===isTown)option(group,title,id)
  pick.append(group)
 }
 for(const [label,rows] of [["Châteaux et domaines",[["visite-chateau-ecouflant","Chapelle du château de Beuzon",3326.75,-4000.51,28.1,-0.433,9],["visite-berthiere","Château de la Berthière",9684.04,-5040.4,19.2,-0.449,9],["visite-chateau-perriere","Château de la Perrière",-1865.15,-4341.24,340.3,-0.287,9],["visite-chateau-bouvet","Château de la Romanerie",3578.56,-1556.36,218.3,-0.357,9],["visite-chateau-molle","Château de la Thibaudière",-6181.63,-8080.4,302.3,-0.3,12.3],["visite-chateau-monceaux","Château de Montriou",-2982.36,-15882.58,167.6,-0.276,9],["visite-pignerolle","Château de Pignerolle",6089.37,29.19,67.4,-0.482,18],["visite-villeveque","Château de Villevêque",9699.79,-10153.44,276.9,-0.235,9.3],["visite-chateau-pleines","Château des Ponts-de-Cé",2224.56,4970.51,224.1,-0.3,10.35],["visite-chateau-bois","Château du Bois",364.72,-12052.4,184.5,-0.17,9],["visite-plessis-bourre","Château du Plessis-Bourré",816,-14662,190,0.013,8.65],["visite-plessis-mace","Château du Plessis-Macé",-9093.59,-8350.07,310.6,-0.004,5.6],["visite-chateau-angers","Château d’Angers",-244.46,91.42,324.6,-0.131,18],["visite-chateau-motte","Château à motte de la Haie-Joulain",7042.73,-5456.56,86.3,-0.386,18]]],["Gares et haltes",[["visite-gare-n1333795164","Gare de Angers - Maître-École",1686.4,348.6,65,-0.1,4.3],["visite-gare-n9980728796","Gare de La Bohalle",11603.6,3957.8,112,-0.095,4.2],["visite-gare-n3946841117","Gare de Saint-Mathurin",17794.42,6415.65,113,-0.125,4.7],["visite-gare-n4924545943","Gare de Savennières - Béhuard",-7528,9864.7,57,-0.092,4.6],["visite-gare-n6271161685","Gare de Trélazé",6453,1921.2,291,-0.04,5.7],["visite-gare-n9954222019","Gare du Vieux Briollay",5423.3,-11551.5,359,-0.08,4.2],["visite-gare","Gare d’Angers Saint-Laud",-143.2,556.7,172,0.012,4.7]]],["Stations de tramway",[["visite-tram-acacias","Acacias",-2356.38,-3749.91,192.0,-0.461,5.75],["visite-tram-allonneau-dunant","Allonneau-Dunant",2128.67,-1536.33,254.2,-0.009,1.72],["visite-tram-avrille-ardenne","Avrillé-Ardenne",-3095.94,-4636.63,359.4,-0.411,4.95],["visite-tram-bamako","Bamako",-110.88,1998.45,347.8,-0.275,4.8],["visite-tram-bascule","Bascule",-2754.95,-4307.33,66.3,-0.013,1.72],["visite-tram-beaussier","Beaussier",-3329.71,-704.38,321.6,-0.316,5.05],["visite-tram-belle-beille-campus","Belle-Beille Campus",-3633.29,-888.72,114.9,-0.285,5.65],["visite-tram-berges-de-maine","Berges de Maine",417.89,-1051.77,182.9,-0.265,4.5],["visite-tram-bois-du-roy","Bois du Roy",-2106.24,-3290.78,294.5,-0.294,5.35],["visite-tram-brisepotiere","Brisepotière",2008.83,-946.35,130.1,-0.312,4.9],["visite-tram-capucins","Capucins",-2.92,-1901.77,134.3,0.01,1.71],["visite-tram-centre-de-congres","Centre de Congrès",668.91,-466.05,160.0,-0.364,5.4],["visite-tram-chu-hopital","CHU-Hôpital",69.39,-1262.71,326.0,-0.34,4.6],["visite-tram-conservatoire","Conservatoire",1256.51,-156.36,356.8,0.001,1.72],["visite-tram-deux-croix","Deux-Croix",1962.74,-551.16,340.5,-0.31,5.3],["visite-tram-doutre-maine","Doutre-Maine",-426.9,-470.2,108.8,-0.007,1.73],["visite-tram-europe","Europe",2104.51,-1833.99,306.1,-0.297,5.4],["visite-tram-farcy","Farcy",-1679.65,-370.2,191.1,-0.273,4.67],["visite-tram-foch-haras","Foch-Haras",173.19,369.58,349.7,0.002,1.73],["visite-tram-foch-maison-bleue","Foch-Maison Bleue",401.77,114.12,255.2,-0.28,5.5],["visite-tram-hauts-de-st-aubin","Hauts de St-Aubin",-425.27,-2472.01,316.2,-0.275,4.85],["visite-tram-hotel-de-ville","Hôtel de Ville",620.48,-183.9,274.5,-0.581,5.8],["visite-tram-jean-moulin","Jean Moulin",219.26,-2307.04,137.5,-0.297,5.3],["visite-tram-jean-vilar","Jean Vilar",-540.66,2782.96,322.8,-0.259,4.55],["visite-tram-jean-xxiii","Jean XXIII",-591.91,2381.68,254.0,-0.354,5.05],["visite-tram-la-barre","La Barre",-3279.46,-362.73,222.3,-0.004,1.7],["visite-tram-la-fayette","La Fayette",12.99,995.54,133.2,-0.288,5.58],["visite-tram-le-quai","Le Quai",-867.32,-250.06,264.7,-0.327,5.1],["visite-tram-les-gares","Les Gares",-30.8,608.03,213.1,-0.237,4.65],["visite-tram-moliere","Molière",-42.4,-455.22,91.3,-0.355,4.75],["visite-tram-monplaisir","Monplaisir",2124.59,-2108.4,222.4,-0.299,4.85],["visite-tram-montaigne","Montaigne",1679.11,86.09,226.6,0.007,1.72],["visite-tram-patton","Patton",-2828.45,-370.02,43.2,-0.346,4.8],["visite-tram-plateau-mayenne","Plateau Mayenne",-1889.58,-2880.41,30.7,-0.414,5.12],["visite-tram-ralliement","Ralliement",256.98,-133.55,193.3,-0.263,5.45],["visite-tram-roseraie","Roseraie",81.99,2905.56,120.6,-0.399,5.65],["visite-tram-st-gilles","St-Gilles",-2595.79,-4077.73,217.5,-0.315,4.6],["visite-tram-st-serge-universite","St-Serge Université",338.21,-679.57,266.5,-0.318,5.3],["visite-tram-strasbourg","Strasbourg",79.44,1483.38,307.6,-0.322,4.97],["visite-tram-terra-botanica","Terra Botanica",-1480.9,-2700.57,123.3,-0.466,5.47],["visite-tram-verneau","Verneau",-906.46,-2505.79,218.6,-0.315,4.95],["visite-tram-elysee","Élysée",-2289.52,-392.61,39.9,-0.321,5.15]]],["Services publics",[["visite-mairie-49307","Hôtel de ville de Loire-Authion",17786.16,6823.07,9.8,-0.03,4.6],["visite-hotel-ville","Hôtel de ville d’Angers",543.6,-98.46,306.8,-0.295,18],["visite-mairie-49020","Mairie de Beaucouzé",-5748.03,-451.08,321.8,0.008,3.8],["visite-mairie-49035","Mairie de Bouchemaine",-4095.64,5321.88,183.9,0.069,2.13],["visite-mairie-49048","Mairie de Briollay",3558.2,-10442.68,240.1,0.073,2.24],["visite-mairie-49028","Mairie de Béhuard",-6682.46,10117.57,327.5,-0.005,1.63],["visite-mairie-49055","Mairie de Cantenay-Épinard",-1059.21,-6896.49,75.9,0.03,1.63],["visite-mairie-49135","Mairie de Feneu",-2920.24,-11244.91,244.1,0.08,2.47],["visite-mairie-49200","Mairie de Longuenée-en-Anjou",-8781.72,-10079.1,162.0,0.0,1.63],["visite-mairie-49214","Mairie de Montreuil-Juigné",-4113.08,-6683.88,4.9,0.075,2.31],["visite-mairie-49223","Mairie de Mûrs-Erigné",1339.89,7926.25,108.2,0.06,1.85],["visite-mairie-49377","Mairie de Rives-du-Loir-en-Anjou",9937.53,-10167.3,203.8,0.067,2.08],["visite-mairie-49267","Mairie de Saint-Barthélemy-d'Anjou",4453.91,154.47,257.1,0.057,1.74],["visite-mairie-49271","Mairie de Saint-Clément-de-la-Place",-14276.18,-6183.01,209.0,0.09,2.78],["visite-mairie-49294","Mairie de Saint-Lambert-la-Potherie",-9268.68,-1372.26,312.8,0.035,1.63],["visite-mairie-49298","Mairie de Saint-Léger-de-Linières",-11590.38,1195.75,215.0,-0.008,1.63],["visite-mairie-49306","Mairie de Saint-Martin-du-Fouilloux",-11197.77,4261.44,213.5,0.026,1.63],["visite-mairie-49278","Mairie de Sainte-Gemmes-sur-Loire",-135.8,5233.71,19.5,-0.005,1.63],["visite-mairie-49326","Mairie de Sarrigné",12940.63,-3558.48,272.8,0.011,1.63],["visite-mairie-49329","Mairie de Savennières",-7677.58,9686.39,7.5,0.079,2.44],["visite-mairie-49338","Mairie de Soulaines-sur-Aubance",2405.29,11776.31,96.8,0.048,1.87],["visite-mairie-49339","Mairie de Soulaire-et-Bourg",338.16,-12088.03,6.0,0.075,2.31],["visite-mairie-49353","Mairie de Trélazé",6592.26,2643.3,125.3,0.023,1.87],["visite-mairie-49323","Mairie de Verrières-en-Anjou",6348.5,-5539.29,326.4,0.017,1.63],["visite-mairie-49246","Mairie des Ponts-de-Cé",2265.64,5049.95,55.8,0.1,2.8],["visite-mairie-49241","Mairie du Plessis-Grammoire",9238.08,-3459.84,223.4,0.094,2.89],["visite-administration-n2263191454","Mairie déléguée - La Daguenière",9014.14,5636.0,8.5,0.084,2.6],["visite-administration-w171069280","Mairie déléguée d'Andard",11785.97,1497.08,354.5,0.091,2.81],["visite-administration-w235180324","Mairie déléguée de Bauné",17780.55,-3146.12,96.2,0.021,2.1],["visite-administration-w202414292","Mairie déléguée de Brain-sur-l'Authion",10792.74,2729.31,294.2,0.088,2.73],["visite-administration-n511110148","Mairie déléguée de Corné",15411.38,-54.42,86.2,0.02,4],["visite-administration-n11174813901","Mairie déléguée de La Bohalle",12377.99,5500.54,270.6,0.028,3.8],["visite-administration-w149801930","Mairie déléguée de la Meignanne",-8623.05,-5487.11,191.6,0.045,1.87],["visite-administration-w237710701","Mairie déléguée de Pellouailles-les-Vignes",8715.48,-5770.52,10.6,0.063,1.95],["visite-administration-w192977824","Mairie déléguée de Pruillé",-8166.21,-11935.26,175.4,-0.011,1.63],["visite-administration-w154305819","Mairie déléguée de Saint-Jean-de-Linières",-7794.83,1359.04,346.6,0.003,1.63],["visite-administration-w99996238","Mairie déléguée de Saint-Mathurin-sur-Loire",17610.7,6706.31,212.2,0.1,3.48],["visite-administration-n1739222945","Mairie déléguée de Soucelles",10238.57,-10929.89,211.3,0.066,2.26],["visite-mairie-49015","Mairie d’Avrillé",-2686.84,-3948.03,141.3,0.073,2.26],["visite-mairie-49129","Mairie d’Écouflant",1868.91,-6479.14,6.0,-0.005,1.63],["visite-mairie-49130","Mairie d’Écuillé",-501.12,-16227.93,206.1,0.055,1.69],["visite-palais-justice","Palais de justice",819.81,-110.85,123.0,0.044,6.6],["visite-prefecture","Préfecture de Maine-et-Loire",141.58,133.83,223.0,0.115,4.37],["visite-administration-n12630364759","Relais Mairie Belle-Beille / Lac-de-Maine",-3243.99,-681.7,322.7,0.063,2.31],["visite-administration-n5501558242","Relais Mairie Monplaisir / Deux-Croix / Banchais",2079.02,-1829.09,6.1,0.006,1.63],["visite-administration-n13435234213","Relais-mairie La Roseraie / Les Justices",-595.46,2686.19,199.6,-0.05,4.5],["visite-administration-n13435261768","Relais-Mairie Les Hauts de Saint-Aubin / Doutre / Saint-Jacques / Nazareth",-380.02,-2477.93,194.7,0.1,5.12]]],["Patrimoine",[["visite-ronceray","Abbaye du Ronceray",-489.42,-627.21,219.8,0.179,2.4],["visite-cathedrale","Cathédrale Saint-Maurice",-89.77,-157.93,134,0.146,33.0],["visite-saint-martin","Collégiale Saint-Martin",254.86,101.94,234.8,0.1,4.0],["visite-la-baumette","Couvent de la Baumette",-2455.64,2176.88,38.7,0.1,3.61],["visite-dolmen","Dolmen de la Pierre Césée",12090.51,-11046.69,140.3,-0.197,5],["visite-grenier","Greniers Saint-Jean",-287.2,-878.6,300.4,0.106,4],["visite-maison-adam","Maison d’Adam",58.3,-22,33.3,0.49,2.4],["visite-moulin-garde","Moulin de la Garde",-2169.5,-4406.64,149.3,-0.05,6.1],["visite-behuard","Notre-Dame de Béhuard",-6643.1,10021.83,228.4,0.083,2.55],["visite-ralliement","Place du Ralliement",223,-146,130,-0.235,6.45],["visite-confluences","Pont Confluences",233,-1206,198,-0.2,21],["visite-verdun","Pont de Verdun",-276.42,-303.04,20.4,-0.375,32],["visite-ponts-dumnacus","Pont Dumnacus",2418.83,5407.66,243.6,-0.375,32],["visite-briollay","Salle seigneuriale de Briollay",3400.7,-10480.41,52.6,0.035,1.63],["visite-ecluse-belfroy","Écluse de Montreuil-Belfroy",-3017.86,-7109.45,71.3,-0.197,5],["visite-trinite","Église de la Trinité",-455.0,-536.42,33.9,0.152,2.85],["visite-savennieres","Église de Savennières",-7665.77,9708.49,351.0,0.09,2.78],["visite-ponts-ce","Église Saint-Aubin",2072.55,4475.71,162.2,0.109,3.32],["visite-saint-blaise","Église Saint-Blaise de Corné",15353.43,-149.53,215.7,0.095,2.94],["visite-saint-mathurin","Église Saint-Mathurin",17660.18,6749.89,34.0,0.1,3.8]]],["Culture",[["visite-ecuries","Anciennes Écuries des Ardoisières",6050.5,2821.15,249.1,0.011,1.63],["visite-congres","Centre de congrès Jean-Monnier",683.88,-438.63,17.7,0.057,5],["visite-galerie-david","Galerie David d’Angers",-29.19,116.97,309.2,0.12,6.8],["visite-grand-theatre","Grand Théâtre",234,-133,224.0,0.285,1.62],["visite-quai","Le Quai",-759.82,-332.83,159.8,0.047,4.7],["visite-loire-odyssee","Loire Odyssée",17542.34,6722.33,35.0,0.089,2.76],["visite-moulin-villeveque","L’Engrenage, moulin de Villevêque",9961.18,-10324.33,276.8,0.07,2.29],["visite-ardoise","Musée de l’Ardoise",4939.73,2586.72,52.2,-0.029,1.63],["visite-beaux-arts","Musée des Beaux-Arts",-7.26,103.88,57.4,0.1,4.32],["visite-musee-genie","Musée du Génie",-724.91,1425.26,307.4,0.084,2.6],["visite-petit-anjou","Musée du Petit Anjou",-7688.82,1561.79,204.6,0.019,1.63],["visite-saint-jean","Musée Jean-Lurçat",-155,-883,294,0.08,9],["visite-pince","Musée Pincé",240.52,-232.52,238.7,0.133,4.11],["visite-museum","Muséum des sciences naturelles",641.59,-378.28,22.0,0.133,3.38],["visite-theatre-dames","Théâtre des Dames",2169.28,5171.79,352.7,0.1,3]]],["Parcs et jardins",[["visite-arboretum","Arboretum Gaston-Allard",934.48,2117.25,110,-0.228,3.7],["visite-jardin-plantes","Jardin des plantes",808.65,-555.68,190,-0.214,4.6],["visite-jardin-mail","Jardin du Mail",684.31,-36.6,120,0.002,2.4],["visite-mediterraneen","Jardin méditerranéen",-1982.43,5861.79,320,-0.139,3.2],["visite-jardin-presbytere","Jardins du Presbytère",-292.99,5470.96,130,-0.298,5.3],["visite-lac-maine","Lac de Maine",-2792.5,1182.6,90,-0.131,2.8],["visite-parc-delibes","Parc André Délibes",7071.65,-5472.46,10,-0.118,2.7],["visite-bellefontaine","Parc Bellefontaine",1184.6,-8.62,140,0.011,2.3],["visite-balzac","Parc de Balzac",-1703.12,88.9,290,-0.198,3.1],["visite-grelories","Parc de l'étang de Grélories",-8653.48,-10102.47,190,-0.132,3.6],["visite-monplaisir","Parc de la Garenne",-1764.79,-758.97,80,-0.004,2.5],["visite-jaudette","Parc de la Jaudette",5188.21,933.73,80,-0.136,2.6],["visite-parc-pignerolle","Parc de Pignerolle",6081.43,14.61,220,-0.27,6.5],["visite-pirouettes","Parc des Ardoisières",4761.29,1646.1,100,-0.106,2.4],["visite-poumons-verts","Parc des Poumons Verts",-3403.36,-4081.49,220,-0.166,3.2],["visite-desjardins","Parc Desjardins",1641.96,-1082.32,280,-0.156,3.2],["visite-parc-haras","Parc du Haras",285.27,547.19,10,-0.154,2.4],["visite-hutreau","Parc du Hutreau",-202.6,3882.74,210,-0.131,2.4],["visite-parc-jau","Parc du Jau",1666.06,7821.01,250,-0.122,2.4],["visite-jeu-de-paume","Parc du Jeu de Paume",2316.26,5106.8,350,-0.6,12.4],["visite-petit-serrant","Parc du Petit Serrant",-4755.56,6493.9,10,-0.131,2.4],["visite-parc-prieure","Parc du Prieuré",-5925.34,-305.29,250,-0.143,2.7],["visite-parc-mitterrand","Parc François Mitterrand",-4358.08,-6756.74,40,-0.156,3.2],["visite-parc-brassens","Parc Georges-Brassens",-2465.54,-2361.55,40,-0.241,6.1],["visite-saint-serge","Parc Saint-Serge",604.77,-1278.4,280,-0.178,2.85],["visite-terra-botanica","Terra Botanica",-1042.4,-3418.4,30,0.151,3.8],["visite-sablieres","Étang des Sablières",2996.32,-7156.35,80,-0.166,4.2],["visite-saint-nicolas","Étang Saint-Nicolas",-2304.2,-1329.79,210,-0.222,3.4]]],["Sports et loisirs",[["visite-iceparc","Angers IceParc",409.76,-1039.14,25.0,0.084,7],["visite-aquavita","AquaVita",-851.4,-2620.94,279.4,0.035,3.59],["visite-arena","Arena Loire",5879.99,3015.68,190.5,0.035,1.72],["visite-roche-murs","La Roche de Mûrs",795.9,7407.75,66.3,-0.197,5],["visite-expositions","Parc des expositions",4360.5,-3102.57,47.0,0.089,2.76],["visite-jean-bouin","Stade Raymond-Kopa",1869.6,951.39,206.6,-0.48,40]]],["Industries",[["visite-eco-action-logistics-france","Action Logistics France",8025.18,-4790.77,129.1,0.146],["visite-eco-atelier-saint-laurent","Atelier Saint-Laurent",513.63,2777.31,346.0,0.03],["visite-eco-biowatts","Biowatts",-123.55,3087.32,27.8,0.096,6],["visite-eco-bouvet-atelier-dextrusion","Bouvet · Atelier d’extrusion",-9398.95,-10434.61,35.3,0.07],["visite-eco-chaufferie-de-monplaisir","Chaufferie de Monplaisir",1868.03,-2635.64,115.3,0.081,3.4],["visite-eco-chaufferie-des-hauts-de-saint-aubin","Chaufferie des Hauts de Saint-Aubin",-867.08,-3049.72,137.7,0.033,3],["visite-eco-cointreau","Cointreau",3404.72,-956.06,101.2,0.005,4.7],["visite-eco-dhl-services-logistiques","DHL Services Logistiques",4666.11,-976.8,110.0,0.141],["visite-eco-eolane","Eolane",1602.61,2859.92,319.6,0.036],["visite-eco-farmea","Farmea",367.2,3195.15,359.2,0.114],["visite-eco-framatome","Framatome",-4910.87,-6619.95,279.3,0.07],["visite-eco-giffard","Giffard",-1765.04,-3831.15,135.2,-0.05,3.8],["visite-eco-giffard-sirops","Giffard Sirops",-10528.68,-100.33,208.9,0.167],["visite-eco-hitachi-astemo","Hitachi Astemo",4188.53,-569.22,179.4,0.056],["visite-eco-inter-cosmetique","Inter Cosmétique",727.83,3059.4,78.1,0.075],["visite-eco-kolmi-hopen","Kolmi-Hopen",4477.39,-923.24,110.0,0.072],["visite-eco-msd-sante-animale","MSD Santé animale",-4974.61,975.63,88.0,0.114],["visite-eco-parker-meggitt-artus","Parker Meggitt · Artus",-2015.64,-2215.72,231.1,0.012],["visite-eco-rousseau-constructeur-bois","Rousseau Constructeur bois",-9020.63,-7990.23,191.5,0.04],["visite-eco-scania-france","Scania France",2715.8,-2678.44,353.1,0.087],["visite-eco-slts-metal-solutions","SLTS Metal Solutions",-9119.13,-868.95,82.0,0.036],["visite-eco-valeo-vision","Valeo Vision",3060.76,-3339.84,333.9,0.043],["visite-eco-zach-system","Zach System",-4385.09,-5457.54,312.9,0.072]]],["Bureaux et activités",[["visite-eco-ademe","ADEME",-3410.55,1388.13,288.1,0.12],["visite-eco-angers-loire-habitat","Angers Loire Habitat",1341.67,9.81,300.6,0.155],["visite-eco-assurance-maladie-cpam","Assurance Maladie · CPAM",1207.02,135.41,206.7,0.05],["visite-eco-atos-bull","Atos Bull",-4059.63,-114.63,76.9,0.104],["visite-eco-bureaux-de-lattre","Bureaux De Lattre",1179.74,2245.17,247.4,0.013],["visite-eco-cite-administrative-lafayette","Cité administrative Lafayette",363.88,739.56,319,-0.06,4.2],["visite-eco-cnp-assurances","CNP Assurances",212.7,-822.1,32.4,-0.23,14.4],["visite-eco-credit-mutuel-danjou","Crédit Mutuel d’Anjou",-20.73,-569.24,117.2,0.147],["visite-eco-fiducial-informatique","Fiducial Informatique",651.18,1811.43,40.0,0.024],["visite-eco-inovalys","Inovalys",-3857.13,-1449.84,108.5,0.018],["visite-eco-le-carre-dorgemont","Le Carré d’Orgemont",874.97,2998.4,80.8,0.149],["visite-eco-meteo-france","Météo-France",-4510.26,-898.13,55.5,-0.017],["visite-eco-technocampus-electronique-et-iot","Technocampus Électronique et IoT",4643.78,-2828.52,141.1,0.036]]],["Architecture singulière",[["visite-eco-arborescence","Arborescence",167.47,-802.66,213.1,0.097],["visite-eco-chu-dangers","CHU d’Angers",-417.54,-1403.63,112.0,0.129,5],["visite-eco-fleur-deau","Fleur d’Eau",5.84,-174.33,40.8,0.27],["visite-eco-grand-maine","Grand Maine",-3056.92,63.25,176.2,-0.045,5.5],["visite-eco-hippodrome-deventard","Hippodrome d’Éventard",3670.03,-2851.36,301.8,0.041],["visite-eco-la-baleine-bleue","La Baleine Bleue",5219.68,-423.1,171.4,0.046],["visite-eco-la-galerie-espace-anjou","La Galerie · Espace Anjou",2383.33,388.75,30.1,0.159],["visite-eco-latoll","L’Atoll",-5258.9,-1681.21,84.6,-0.06,4.2],["visite-eco-piscine-camille-muffat","Piscine Camille Muffat",-4643.65,-7351.38,191.3,-0.07,3.8],["visite-eco-piscine-jean-bouin","Piscine Jean-Bouin",1818.24,1207.75,292.7,-0.06,4.2],["visite-eco-rive-sud","Rive Sud",1991.51,8005.74,350.1,0.081],["visite-eco-salle-athletis","Salle Athlétis",2075.66,3281.32,24.6,0.076]]],["Enseignement supérieur",[["visite-campus-w989692758","Arts et Métiers - Centre d'Angers",-263.63,-596.33,309.9,0.022,2.03],["visite-campus-w182148194","ESEO",289.97,-2665.87,156.8,0.059,6.14],["visite-campus-w684256951","ESSCA · École de management",-3383.13,-662.78,298.3,0.023,1.98],["visite-campus-n1339485090","Faculté de droit, économie et gestion",367.87,-1003.52,199.1,-0.021,4.66],["visite-campus-w1561096044","Faculté de Lettres, Langues et Sciences Humaines",-3572.42,-1056.86,201.0,0.095,2.94],["visite-campus-n1038274604","Faculté de Tourisme, Culture et Hospitalité",371.23,-999.8,231.2,0.079,3.15],["visite-campus-n10789654443","INSPÉ d'Angers",-893.24,-1022.19,226.0,0.04,3.07],["visite-campus-r14630720","Institut de Formation en Éducation Physique et en Sport",2290.05,3031.85,137.8,0.013,1.63],["visite-campus-w49602114","Institut Universitaire de Technologie d'Angers Cholet",-3554.21,-1247.89,10.2,-0.068,4.1],["visite-campus-w216168362","UFR de santé - département pharmacie",-334.82,-1104.85,31.0,0.1,3.33],["visite-campus-w261660562","UFR Lettres, Langues et Sciences Humaines",-3616.68,-1129.22,208.2,0.062,2.29],["visite-campus-w216172012","UFR Santé - Département Médecine",372.89,-2044.19,260.6,0.088,2.83],["visite-campus-w49602097","UFR Sciences",-3388.08,-1265.63,198.4,0.022,1.63],["visite-campus-r13131197","Université Catholique de l'Ouest - Campus d'Angers",657.89,817.73,229.5,0.081,5.1],["visite-campus-w129112154","École Supérieure d'Agricultures",825.92,1194.27,141.7,0.095,2.94]]],["Santé",[["visite-sante-w1414716663","Centre de réadaptation spécialisée Les Capucins",-79.27,-1875.4,224.5,0.04,3.02],["visite-sante-w388657695","Centre de Santé Mentale Angevin (CESAME)",-695.8,5371.44,185.7,0.014,1.63],["visite-sante-w564131781","Clinique de l'Anjou",1136.35,2780.46,142.2,0.097,4.0],["visite-sante-n762703217","Clinique Saint-Didier",-2471.67,-1691.82,215.6,0.1,3.17],["visite-sante-n7798140618","Clinique Saint-Joseph",3113.3,1580.46,315.6,0.044,4],["visite-sante-n7798140617","Clinique Saint-Léonard",3132.08,1590.69,100.7,0.016,3.7],["visite-sante-w553211645","Institut de Cancérologie de l'Ouest",-56.5,-1566.92,132.1,0.106,5.2],["visite-sante-w527953551","Soins de Suite et de Réadaptation Les Claveries",3870.26,-1918.99,307.0,0.06,3.61]]],["Quartiers d’Angers",[["visite-quartier-2","Belle-Beille",-2979.76,-846.38,288.1,-0.13,7.8],["visite-quartier-9","Centre Ville · La Fayette · Eblé",204.92,13.63,218.0,-0.13,7.8],["visite-quartier-6","Deux-Croix · Banchais",2366.43,-758.11,319.1,-0.13,7.8],["visite-quartier-3","Doutre · Saint-Jacques · Nazareth",-868.05,-482.09,80.3,-0.13,7.8],["visite-quartier-4","Hauts de Saint-Aubin",-370.52,-2328.03,78.3,-0.13,7.8],["visite-quartier-7","Justices · Madeleine · Saint-Léonard",1206.51,1337.84,40.2,-0.13,7.8],["visite-quartier-8","La Roseraie",-699.6,2373.83,306.4,-0.13,7.8],["visite-quartier-1","Lac de Maine",-2957.89,664.76,321,-0.36,17.4],["visite-quartier-5","Monplaisir",2048.78,-2005.85,91.7,-0.13,7.8],["visite-quartier-10","Saint-Serge · Ney · Chalouère",437.87,-792.36,31.7,-0.13,7.8]]]]){
  const group=document.createElement('optgroup');group.label=label
  for(const s of rows){spots.push(s);option(group,s[1],s[0])}
  pick.append(group)
 }
 const descent=el('w-level')
 descent.onclick=()=>{
  if(!cam||!scene||mode||busy)return
  if(cam.alt<=1.8&&scene.crossing){
   const q=scene.crossing(cam.x,cam.y,cam.floor-scene.origin)
   if(q.choice)cam.floor=(q.under?q.high:q.low)+scene.origin
  }
  cam.alt=1.62;cam.pitch=-.026;delete cam.visit;draw();replace(true);view.focus()
 }
 let depart
 let mods,loading,scene,cam,display,canvas=el('eye'),reference,photo,refs=[],mode=0,sequence=0,showTimer,frame,pointer,busy=false,origin,oldPos,refining=false
 let motion,stillAt=0
 let keys=new Set(),then=0,seen=0
 function message(s,t=0){
  clearTimeout(showTimer)
  status.hidden=!s;status.textContent=s
  if(t)showTimer=setTimeout(()=>message(''),t)
 }
 const request=async path=>{const r=await fetch('./data/regards/'+path+'.json');if(!r.ok)throw Error(path);return r.json()}
 async function start(){
  const [a,b,list,tones]=await Promise.all([import('./scene.js'),import('./projection.js'),request('index').catch(()=>[]),request('tons').catch(()=>({}))])
  refs=atlas.chronologie?[]:list;atlas.tones=tones
  mods={...a,...b}
 }
 function nearby(){
  const r=refs.reduce((a,b)=>!a||near(cam,b)<near(cam,a)?b:a,null)
  reference=r&&near(cam,r)<72&&!scene.contains(r.x,r.y)?r:null
  el('w-switch').hidden=!reference
  if(reference){
   const credit=el('w-credit')
   credit.href='https://panoramax.ign.fr/#pic='+r.id
   const d=Math.round(near(cam,r))
   credit.textContent=mode?'Panoramax · '+r.author+' · '+r.date.split('-').reverse().join('/')+' ↗':'Panoramax '+(d<1?'ici':'à '+d+' m')+' ↗'
  }
  el('w-availability').textContent=reference?'Un panorama est disponible à proximité, avec un calage indicatif.':'Aucun panorama intégré à moins de 72 m à ce point. Essayez la place Monprofit.'
 }
 function sync(){
  ;['w-3d','w-split','w-real'].forEach((v,i)=>el(v).setAttribute('aria-pressed',mode===i?'true':'false'))
  slider.hidden=mode!==1;real.hidden=!mode;canvas.hidden=mode===2
  view.classList.toggle('split',mode===1);slider.oninput()
  for(const v of dlg.querySelectorAll('[data-k]'))v.disabled=!!mode&&/up|down/.test(v.dataset.k)
 }
 slider.oninput=()=>view.style.setProperty('--clip',mode===1?'calc('+slider.value+'% + '+(20-.4*slider.value)+'px)':'100%')
 // Réutiliser la mise à jour de la rue quand une emprise est ajoutée ou retirée.
 // Regrouper les changements rapprochés sans interrompre une scène en préparation.
 let hydroTimer
 atlas.ambianceModifiee=atlas.crueModifiee=()=>{
  clearTimeout(hydroTimer)
  if(!dlg.open)return
  hydroTimer=setTimeout(()=>{
   if(!dlg.open)return
   if(busy||refining||display?.envoi){atlas.crueModifiee();return}
   if(cam&&scene)go({...cam},true)
  },350)
 }
 document.addEventListener("atlas-light",()=>{if(scene&&dlg.open&&!busy)draw()})
 function draw(moving=false){
  if(!scene||!dlg.open)return
  const w=view.clientWidth||window.innerWidth,h=view.clientHeight||window.innerHeight
  const level=scene.crossing?.(cam.x,cam.y,cam.floor-scene.origin)
  const base=level?.h??scene.level(cam.x,cam.y)
  cam.floor=base+scene.origin;cam.under=!!level?.under
  cam.z=base+(mode?1.62:cam.alt||1.62)
  descent.hidden=mode!==0||!(cam.alt>1.8||level?.choice)
  if(!descent.hidden){
   const text=cam.alt>1.8?'À pied':cam.under?'En surface':'Dessous'
   if(descent.textContent!==text){
    descent.textContent=text
    descent.title=cam.alt>1.8?'Descendre à hauteur de piéton':cam.under?'Rejoindre le niveau supérieur':'Voir le passage inférieur'
    descent.setAttribute('aria-label',descent.title)
   }
  }
  if(mode!==2)scene.motrices?.()
  if(mode!==2&&scene.rames)scene.rames(atlas.layers.trams?atlas.transit?.trains:[])
  if(mode!==2)mods.present(display,canvas,scene,cam,w,h,moving)
  if(mode&&photo)project(photo,cam,real,w,h,mods.focal,moving)
  if(!moving||performance.now()-seen>150){
   location(scene,cam,atlas);if(!mode)nearby()
   seen=performance.now()
  }
 }
 function replace(on){
  if(!window.history.replaceState)return
  const u=new URL(window.location.href)
  if(on)u.searchParams.set('rue',cam.visit||[cam.x.toFixed(2),cam.y.toFixed(2),Math.round(cam.a/rad)].join(',')+(cam.under?',sol':''))
  else u.searchParams.delete('rue')
  try{window.history.replaceState(window.history.state,'',u.toString())}catch{}
 }
 function fail(e){
  console.warn('Vue piétonne',e);keys.clear()
  message('Vue indisponible ici. Choisissez un autre lieu ou revenez à la carte.')
 }
 async function go(target,update=false){
  const seq=++sequence,keep=()=>seq===sequence&&dlg.open
  if(!update){
   el('w-help').hidden=true;el('w-info').setAttribute('aria-expanded','false');busy=true;keys.clear();pointer=null;oldPos=null;mode=0;sync()
   message('Préparation de la rue…')
  }else refining=true
  try{
   await(loading??=start())
   if(!keep())return
   if(!display)try{display=mods.camera(canvas,false,atlas.sky?.night||0)}catch{
    const other=canvas.cloneNode(false);canvas.replaceWith(other);canvas=other;display=mods.camera(other,true)
   }
   const next=await mods.buildScene(atlas,target.x,target.y,keep)
   if(!keep()||!next)return
   if(!update)cam={...target}
   const moved=outside(next,cam)
   if(!update&&pick.value==='ici')depart=[cam.x,cam.y]
   else if(!update)depart=null
   scene=next;el('w-where').hidden=false;nearby()
   const debut=performance.now()
   draw()
   // Sur les pilotes logiciels, préparer la première image peut prendre
   // plusieurs secondes. Préserver la priorité des gestes sur le vent.
   if(display.webgl&&performance.now()-debut>200)display.ventEnPause=true
   if(!update){
    replace(true);view.focus({preventScroll:true})
    message(moved?'Point de départ déplacé à l’extérieur du bâtiment.':'Glissez pour regarder autour de vous · ↑ pour avancer',3000)
   }
  }catch(e){if(keep()){if(!mods)loading=null
   if(update&&scene){console.warn('Actualisation de rue',e);message('Chargement incomplet. Vue précédente conservée.',3600)}
   else fail(e)}}
  finally{if(keep())busy=refining=false}
 }
 function choose(id){
  const s=spots.find(a=>a[0]===id)
  const sol=id?.endsWith(',sol')
  const pos=(sol?id.slice(0,-4):id||'').split(',').map(Number)
  const coords=pos.length===3&&pos.every(Number.isFinite)&&Math.max(Math.abs(pos[0]),Math.abs(pos[1]))<35000
  pick.value=s?id:'ici'
  const [x,y,a,pitch=-.067,alt=1.62]=s?s.slice(2):coords?pos:origin
  const visit=s&&id.startsWith('visite-')?id:null
  el('w-sky').hidden=!visit
  if(visit)el('w-sky').firstElementChild.href='./?ciel='+encodeURIComponent(visit.slice(7))
  el('w-fiche').href='catalogue.html'+(visit?'#'+visit.slice(7):'')
  el('w-fiche').textContent=visit?'Voir la fiche avant / après':'Architecture et comparatifs'
  go({x,y,a:a*rad,pitch,alt,visit,floor:coords&&sol?-1e4:undefined})
 }
 function open(id){
  if(dlg.open)return
  closePop();if(atlas.streetCompare)endCompare();atlas.transit?.close()
  depart=null
  origin=[atlas.X,atlas.Y,-atlas.angle/rad]
  dlg.showModal();el('w-where').hidden=true;el('w-switch').hidden=true;choose(id)
  // Au repos, une animation en attente au maximum. Le délai repart
  // après la restitution du contrôle au compositeur, même sur un pilote lent.
  let previous,prochainVent=0,animation=false
  function attendreComposition(debut){
   animation=true
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    animation=false
    const t=performance.now()
    if(display?.webgl&&t-debut>400)display.ventEnPause=true
    prochainVent=t+Math.max(40,Math.min(1500,2*(t-debut)))
   }))
  }
  motion=setInterval(()=>{
   if(!scene||busy||display?.envoi||animation||mode===2||frame||display?.soft&&performance.now()-stillAt<2500||document.hidden)return
   if(scene.motrices&&performance.now()>=prochainVent){
    const t=performance.now()
    scene.motrices()
    if(scene.dynamic.length||previous===true){
     previous=!!scene.dynamic.length
     stillAt=t;draw();attendreComposition(t)
    }else prochainVent=t+750
    return
   }
   const set=atlas.layers.trams&&atlas.transit?.trains
   if(set&&previous!==set){
    previous=set
    if(scene.dynamic?.length||set.some(t=>t.status!=='depot'&&near(scene,t)<111)){
     if(display?.soft&&scene.dynamic?.length&&!set.some(t=>t.status!=='depot'&&near(scene,t)<111)&&set.some(t=>t.status==='depot'&&near(scene,t)<111))return
     stillAt=performance.now();draw();attendreComposition(stillAt);return
    }
   }
   // À l'arrêt, rejouer seulement la projection GPU, sans refaire les
   // façades, les textures de sol, la photo, ni le mini-plan. Une image
   // de tram a déjà animé les arbres, l'économie vaut aussi en suivi.
   if(!mode&&scene.anime&&!display?.soft&&!display?.ventEnPause&&forceVent(atlas)>.035){
    const t=performance.now()
    if(t>=prochainVent){
     const w=canvas.width,h=canvas.height
     display.draw(scene,cam,w,h,mods.focal(w,h))
     attendreComposition(t)
    }
   }
  },85)
 }
 pick.onchange=()=>choose(pick.value)
 atlas.rueMobile=open;el('dans-rue').onclick=()=>open()
 document.addEventListener('click',e=>{if(e.target.closest('#open-walk'))open()})
 function clear(){keys.clear();pointer=null;cancelAnimationFrame(frame);frame=0;then=0}
 function leave(){
  if(!dlg.open)return
  clearInterval(motion);sequence++;clear();busy=refining=false
  const precedent=display
  display=scene=photo=reference=oldPos=null
  el('w-help').hidden=true;el('w-info').setAttribute('aria-expanded','false')
  dlg.close();replace(false)
  // Détacher la cible avant sa destruction. Une seconde ouverture peut
  // alors choisir un autre pilote sans recycler un contexte WebGL actif.
  if(precedent?.webgl){
   const old=canvas
   canvas=old.cloneNode(false);canvas.width=canvas.height=1
   old.replaceWith(canvas)
   const liberer=()=>{precedent.drop();old.width=old.height=1}
   if(window.requestIdleCallback)requestIdleCallback(liberer,{timeout:1200})
   else setTimeout(liberer,120)
  }else{
   precedent?.drop()
   canvas.width=1
  }
  real.width=1
  // Le retour au point d’entrée conserve le cadrage de la carte. En cas
  // de déplacement, recentrer sans déclencher un second survol animé.
  if(cam&&(!depart||Math.hypot(cam.x-depart[0],cam.y-depart[1])>.05))
   atlas.fly(wgs([cam.x,cam.y]),atlas.s,atlas.angle,atlas.pitch,true)
  else atlas.redraw()
  depart=null
  cam=null;el('dans-rue').focus()
 }
 back.onclick=leave;dlg.oncancel=e=>{e.preventDefault();leave()}
 el('w-info').onclick=()=>{const h=el('w-help');h.hidden=!h.hidden;el('w-info').setAttribute('aria-expanded',String(!h.hidden))}

 async function change(to){
  if(busy||!scene||to===mode||(!reference&&to!==0))return
  clear()
  const seq=sequence,r=reference
  if(to&&!mode){
   busy=true;message('Ouverture du panorama…')
   try{
    if(photo?.r!==r)photo=await loadImage(r)
    if(seq!==sequence)return
    if(near(scene,r)>32){
     const result=await mods.buildScene(atlas,r.x,r.y,()=>seq===sequence)
     if(!result||seq!==sequence)return
     if(result.contains(r.x,r.y))throw Error('Point masqué')
     scene=result
    }
    oldPos={...cam};cam.x=r.x;cam.y=r.y;cam.alt=1.62;delete cam.floor;delete cam.visit
    message(to===1?'Photo à gauche · Modèle à droite':'Glissez pour orienter le panorama',2400)
   }catch{
    if(seq===sequence)message('Panorama indisponible à ce point.',3500)
    return
   }finally{if(seq===sequence)busy=false}
  }
  if(to===0)message('Retour au modèle au point de prise de vue.',2200)
  mode=to;sync();nearby();draw();view.focus({preventScroll:true})
 }
 ;['w-3d','w-split','w-real'].forEach((id,i)=>el(id).onclick=()=>change(i))
 function rotate(delta,up=0){
  cam.a+=delta
  cam.pitch=Math.max(-1.04,Math.min(1.09,cam.pitch+up))
 }
 function step(dt){
  const down=(...k)=>+k.some(v=>keys.has(v))
  rotate(1.28*dt*(down('arrowright')-down('arrowleft')),dt*.85*(down('pageup')-down('pagedown')))
  if(mode)return
  const forward=down('arrowup','z','w')-down('arrowdown','s'),side=down('d')-down('a','q')
  if(!forward&&!side)return
  if(cam.alt>1.8){cam.alt=1.62;cam.pitch=-.03}
  delete cam.visit
  const l=dt*(down('shift')?6.2:2.55)/Math.hypot(forward,side),s=Math.sin(cam.a),c=Math.cos(cam.a)
  const x=cam.x+(forward*s+side*c)*l,y=cam.y+(-forward*c+side*s)*l
  if(Math.hypot(x-scene.x,y-scene.y)>58)return
  const advance=(u,v)=>{
   if(scene.contains(u,v))return false
   if(scene.crossing){
    const floor=scene.floor(u,v,cam.floor-scene.origin)+scene.origin
    // Keep an upper path from snapping to the lower road at a parapet.
    if(Math.abs(cam.floor-floor)>1.15)return false
   }
   cam.x=u;cam.y=v;return true
  }
  if(!advance(x,y)){advance(x,cam.y);advance(cam.x,y)}
  if(!refining&&near(cam,scene)>17.5)go({...cam},true)
 }
 function tick(t){
  frame=0
  if(!dlg.open||!scene||busy)return
  const held=keys.size>0
  if(held)step(then?Math.max(.001,Math.min(.125,(t-then)/1000)):.035)
  then=t
  const moving=held||!!pointer
  draw(moving)
  if(held)frame=requestAnimationFrame(tick)
  else if(!moving){then=0;replace(true)}
 }
 function schedule(){
  if(!frame&&scene&&!busy)frame=requestAnimationFrame(tick)
 }
 function engage(k){
  if(busy||!scene)return
  if(!keys.size)then=0
  keys.add(k);schedule()
 }
 for(const b of dlg.querySelectorAll('[data-k]')){
  b.onpointerdown=e=>{
   if(b.disabled)return
   e.preventDefault();b.setPointerCapture(e.pointerId);engage(b.dataset.k)
  }
  b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>{keys.delete(b.dataset.k);schedule()}
  b.onclick=e=>{if(!e.detail&&scene&&!busy){keys.add(b.dataset.k);step(.19);keys.delete(b.dataset.k);schedule()}}
 }
 view.onpointerdown=e=>{
  if(!scene||busy)return
  pointer=e;view.setPointerCapture(e.pointerId);view.focus({preventScroll:true})
 }
 view.onpointermove=e=>{
  if(!pointer||e.pointerId!==pointer.pointerId)return
  const k=1.68/Math.max(385,view.clientWidth)
  rotate((pointer.clientX-e.clientX)*k,(e.clientY-pointer.clientY)*k)
  pointer=e;schedule()
 }
 view.onlostpointercapture=view.onpointercancel=view.onpointerup=()=>{pointer=null;schedule()}
 const commands=['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d','z','q','shift','pageup','pagedown']
 dlg.onkeydown=e=>{
  e.stopPropagation()
  if(e.target.matches('select,input')||e.ctrlKey||e.altKey||e.metaKey)return
  const key=e.key.toLowerCase()
  if(commands.includes(key)){e.preventDefault();engage(key)}
 }
 dlg.onkeyup=e=>{if(keys.delete(e.key.toLowerCase()))schedule()}
 window.addEventListener('blur',()=>{if(dlg.open){clear();schedule()}})
 window.addEventListener('resize',()=>{if(dlg.open)schedule()})
 const link=new URL(window.location.href).searchParams
 if(link.has('rue'))setTimeout(()=>open(link.get('rue')),40)
}
