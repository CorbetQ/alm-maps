'use strict';
const base='https://atlas.local/', layers=[];
function add(id,type,source,paint,layout={},filter=null,minzoom=0){
  const l={id,type,paint,layout,minzoom};
  if(source){ l.source='territoire'; l['source-layer']=source; }
  if(filter) l.filter=filter;
  layers.push(l);
}
const kind=['get','k'], eq=k=>['==',kind,k], pick=(...ks)=>['in',kind,['literal',ks]];
const width=(a,b,c)=>['interpolate',['exponential',1.8],['zoom'],10,a,15,b,19,c];
const line={'line-cap':'round','line-join':'round'};
add('prairie','background',null,{'background-color':'#e8efdc'});
add('sol','fill','terre',{'fill-color':['match',kind,'bois','#a4cd94','parc','#bbe2a8','place','#f6e8d0','champ','#f1ebc9','#efece4']});
add('cours','line','voies',{'line-color':'#8accdf','line-width':width(.6,4,35)},line,eq('riviere'));
add('maine','fill','eau',{'fill-color':'#8accdf','fill-outline-color':'#73bed6'});
const main=pick('motorway','primary','trunk','secondary','tertiary'), path=pick('footway','steps','path','cycleway','track','bridleway'), rail=pick('rail','tram','light_rail');
const road=['!',pick('river','riviere','tram','rail','light_rail','footway','steps','path','cycleway','track','bridleway')];
const typeWidth=(extra)=>['interpolate',['exponential',1.8],['zoom'],10,['case',main,1.3,0],14,['case',main,4+extra,1.9+extra],19,['case',main,48+extra*3,eq('service'),15+extra,28+extra*2]];
for (const stage of [0,1,2]){
 const s=stage===0?['==',['get','t'],1]:stage===1?['all',['==',['get','p'],0],['==',['get','t'],0]]:['==',['get','p'],1];
 const at=cond=>['all',s,cond];
 const alpha=stage===0 ? .45 : 1;
 add('bord'+stage,'line','voies',{'line-color':stage===2?'#7b8380':'#c6c7bd','line-width':typeWidth(stage===2?2.3:1.3),'line-opacity':alpha},line,at(road));
 add('rue'+stage,'line','voies',{'line-color':['case',main,'#ffdea2','#fffefa'],'line-width':typeWidth(0),'line-opacity':alpha},line,at(road));
 add('doux'+stage,'line','voies',{'line-color':['case',eq('cycleway'),'#36a592','#e2bda0'],'line-width':width(0,1.25,8),'line-dasharray':[2,1],'line-opacity':alpha},line,at(path),14);
 add('rail'+stage,'line','voies',{'line-color':['case',eq('tram'),'#9764a0','#77808a'],'line-width':width(.3,2,11),'line-opacity':alpha},line,at(rail),12);
 add('traverses'+stage,'line','voies',{'line-color':'#f9f8f2','line-width':width(.2,1,5),'line-dasharray':[3,3],'line-opacity':alpha},line,at(rail),14);
}
add('toit','fill','batiments',{'fill-color':'#dfcdb9','fill-outline-color':'#c2af9e'}, {},null,14);
add('volume','fill-extrusion','batiments',{'fill-extrusion-color':['match',kind,['cathedral','church','castle'],'#e8bc83',['industrial','office','retail'],'#b6cbcc','#efd9be'],'fill-extrusion-height':['to-number',['get','h'],6],'fill-extrusion-base':0,'fill-extrusion-opacity':.97}, {},null,14);
add('arbres','circle','arbres',{'circle-radius':width(0,1.7,10),'circle-color':'#83bf72','circle-stroke-width':.85,'circle-stroke-color':'#68a264'},{},null,16);
const txt={'text-color':'#31494c','text-halo-color':'#fffef9','text-halo-width':1.7};
const font={'text-field':['get','n'],'text-font':['Open Sans Regular'],'text-size':13};
add('rues','symbol','voies',txt,{...font,'symbol-placement':'line','symbol-spacing':320,'text-rotation-alignment':'map','text-pitch-alignment':'viewport'},['all',road,['!=',['get','n'],'']],14);
add('sites','symbol','points',{...txt,'text-color':'#286351'},{...font,'text-size':13,'text-max-width':10},eq('repere'),15);
add('villes','symbol','points',{...txt,'text-halo-width':2.3},{...font,'text-size':17,'text-letter-spacing':.04},eq('ville'));
const blank=()=>({type:'FeatureCollection',features:[]});
const style={version:8,glyphs:base+'carte/{fontstack}/{range}.pbf',sources:{territoire:{type:'vector',tiles:[base+'tiles/{z}/{x}/{y}'],minzoom:10,maxzoom:16},trajet:{type:'geojson',data:blank()}},layers};
for(const [id,color,w] of [['ruban','#ffffff',9],['chemin','#0768c9',5]]){
 layers.push({id,type:'line',source:'trajet',layout:line,paint:{'line-width':w,'line-color':color}});
}
function create(){
 const map=new maplibregl.Map({container:'atlas',style,center:[-.55115,47.47135],zoom:16.5,pitch:49,minZoom:10.4,maxZoom:20.3,maxPitch:69,maxBounds:[[-.85,47.295],[-.20,47.665]],attributionControl:false,renderWorldCopies:false,fadeDuration:0});
 let gps,pin,automatic=false;
 const marker=type=>{const el=document.createElement('div');el.className='pin '+type;return new maplibregl.Marker({element:el});};
 map.on('error',e=>console.warn(e.error?.message));
 map.on('click',e=>{const ll=e.lngLat;Mobile.touch(ll.lat,ll.lng)});
 map.on('dragstart',()=>Mobile.detached());
 map.on('moveend',()=>{let p=map.getCenter();Mobile.center(p.lat,p.lng)});
 map.on('load',()=>{
   window.showMap=(cmd)=>{
    const dest=cmd.destination,fix=cmd.gps;
    if(dest)pin=(pin||marker('dest')).setLngLat(dest).addTo(map);
    else if(pin){pin.remove();pin=null}
    if(fix)gps=(gps||marker('gps')).setLngLat(fix).addTo(map);
    else if(gps){gps.remove();gps=null}
    if(cmd.line!==undefined)map.getSource('trajet').setData(cmd.line.length<2?blank():{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:cmd.line}});
    if(cmd.tilt!==undefined) {
      map.setLayoutProperty('volume','visibility',cmd.tilt?'visible':'none');
      map.easeTo({pitch:cmd.tilt?53:0,bearing:cmd.tilt?map.getBearing():0,duration:350});
    }
    if(cmd.focus)map.easeTo({center:cmd.focus,zoom:cmd.zoom||17,duration:520});
    if(cmd.follow&&fix)map.easeTo({center:fix,zoom:Math.max(16.8,map.getZoom()),duration:420,...(cmd.bearing!=null?{bearing:cmd.bearing}:{})});
    if(cmd.overview&&cmd.line?.length>1){
      const box=cmd.line.reduce((c,p)=>c.extend(p),new maplibregl.LngLatBounds());
      map.fitBounds(box,{padding:{left:45,right:45,top:100,bottom:Math.min(186,innerHeight*.32)},maxZoom:17,duration:650});
    }
    if(cmd.delta)map.zoomTo(map.getZoom()+cmd.delta);
    if(cmd.north)map.resetNorth();
   };
   Mobile.ready()
 });
}
try {create()} catch(e){Mobile.failed()}
