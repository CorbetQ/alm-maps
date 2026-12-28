from pathlib import Path
import math,csv,json
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import simpleSplit
import argparse
cli=argparse.ArgumentParser(description="Assembler le rapport illustré de la version Le Mail à partir des 31 paires de captures.")
cli.add_argument('dossier',type=Path)
base=cli.parse_args().dossier
out='docs/versions/2.9.0-Le-Mail.pdf'
for f,weight in zip(('r','s','b','h'),('Regular','Semibold','Bold','ExtraBold')):
 fm.registerFont(TTFont(f,'/usr/share/fonts/truetype/open-sans/OpenSans-'+weight+'.ttf'))
W,H=500,850
c=canvas.Canvas(out,pagesize=(W,H),pageCompression=1,invariant=1)
c.setTitle('Le Mail • Façades et noms de rues en 3D')
c.setAuthor('Angers Loire Carte')
ink='#102f3c';teal='#006659';muted='#435c64';ivory='#f7f7f1';mint='#d8f1e7';sand='#ffcf80';white='#ffffff';line='#bdd1ce'
def rect(x,y,w,h,fill,r=0):
 c.setFillColor(HexColor(fill));c.roundRect(x,H-y-h,w,h,r,stroke=0,fill=1)
def txt(x,y,v,size=10,font='r',col=ink,align='l'):
 v=str(v);c.setFont(font,size);c.setFillColor(HexColor(col))
 fn=c.drawString if align=='l' else c.drawRightString if align=='r' else c.drawCentredString
 w=fm.stringWidth(v,font,size)
 assert (w+x<=W-6 if align=='l' else x-w>6 if align=='r' else w<W-16),(v,w)
 fn(x,H-y,v)
def para(x,y,v,w=444,size=11,font='r',col=ink,lead=16):
 for row in simpleSplit(v,font,size,w):
  txt(x,y,row,size,font,col)
  y+=lead
 assert y-lead<=834,(v,y)
 return y
def pic(key,x,y,w,h):
 path=base/(key+'.jpg') if type(key)==str else key

 a,b=ImageReader(str(path)).getSize()
 k=min(w/a,h/b)
 c.drawImage(str(path),x+(w-a*k)/2,H-y-h+(h-b*k)/2,a*k,b*k,mask="auto")
def link(key,x,y,w,h):
 c.linkRect('',key,(x,H-y-h,x+w,H-y),relative=0,thickness=0)
def url(v,x,y,w,h):
 c.linkURL(v,(x,H-y-h,x+w,H-y),relative=0,thickness=0)
vues=json.load(open('outils/ardoisieres/cadrages.json'))
import gzip,sys
D=Path('docs/mail')
S='https://github.com/CorbetQ/alm-maps/'
keys=[v['code'] for v in csv.DictReader(open(D/'communes.csv',encoding='utf-8-sig'),delimiter=';')]
data={v['code']:{k:(int(val) if k not in ('nom','code') else val) for k,val in v.items()} for v in csv.DictReader(open(D/'communes.csv',encoding='utf-8-sig'),delimiter=';')}
results=list(csv.DictReader(open(D/'libelles.csv',encoding='utf-8-sig'),delimiter=';'))
stats=[v for v in results if float(v['inclinaison'])]
chap={x['vue']:x for x in stats if x['largeur']=='420'}
assert len(chap)==29
def fmt(x):return f'{x:,}'.replace(',',' ')
def tot(k):return fmt(sum(v[k] for v in data.values()))
ns,nb,ms,mb=[sum(int(r[k]) for r in stats) for k in ('noms_avant','superposes_avant','noms_apres','superposes_apres')]
images=sum(1 for _ in gzip.open(D/'angles.csv.gz'))-1
assert len(stats)==47
def page(id,title,num):
 c.bookmarkPage(id);c.addOutlineEntry(title,id,0)
 rect(0,0,W,H,ivory);rect(0,0,W,36,ink)
 txt(23,23,'ANGERS LOIRE CARTE      /      LE MAIL      2.9.0',9,'b',mint)
 txt(476,23,'SOMMAIRE     •     %02d / 34'%num,9,'b',white,'r')
 link('sommaire',320,0,180,36)
