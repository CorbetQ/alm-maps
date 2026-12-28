export const famille=r=>[141273608,141273610].includes(r.id)?'gabarit':
 [138256779,138256780].includes(r.id)?'pierre':
 [1185055912,1185055914,1185055916,1185055918].includes(r.id)?'double':
 [47353348,47353350].includes(r.id)?'orves':
 [4786050,119352356,119352359,145074919].includes(r.id)?'bazin':
 [4786049,4786051,145074918,145074920].includes(r.id)?'berges':
 [24244354,34149500].includes(r.id)?'avrille':
 r.id===479941787?'poutres':r.kind==='covered'?'auvent':'cadre'
export const gabarit=(r,p)=>famille(r)==='pierre'?3.76:famille(r)==='gabarit'?2.78:
 Number(r.maxheight)>0?Number(r.maxheight)+.23:r.k>=6?4.7:Math.max(2.6,Math.min(4.5,p.w*1.35))
export const commun=k=>['double','orves','bazin','berges'].includes(k)
