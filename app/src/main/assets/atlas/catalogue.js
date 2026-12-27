const get=id=>document.getElementById(id)
const grid=get('grid'),sheet=get('sheet'),count=get('count'),q=get('query'),cats=get('cat'),towns=get('town'),street=get('street'),grand=get('grand')
const norm=s=>s.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[^a-z0-9]+/g,' ').trim()
const esc=s=>String(s??'').replace(/[<>"&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;','&':'&amp;'})[k])
const getJSON=async name=>{const r=await fetch('data/'+name+'.json');if(!r.ok)throw Error(name);return r.json()}
const ext=(url,title)=>/^https?:\/\//.test(url)?`<a href="${esc(url)}" target="_blank" rel="noopener">${esc(title)}</a>`:esc(title)
let rows=[],groups={},visible=[],pdf,illustrations=[]
function release(){
 for(const ref of illustrations)URL.revokeObjectURL(ref)
 illustrations=[]
}
async function loadPhotos(r){
 release()
 const pictures=Array.from(sheet.querySelectorAll('img[data-img]'))
 sheet.querySelector('.status').textContent='Ouverture des images du rapport…'
 try{
  pdf??=fetch('rapport-v9.pdf').then(res=>{if(!res.ok)throw Error('Rapport');return res.blob()})
  const file=await pdf
  if(!pictures[0]?.isConnected)return
  for(const image of pictures){
   const code=image.dataset.img
   if(r.cat==='tram'&&(code==='a'||code==='b'))continue
   const [index,n]=r.images[code]
   if(index+n>file.size)throw Error('Image manquante')
   const ref=URL.createObjectURL(file.slice(index,index+n,'image/jpeg'))
   image.src=ref
   illustrations.push(ref)
  }
  sheet.querySelector('.status').textContent=''
  const key=new URLSearchParams(location.search).get('image')
  if(['a','b'].includes(key)){
   history.replaceState(null,'',location.pathname+location.hash)
   const btn=pictures.find(v=>v.dataset.img===key)?.parentElement
   if(btn&&!grand.open)btn.click()
  }
 }catch(err){
  pdf=null
  if(pictures[0]?.isConnected)sheet.querySelector('.status').innerHTML='<a href="rapport-v9.pdf#page='+(r.num+5)+'">Voir les photos dans le rapport PDF</a>'
 }
}
function link(r){return '#'+r.id}
const no=r=>String(r.num).padStart(3,'0')
function list(){
 if(cats.value!=='tram'&&get('intro').querySelector('h1').textContent==='Les 42 stations du tramway'){
  get('intro').querySelector('h1').textContent='Angers dans le détail'
  get('intro').querySelector('p:last-child').textContent='Explorez 260 lieux des 29 communes. Comparez les rendus et retrouvez chaque lieu en vue du ciel ou à pied.'
  history.replaceState(null,'',location.pathname+location.hash)
 }
 const terms=norm(q.value).split(' ')
 visible=rows.filter(r=>(!street.checked||r.street)&&(!cats.value||r.cat===cats.value)&&(!towns.value||r.town===towns.value)&&terms.every(s=>r.search.includes(s)))
 count.textContent=visible.length+(visible.length===1?' fiche':' fiches')+' sur '+rows.length
 grid.innerHTML=visible.map(r=>`<a class="card" href="${link(r)}"><img loading="lazy" decoding="async" width="736" height="440" src="apercus/${r.id}.webp" alt=""><div><p class="kicker">${no(r)} &nbsp; / &nbsp; ${esc(groups[r.cat])}</p><h3>${esc(r.name)}</h3><small>${esc(r.town)} · ${r.street?'4 vues':'3 vues'}</small></div></a>`).join('')||'<p>Aucun lieu trouvé. Retirez un filtre pour élargir la recherche.</p>'
}
function show(r){
 const s=r.street,i=visible.indexOf(r),pool=i<0?rows:visible,idx=i<0?rows.indexOf(r):i
 const prev=pool[(idx+pool.length-1)%pool.length],next=pool[(idx+1)%pool.length]
 function figure(code,label,caption,alt){
  const preview=code==='b'?'apercus/'+r.id+'.webp':r.cat==='tram'&&code==='a'?'apercus/v10/'+r.id+'.webp':null
  return `<figure><button class="zoom ${code==='o'?'ortho':''}" aria-label="Agrandir · ${esc(label)} · ${esc(r.name)}"><img data-img="${code}" ${preview?'src="'+preview+'"':''} alt="${esc(alt)}"><span class="${code==='b'?'new':''}">${esc(label)}</span><b aria-hidden="true">＋</b></button>${caption?`<figcaption>${caption}</figcaption>`:''}</figure>`
 }
 const credit=s?[esc(s.title),ext(s.url,s.author+' · '+s.source),esc(s.date),ext(s.licenseUrl,s.license)].filter(Boolean).join(' · '):''
 sheet.innerHTML=`<div class="controls"><a href="#liste">← Les fiches</a>${pool.length>1?`<nav aria-label="Parcourir les fiches"><a href="${link(prev)}">← Précédente</a><a href="${link(next)}">Suivante →</a></nav>`:''}</div>
 <article class="sheetbody">
 <p class="kicker">${no(r)} &nbsp; / &nbsp; ${esc(groups[r.cat])} &nbsp; · &nbsp; ${esc(r.town)}</p>
 <h2 tabindex="-1">${esc(r.name)}</h2>
 <div class="links"><span>${esc(r.info)}</span><nav class="modes" aria-label="Explorer ${esc(r.name)}">
  <a class="button" href="./?ciel=${encodeURIComponent(r.id)}"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"/></svg>Vue du ciel</a>
  <a class="button foot" href="./?rue=visite-${encodeURIComponent(r.id)}"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13.8" cy="3.6" r="1.75"/><path d="m5 13 1.5-4 5-2 3.8 4 3.5.8M12 8l-1.6 6 4.2 2.4 1.5 5M10.4 14 9 18.5 5.2 21"/></svg>Explorer à pied</a>
 </nav></div>
 <p role="status" class="status"></p><div class="photos">${figure('a',r.cat==='tram'?'Avant · V10':'Avant · V8','',r.name+' avant les modifications')}${figure('b',r.cat==='tram'?'Après · V11':'Après · V9','',r.change)}</div>
 <div class="columns"><div><h3>Ce qui change</h3><p>${esc(r.change)}</p></div><div><h3>Repères sur place</h3><p>${esc(r.note)}</p></div></div>
 <div class="photos">${s?figure('r','Photo réelle',credit,s.title):''}${figure('o','Vue aérienne',ext(r.ortho,'© IGN · Orthophotographies')+' · Nord en haut · 300 m de côté',r.name+' vu du ciel')}
 ${s?'':'<div><h3>Référence photographique</h3><p>La photographie aérienne est la seule vue réelle retenue pour cette fiche. Aucune vue au sol suffisamment lisible n’a été intégrée. Les détails de façade restent à confirmer.</p></div>'}</div>
 <div class="sources">${ext(r.source,r.source?.includes('openstreetmap')?'Voir sur OpenStreetMap':'Source du lieu')} ${ext('https://www.openstreetmap.org/?mlat='+r.lat+'&mlon='+r.lon+'#map=18/'+r.lat+'/'+r.lon,'Position sur la carte')} <a href="#rapport">Méthode et crédits</a></div></article>`
 sheet.querySelectorAll('.zoom').forEach(button=>button.onclick=()=>{
  const im=button.querySelector('img'),large=grand.querySelector('img')
  if(!im.getAttribute('src'))return
  large.alt=im.alt;large.src=im.src
  grand.querySelector('figcaption').textContent=r.name+' · '+button.querySelector('span').textContent+' · '+(button.nextElementSibling?.textContent||'Rendu du modèle 3D')
  grand.showModal()
 })
 loadPhotos(r)
 sheet.querySelector('h2').focus({preventScroll:true})
}
function route(){
 const id=location.hash.slice(1),r=rows.find(a=>a.id===id)
 sheet.hidden=!r;grid.hidden=!!r;get('intro').hidden=!!r
 get('top').hidden=!!r
 if(r){show(r);window.scrollTo(0,0)}
 else{release();sheet.replaceChildren();if(id==='rapport')get('rapport').scrollIntoView();if(id==='liste')get('filters').scrollIntoView()}
}
function change(){
 if(!sheet.hidden){history.replaceState(null,'',location.pathname+'#liste');sheet.hidden=true;grid.hidden=false;get('top').hidden=false;get('intro').hidden=false}
 list()
}
try{
 ;[rows,groups]=await Promise.all([getJSON('visites'),getJSON('groupes')])
 for(const r of rows)r.search=norm([r.name,r.town,r.rd,groups[r.cat],r.cat,r.info,r.num].join(' '))
 for(const [k,v] of Object.entries(groups))cats.add(new Option(v,k))
 const tramOnly=new URLSearchParams(location.search).get('cat')==='tram'
 if(tramOnly){
  cats.value='tram'
  get('intro').querySelector('h1').textContent='Les 42 stations du tramway'
  get('intro').querySelector('p:last-child').textContent='Retrouvez une station des lignes A, B ou C. Comparez les abris et les quais, puis ouvrez le lieu en vue du ciel ou à pied.'
 }
 for(const t of [...new Set(rows.map(r=>r.town))].sort((a,b)=>a.localeCompare(b,'fr')))towns.add(new Option(t,t))
 get('filters').onsubmit=e=>e.preventDefault()
 get('filters').onreset=()=>setTimeout(change)
 q.oninput=change;for(const e of [cats,towns,street])e.onchange=change
 list();route();addEventListener('hashchange',route)
}catch(e){count.textContent='Le catalogue n’a pas pu être chargé. Actualisez cette page.';console.error(e)}