def foot():
 txt(23,835,'© contributeurs OpenStreetMap   ·   IGN   ·   Panoramax   ·   Angers Loire Carte',8,'s',muted)
 c.showPage()
def version(y,label,new=False):
 rect(24,y,452,23,teal if new else ink)
 txt(35,y+16,label,9,'b',white)
 txt(465,y+16,'LE MAIL   2.9.0' if new else 'LES ARDOISIÈRES   2.8.0',9,'s',mint,'r')
def duo(key,top,h):
 for j,group in enumerate(['avant','apres']):
  y=top+j*(h+33)
  version(y,'APRÈS' if j else 'AVANT',j)
  path=base/group/key

  pic(path,24,y+23,452,h)
def titre(t):
 txt(24,73,t,min(24,448/fm.stringWidth(t,'h',1)),'h')
def lien(y,label,path):
 txt(24,y,label,11,'b',teal)
 url(S+'blob/v2.9.0/docs/mail/'+path,22,y-14,fm.stringWidth(label,'b',11)+10,20)
page('couverture','Le Mail',1)
rect(0,36,W,138,ink)
txt(26,79,'Le Mail',34,'h',white)
txt(26,115,'Les façades et les rues en 3D',23,'b',sand)
txt(26,147,'29 COMMUNES    /    31 COMPARAISONS AVANT ET APRÈS',10,'b',mint)
pic(base/'apres/49007-jour.jpg',0,174,500,295)
txt(24,490,'Rue du Mail à Angers, caméra à hauteur de piéton.',10,'s',muted)
txt(24,537,'Ce que montrent les photos',18,'h')
para(24,564,f"Parmi les {tot('total')} emprises examinées, {tot('observes')} ont au moins un relevé de couleur lié au bâtiment ou à l’un de ses murs. Les 50 styles enrichis à partir de photos servent à détailler d’autres façades par analogie.",452,12,'r',ink,18)
txt(24,664,'Ce que montrent les contrôles',18,'h')
para(24,692,f"Sur 47 vues 3D, {nb} noms touchaient le bâti avant correction, {mb} après. La carte affiche moins de noms. Les textes entièrement dégagés passent de {ns-nb} à {ms-mb} sur ces mêmes vues.",452,12,'r',ink,18)
rect(24,772,452,37,teal,7);txt(40,796,'Choisir une commune',13,'b',white);txt(462,796,'02',13,'b',mint,'r');link('sommaire',24,772,452,37)
foot()
page('sommaire','Sommaire',2)
titre('Les 29 promenades')
txt(24,95,'Touchez une ligne pour ouvrir le comparatif de la rue.',11,'s',muted)
for i,(titreLien,key) in enumerate([('Photos et mesures','methode'),('Noms des rues','noms'),('Rue du Mail','detail')]):
 x=24+i*153;rect(x,111,145,28,teal,5);txt(x+72,129,titreLien,10,'b',white,'c');link(key,x,111,145,28)
for i,k in enumerate(keys):
 y=167+i*21.6
 if i%2==0:rect(21,y-14,458,21.6,'#e1ede7',3)
 txt(29,y,'%02d'%(i+6),9,'b',teal)
 txt(54,y,vues[k]['commune'],9.6,'b')
 txt(470,y,vues[k]['rue'],9.1,'r',muted,'r')
 assert 54+fm.stringWidth(vues[k]['commune'],'b',9.6)<460-fm.stringWidth(vues[k]['rue'],'r',9.1)
 link(k,21,y-14,458,21.6)
