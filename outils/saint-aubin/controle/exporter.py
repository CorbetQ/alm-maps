"""Produit deux compléments de dessin, un inventaire et un rapport de couverture."""
from pathlib import Path
import pickle,struct,gzip,json,sys,io,csv,math
from collections import Counter
travail=Path(sys.argv[1])
racine=Path(__file__).resolve().parents[3]
atlas=racine/'app/src/main/assets/atlas'
docs=racine/'docs/saint-aubin/controle'
villes=json.loads((docs/'bilan.json').read_text())['communes'] if sys.argv[2]=='-' else json.loads(Path(sys.argv[2]).read_text())
sources={};fiches=[]
for file in sorted(travail.glob('81*.bin')):
 url,sha,liste=pickle.loads(file.read_bytes())
 sources[file.stem]=[url,sha]
 fiches.extend(liste)
assert len(sources)==290 and len(fiches)==len(set(f[0] for f in fiches))==165383
fronts=[];editions=[];cadrages=[]
bilan=[Counter() for v in villes]
tab=io.StringIO()
csvout=csv.writer(tab,delimiter=';')
csvout.writerow('id_bdtopo insee source_surface sol_mNGF surface_m2 h_bdtopo_m niveaux_bdtopo pixels_MNS pixels_comparables mae_initiale_m pixels_ecart_sup_1m sommets_corriges h_dessin_m niveaux_dessin validation_n validation_avant_m validation_apres_m'.split())
proteges={21066817,21320591,44299079,21320685,21320686,19824755,21066878,17961197}
for i,cc,fam,m2,h,e,sol,n,nb,erreur,seuil,suspect,corr,haut,niv,vals,(x,y),_ in sorted(fiches):
 if i in proteges:corr=[];haut=niv=0;vals=[0]*10
 a,b,c,d,j,k,na,nd,de,df=vals
 t=bilan[cc]
 t.update(dict(total=1,maillages=int(fam!='bdtopo'),pixels=n,lus=int(n>0),comparables=nb,comparaison=int(nb>0),residu_initial=erreur,alerte=suspect,ecart_sup_1m=seuil,retouches=int(bool(corr)),sommets=len(corr),hauteurs=int(bool(haut)),niveaux=int(bool(niv)),modifies=int(bool(corr or haut or niv)),sans_maillage_ajustes=int(fam=='bdtopo' and bool(haut or niv)),mesures=int(a+d),avant=b+j,apres=c+k,reserves=int(d),controle_avant=j,controle_apres=k,seuil_avant=int(na),seuil_apres=int(nd),biais_avant=de,biais_apres=df))
 if corr:
  editions.append(struct.pack('<IH',i,len(corr))+b''.join(struct.pack('<Hb',idx,delta) for idx,delta in corr))
 if haut or niv:fronts.extend([i,haut,niv])
 if corr or haut or niv:
  r=6378137*math.cos(math.radians(47.47))
  lon=-.555+math.degrees(x/r);lat=math.degrees(math.atan(math.sinh(math.asinh(math.tan(math.radians(47.47)))-y/r)))
  cadrages.append([i,villes[cc]['nom'],round(lon,6),round(lat,6),x,y,m2,len(corr),round(b+j-c-k,2),h,haut/10,e,niv])
 csvout.writerow([i,villes[cc]['code'],fam,round(sol,1) if sol else '',m2,h,e or '',n,nb,round(erreur/nb,3) if nb else '',seuil,len(corr),haut/10 if haut else '',niv or '',int(d),round(j/d,3)if d else '',round(k/d,3) if d else ''])
agg=Counter()
for t in bilan:agg.update(t)
assert agg['maillages']==157628
def convertir(t):return {k:round(v,5) if isinstance(v,float) else v for k,v in t.items()}
result=dict(total=convertir(agg),communes=[dict(nom=v['nom'],code=v['code'],**convertir(t))for t,v in zip(bilan,villes)])
print(result['total'])
(docs/'bilan.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
(docs/'rasters.json').write_text(json.dumps(sources,indent=1)+'\n')
(docs/'inventaire.csv.gz').write_bytes(gzip.compress(tab.getvalue().encode(),compresslevel=5,mtime=0))
(atlas/'fronts-mns.js').write_text('// IGN MNS LiDAR HD · Licence ouverte 2.0. ID, hauteur en dm et niveaux graphiques.\nexport const fronts='+json.dumps(fronts,separators=(',',':'))+'\n')
(atlas/'hauteurs-mns.bin').write_bytes(gzip.compress(struct.pack('<I',len(editions))+b''.join(editions),compresslevel=5,mtime=0))
(travail/'cadrages.json').write_text(json.dumps(cadrages,ensure_ascii=False))
