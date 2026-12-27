// Le test réduit les requêtes à l'origine locale de la WebView Android.
const {chromium}=require("playwright-core");
const {DatabaseSync}=require("node:sqlite");
const fs=require("node:fs"), zlib=require("node:zlib");
(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist']});
try {
 const page=await browser.newPage({viewport:{width:393,height:806}});
 const root='app/src/main/assets/carte/', db=new DatabaseSync(root+'angers.mbtiles',{readOnly:true});
 const errors=[];
 page.on('console',m=>{if(['warning','error'].includes(m.type())){const t=m.text().slice(0,320);if(!t.includes("GPU stall"))console.log(t);if(m.type()=='error')errors.push(t)}});
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 await page.addInitScript(()=>window.Mobile={ready:()=>window.done=true,failed:()=>console.error('WebGL indisponible'),detached(){},center(){},touch(){}});
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url());
  if(u.host!='atlas.local')return r.abort();
  if(u.pathname.startsWith('/tiles/')){
    const [z,x,y]=u.pathname.split('/').slice(2).map(Number);
    const g=db.prepare('select tile_data from tiles where zoom_level=? and tile_column=? and tile_row=?').get(z,x,(1<<z)-y-1);
    return r.fulfill({contentType:'application/x-protobuf',body:g?zlib.gunzipSync(g.tile_data):Buffer.alloc(0)});
  }
  const f=root+u.pathname.split('/').pop();
  return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:204});
 });
 await page.goto('https://atlas.local/carte/index.html');
 await page.waitForFunction(()=>window.done,undefined,{timeout:26000});
 await page.waitForTimeout(1700);
 const state=await page.evaluate(()=>{
    const canvas=document.querySelector('canvas'), gl=canvas.getContext('webgl2');
    return [canvas.width,canvas.height,!!gl,!!window.showMap]
 });
 console.log('Carte prête',state);
 if(!state[2]||!state[3])throw Error('WebGL inactif');
 await page.screenshot({path:'volume.png'});
 await page.evaluate(()=>window.showMap({tilt:false,destination:[-.551,47.471],gps:[-.554,47.474],line:[[-.551,47.471],[-.554,47.474]],overview:true}));
 await page.waitForTimeout(1500);
 await page.screenshot({path:'plan.png'});
 if(errors.length||await page.locator('.pin').count()!=2)throw Error('Rendu incomplet '+JSON.stringify(errors.slice(0,3)));
} finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