foot()
page('methode','Photos et mesures',3)
titre('Du cliché à la façade')
intro=f"{fmt(images)} panoramas de rue ont été analysés automatiquement. Pour conserver un pan de façade, deux prises espacées d’au moins 2,60 m doivent présenter des couleurs proches."
para(24,105,intro,452,12,'s',teal,18)
sections=[
('01    Localiser les murs',f"Le calcul confronte les axes des prises Panoramax aux contours des bâtiments IGN. Il limite les visées à 5,2–26 m de la façade. Trois rayons doivent atteindre le mur sans traverser un autre bâtiment. La comparaison rejette les zones trop sombres ou trop claires et les écarts de couleur marqués. {tot('pans')} pans ont satisfait ces critères sur {tot('bi_vues')} emprises."),
('02    Distinguer estimation et observation',f"Les prélèvements sur des zones choisies à la main apportent 181 mesures sur {tot('prises')} emprises. Certaines ont aussi un relevé automatique. Après dédoublonnage, le total atteint {tot('observes')} emprises. Les teintes sont atténuées pour garder le style illustré. Les vitrages, ombres et arbres peuvent fausser le relevé."),
('03    Appliquer les modèles',f"Les 182 vues de référence éclairent les choix de menuiserie des 50 styles utilisés sur {tot('kits')} bâtiments et étendus à {tot('complements')} autres. {tot('techniques')} annexes, halles et serres ont des profils distincts. Les {tot('autres')} autres emprises conservent leurs traitements particuliers ou simplifiés. Le modèle respecte les pans mitoyens connus et les façades spécifiques."),
('04    Lire les comparaisons',"Chaque paire utilise le même point de vue du moteur de carte à 1,70 m du sol, avec un ciel de contrôle. Les compteurs décrivent la commune entière. La rue illustrée peut ne contenir aucun mur mesuré. Les captures ne constituent pas une confirmation adresse par adresse.")]
cur=188
for head,blurb in sections:
 txt(24,cur,head,14,'b')
 cur=para(24,cur+22,blurb,452,11,'r',ink,15.7)+25
assert cur<780,cur
lien(782,'Sources et droits des images','photos.md')
lien(805,'Procédure et relevés par commune','README.md')
foot()
page('noms','Noms des rues en 3D',4)
titre('Le nom suit la partie visible de la rue')
txt(24,95,'Saint-Léger-de-Linières   /   Rues du Lavoir et des Rochettes',11,'s',muted)
duo('place.png',110,275)
para(24,737,f"Sur {ns} noms affichés, {nb} recouvraient du bâti. Après correction, {ms} noms s’affichent, dont {mb} sur le bâti. Sur 14 des 47 vues, la carte n’affiche plus aucun nom de rue faute de place. Les deux plans 2D témoins sont inchangés.",452,10.8,'r',ink,15)
lien(807,'Voir les 47 cadrages et la méthode de contrôle','libelles.md')
foot()
page('detail','Rue du Mail en détail',5)
titre('Les deux côtés de la rue du Mail')
txt(24,95,'Angers    /    Huit pans sur sept emprises',11,'s',muted)
duo('49007-jour.jpg',110,267)
para(24,718,"Sur les côtés pairs et impairs, les ouvertures n’ont pas le même rythme. Les arcs surbaissés, le balcon filant et la couleur des boiseries reprennent les observations de rue. Les longueurs proviennent des contours et les hauteurs sont estimées. Les arcades sont une interprétation illustrée.",452,11,'r',ink,16)
lien(806,'Consulter les photographies de référence et les limites','travees.md')
foot()
for i,k in enumerate(keys):
 v=vues[k];row=data[k];r=chap[v['commune']]
 page(k,v['commune'],i+6)
 titre(v['commune'])
 txt(24,95,v['rue'],12,'s',muted)
 txt(475,95,'INSEE    '+k,9,'b',teal,'r')
 duo(k+'-jour.jpg',109,267)
 txt(24,716,'DANS LA COMMUNE',9,'b',teal)
 txt(476,716,'PHOTOS ET SOURCES',9,'b',teal,'r')
 url(S+'blob/v2.9.0/docs/mail/prises.csv',340,701,138,20)
 txt(24,741,f"{fmt(row['observes'])} sur {fmt(row['total'])} emprises avec un relevé photo",15,'b')
 txt(24,762,f"{fmt(row['kits']+row['complements'])} modèles de façade par style    •    {fmt(row['techniques'])} façades techniques",10,'s',muted)
 txt(24,789,"Test séparé en survol 3D",10.8,'b')
 def etat(per):
  n=int(r['noms_'+per]);m=int(r['superposes_'+per])
  if not n:return 'aucun nom affiché'
  return f"{n} nom"+('s' if n>1 else '')+f", {m} chevauchement"+('s' if m>1 else '')
 txt(24,806,'Avant, '+etat('avant')+'     /     Après, '+etat('apres'),10,'s',muted)
 foot()
c.save()
print(out,Path(out).stat().st_size)
