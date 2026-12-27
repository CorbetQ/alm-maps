"""Assemble le catalogue et les index de recherche utilisables sans réseau."""
from pathlib import Path
from collections import Counter, defaultdict
from urllib.parse import urlparse
import argparse, csv, gzip, hashlib, io, json, math, re, struct, unicodedata

parser=argparse.ArgumentParser()
parser.add_argument('dist',type=Path)
parser.add_argument('--public',action='store_true',help='Métadonnées publiques, sans images de visites')
parser.add_argument('cache',type=Path)
parser.add_argument('ban',type=Path)
parser.add_argument('--acces',type=Path,help='CSV Acceslibre public ou extrait local JSON')
parser.add_argument('--registre',type=Path)
parser.add_argument('--sortie',type=Path,default=Path('app/src/main/assets/lieux.bin'))
args=parser.parse_args()
def load(n):
 if args.public and n!='territoire':return [] if n in ('visites','places','rues') else {}
 return json.loads((args.dist/'data'/f'{n}.json').read_text())
cities=load('territoire')['cities']
codes={c['code']:c['name'] for c in cities}
tours=load('visites')
classic={p['id']:p for p in load('places')}
access=load('enrichissement')
credits=load('credits')
osm={k:(la,lo,c,t) for k,la,lo,c,t in map(json.loads,gzip.open(args.cache))}
OSM='© contributeurs OpenStreetMap · ODbL 1.0 · 25/12/2026'
BAN='Base Adresse Nationale · Licence Ouverte 2.0 · 25/12/2026'
TAG='Atlas d’Angers Loire Métropole · V13'
if args.public:
 assert len(codes)==29
 stamp_file=args.cache.with_suffix('.date')
 stamp=stamp_file.read_text().strip() if stamp_file.exists() else ''
 OSM='© contributeurs OpenStreetMap · ODbL 1.0'+(' · '+stamp if stamp else '')
 BAN='Base Adresse Nationale · Licence Ouverte 2.0' if args.ban.is_file() else OSM
 TAG='Contours des communes · geo.api.gouv.fr · Licence Ouverte 2.0'
 # Chaque changement d'identifiant OSM doit être revu avant association.
 for i,oid,cat,display in [
  ('chateau-angers','r6370229','chateau','Château d’Angers'),
  ('jardin-plantes','w31049063','parc','Jardin des plantes'),
  ('beaux-arts','w1559361335','culture','Musée des Beaux-Arts'),
  ('cathedrale','w126915366','patrimoine','Cathédrale Saint-Maurice'),
  ('hotel-ville','w126965416','administration','Hôtel de ville d’Angers'),
  ('terra-botanica','w49602487','loisirs','Terra Botanica'),
  ('galerie-david','w126960360','culture','Galerie David d’Angers'),
  ('grand-theatre','w126922649','culture','Grand Théâtre'),
  ('saint-jean','r20961678','culture','Musée Jean-Lurçat et de la Tapisserie contemporaine'),
  ('museum','w966998878','culture','Muséum des Sciences naturelles'),
  ('pince','n13013715507','culture','Musée Pincé'),
  ('villeveque','w239690081','culture','Musée-château de Villevêque'),
  ('jardin-mail','w30627341','parc','Jardin du Mail'),
  ('balzac','w49600604','parc','Parc Balzac'),
  ('arboretum','w31053155','parc','Arboretum Gaston-Allard'),
  ('hutreau','w138604678','parc','Parc du Hutreau'),
  ('lac-maine','r3277565','parc','Lac de Maine'),
  ('ralliement','w1278858341','patrimoine','Place du Ralliement')]:
  if oid not in osm:continue
  lat,lon,town,t=osm[oid]
  if i=='chateau-angers' and 'n2482438741' in osm:
   lat,lon=osm['n2482438741'][:2]
  u="https://www.openstreetmap.org/"+{'n':'node','w':'way','r':'relation'}[oid[0]]+'/'+oid[1:]
  tours.append(dict(id=i,cat=cat,name=display,lat=lat,lon=lon,town=town,info='',source=u,note=t.get('description:fr','')))
  if i in ('beaux-arts','saint-jean','galerie-david','museum','villeveque','pince'):
   classic[i]={'url':'https://musees.angers.fr/infos-pratiques/horaires/index.html'}
def norm(x):
 x=unicodedata.normalize('NFKD',x.lower().replace('œ','oe').replace('æ','ae'))
 return ' '.join(re.findall('[a-z0-9]+',''.join(c for c in x if not unicodedata.combining(c))))
def website(v):
 url=v.split(';')[0].strip()
 if url.startswith('www.'):url='https://'+url
 try:p=urlparse(url)
 except ValueError:return ''
 if p.scheme not in ('http','https') or not p.hostname or p.username or re.search(r'[\s\\]',url):return ''
 return url
day=dict(zip('Mo Tu We Th Fr Sa Su PH SH Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec off closed sunrise sunset'.split(),
             ['lun.','mar.','mer.','jeu.','ven.','sam.','dim.','jours fériés','vacances scolaires','janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.','fermé','fermé','lever du soleil','coucher du soleil']))
def hours(t):
 if t=='24/7':return 'Tous les jours, 24 h sur 24'
 return re.sub(r'\b('+'|'.join(day)+r')\b',lambda m:day[m[0]],re.sub(r';\s*','\n',t.strip('"'))).replace('[-1]',' (dernier)')
def price(t):
 if t.get('charge'):return t['charge'].replace('EUR','€').replace('/hour',' par heure')+' · à confirmer'
 return {'yes':'Payant · tarif à confirmer','no':'Gratuit selon OpenStreetMap'}.get(t.get('fee'),'')
def official(i,h,p,u):
 source=''
 if i in ('jardin-plantes','arboretum','hutreau','jardin-mail','balzac','lac-maine'):
  source='Ville d’Angers'
  if i in ('jardin-plantes','arboretum','hutreau'):
   h='Du 1er janv. au 15 févr. · 8 h – 18 h\nDu 16 févr. au 31 mars · 8 h – 19 h\nAvril · 8 h – 19 h 30\nDu 1er mai au 15 sept. · 7 h 30 – 20 h\nDu 16 au 30 sept. · 8 h – 19 h 30\nDu 1er oct. au dernier week-end d’oct. · 8 h – 19 h\nJusqu’au 31 déc. · 8 h – 18 h\nFermeture possible par vent fort.'
  if i in ('jardin-mail','balzac'):p='Accès libre'
  if i=='lac-maine':p='Accès libre à certaines activités, dont les quatre courts de tennis au nord du parc.'
 if i in ('beaux-arts','saint-jean','galerie-david','museum','villeveque','pince'):
  source='Musées d’Angers'
  cost=6 if i in ('beaux-arts','saint-jean') else 4
  p=f'Entrée {cost} € · demi-tarif {cost//2} € sous conditions.\nGratuit avant 26 ans et pour tous de 17 h à 18 h les jours d’ouverture.'
  h='Du mardi au dimanche · 10 h – 18 h'
  if i=='pince':h='Samedi et dimanche · 10 h – 18 h. Du mardi au dimanche pendant certaines vacances scolaires.'
  h+='\nDernier billet à 17 h 45. Fermé les 1er janvier, 1er mai, 1er et 11 novembre et 25 décembre. Fermeture à 16 h les 24 et 31 décembre 2026.'
  if i=='villeveque':h='Fermeture temporaire annoncée le 27 décembre 2026. Vérifier la réouverture avant de venir.'
 if i=='chateau-angers':
  source='Centre des monuments nationaux'
  u='https://www.chateau-angers.fr/visiter/informations-pratiques'
  h='Du 2 mai au 4 septembre · 10 h – 18 h 30\nDu 5 septembre au 30 avril · 10 h – 17 h 30\nDernier accès 45 min avant la fermeture. Fermé les 1er janvier, 1er mai, 25 décembre et les 4 et 18 janvier 2027. Fermeture à 16 h 30 les 24 et 31 décembre. En vigilance rouge canicule · 8 h – 14 h.'
  p='Individuel 2026 · 14 € du 2 mai au 4 septembre, 11 € du 5 septembre au 30 avril. Gratuités sous conditions. Vérifier les prix 2027.'
 if i=='terra-botanica':
  source='Terra Botanica'
  u='https://www.terrabotanica.fr/tarifs-du-parc/'
  h='Saison du 27 mars au 7 novembre 2027 selon le calendrier du parc. Horaires variables.'
  p='Billet daté 1 jour 2027, hors journée végétale. À 7 jours ou plus · 21 € adulte, 17,50 € de 3 à 17 ans. À 6 jours ou moins · 22 € et 18 €. Gratuit avant 3 ans.'
 return h,p,u,source
rest,bar,shop,park,culture,heritage,sport,transit,health,service,lodging,address='Restaurants Cafés Commerces Parcs Culture Patrimoine Loisirs Transports Santé Services Hébergement Adresses'.split()
groups=dict(chateau=heritage,gare=transit,tram=transit,administration=service,patrimoine=heritage,culture=culture,parc=park,loisirs=sport,industrie=service,bureau=service,atypique=heritage,campus=service,sante=health,quartier=address)
kinds={}
def kinds_for(k,cat,pairs):
 for pair in pairs.split('|'):
  code,kind=pair.split('=',1)
  kinds[(k,code)]=(cat,kind)
kinds_for('amenity',rest,'restaurant=Restaurant|fast_food=Restauration rapide|food_court=Espace de restauration|ice_cream=Glacier')
kinds_for('amenity',bar,'cafe=Café|pub=Pub|bar=Bar|biergarten=Bar de plein air')
kinds_for('amenity',health,'pharmacy=Pharmacie|dentist=Dentiste|clinic=Clinique|hospital=Hôpital|doctors=Cabinet médical|veterinary=Vétérinaire|social_facility=Établissement social|nursing_home=Maison de retraite')
kinds_for('amenity',culture,'theatre=Théâtre|arts_centre=Centre culturel|cinema=Cinéma|library=Bibliothèque|public_bookcase=Boîte à livres|music_school=École de musique|events_venue=Salle événementielle')
kinds_for('amenity',service,'townhall=Mairie|university=Université|college=Établissement d’enseignement|kindergarten=École maternelle|school=École|childcare=Crèche|community_centre=Maison de quartier|police=Police|fire_station=Caserne des pompiers|courthouse=Palais de justice|bank=Banque|atm=Distributeur de billets|post_office=Bureau de poste|toilets=Toilettes|drinking_water=Eau potable|social_centre=Centre social|parcel_locker=Consigne à colis|driving_school=Auto-école')
kinds_for('amenity',transit,'bus_station=Gare routière|taxi=Taxi|bicycle_rental=Location de vélos|bicycle_repair_station=Réparation vélo|fuel=Station-service|charging_station=Borne de recharge|car_sharing=Autopartage|car_rental=Location de voiture|parking=Parking|ferry_terminal=Embarcadère')
kinds_for('amenity',heritage,'place_of_worship=Lieu de culte|grave_yard=Cimetière')
kinds_for('amenity',shop,'marketplace=Marché')
kinds_for('tourism',lodging,'hotel=Hôtel|guest_house=Chambre d’hôtes|hostel=Auberge|motel=Motel|camp_site=Camping|caravan_site=Aire de camping-cars|apartment=Location saisonnière')
kinds_for('tourism',culture,'museum=Musée|gallery=Galerie d’art|artwork=Œuvre d’art')
kinds_for('tourism',sport,'attraction=Site touristique|theme_park=Parc de loisirs|viewpoint=Point de vue|picnic_site=Aire de pique-nique')
kinds_for('leisure',park,'park=Parc|garden=Jardin|nature_reserve=Réserve naturelle|dog_park=Parc canin')
kinds_for('leisure',sport,'playground=Aire de jeux|stadium=Stade|pitch=Terrain de sport|sports_centre=Centre sportif|sports_hall=Salle de sport|fitness_centre=Salle de fitness|horse_riding=Équitation|escape_game=Jeu d’évasion|bowling_alley=Bowling|golf_course=Golf|marina=Port de plaisance|swimming_pool=Piscine')
kinds_for('shop',shop,'bakery=Boulangerie|pastry=Pâtisserie|supermarket=Supermarché|convenience=Épicerie|clothes=Vêtements|hairdresser=Coiffeur|car=Concessionnaire|car_repair=Garage automobile|beauty=Institut de beauté|optician=Opticien|alcohol=Caviste|jewelry=Bijouterie|florist=Fleuriste|laundry=Laverie|tobacco=Bureau de tabac|butcher=Boucherie|interior_decoration=Décoration|shoes=Chaussures|books=Librairie|cosmetics=Cosmétiques|furniture=Meubles|doityourself=Bricolage|chocolate=Chocolaterie|bicycle=Magasin de vélos|mall=Centre commercial|greengrocer=Fruits et légumes|electronics=Électronique|sports=Articles de sport|deli=Épicerie fine|seafood=Poissonnerie|cheese=Fromagerie|tea=Thé|newsagent=Presse|confectionery=Confiserie|farm=Vente à la ferme|travel_agency=Agence de voyages|garden_centre=Jardinerie|department_store=Grand magasin|organic=Produits bio|mobile_phone=Téléphonie|dry_cleaning=Pressing|tattoo=Tatoueur')
kinds_for('healthcare',health,'doctor=Médecin|laboratory=Laboratoire d’analyses|physiotherapist=Kinésithérapeute|podiatrist=Podologue|speech_therapist=Orthophoniste|psychotherapist=Psychothérapeute|dentist=Dentiste|clinic=Clinique|pharmacy=Pharmacie|hospital=Hôpital|nurse=Cabinet infirmier')
kinds_for('office',service,'estate_agent=Agence immobilière|employment_agency=Agence pour l’emploi|insurance=Assurance|notary=Notaire|lawyer=Avocat|association=Association|government=Administration|coworking=Espace de travail partagé')
kinds_for('highway',transit,'bus_stop=Arrêt de bus')
if args.public:kinds_for('railway',transit,'tram_stop=Tram|halt=Gare|station=Gare')
kinds_for('historic',heritage,'castle=Château|memorial=Mémorial|ruins=Ruines|manor=Manoir|monastery=Monastère')
kinds_for('natural',park,'wood=Bois|beach=Plage|water=Plan d’eau')
kinds_for('place',address,'village=Village|neighbourhood=Quartier|quarter=Quartier|hamlet=Hameau|square=Place')
default={'craft':(shop,'Artisan'),'office':(service,'Bureau'),'shop':(shop,'Commerce'),'healthcare':(health,'Établissement de santé'),'historic':(heritage,'Patrimoine')}
def classify(t):
 for k in ('amenity','highway','railway','tourism','healthcare','shop','leisure','historic','office','craft','natural','place'):
  val=t.get(k,'').split(';')[0]
  if not val or val in ('vacant','no','disused','abandoned','construction'):continue
  if (k,val) in kinds:return kinds[k,val]
  if k in default:return default[k]
 return None,None

cuisine={'french':'française','burger':'burger','pizza':'pizza','italian':'italienne','asian':'asiatique','japanese':'japonaise','chinese':'chinoise','kebab':'kebab','indian':'indienne','sushi':'sushi','sandwich':'sandwich','regional':'régionale','thai':'thaïlandaise','vietnamese':'vietnamienne','crepe':'crêperie','vegetarian':'végétarienne','vegan':'végétalienne','mexican':'mexicaine','seafood':'fruits de mer','coffee_shop':'café','lebanese':'libanaise','african':'africaine','chicken':'poulet','fish':'poisson','ice_cream':'glace','mediterranean':'méditerranéenne'}
catkeys={rest:'restaurant manger resto déjeuner dîner',bar:'café bar boire verre',shop:'commerce magasin boutique',park:'parc nature jardin promenade',culture:'culture sortie',heritage:'patrimoine monument',sport:'loisir sport',transit:'transport mobilité',health:'santé soin',service:'service',lodging:'hébergement dormir',address:'adresse'}
extras={'Arrêt de bus':'irigo','Eau potable':'fontaine gourde boire','Toilettes':'wc sanitaires','Parking':'stationnement garer','Borne de recharge':'voiture électrique','Boulangerie':'pain viennoiserie','Aire de jeux':'enfant parc jeux','Station-service':'essence gazole carburant','Pharmacie':'médicaments','Mairie':'hôtel de ville','Bibliothèque':'livres médiathèque','Réparation vélo':'bicyclette','Distributeur de billets':'dab argent','Supermarché':'courses alimentation','Marché':'courses alimentation','Épicerie':'courses alimentation'}
def shortid(u):
 m=re.search(r'openstreetmap\.org/(node|way|relation)/(\d+)',u)
 return m[1][0]+m[2] if m else ''
def contact(t):
 p=t.get('contact:phone') or t.get('phone','')
 p=p.split(';')[0].strip()
 return p if re.fullmatch(r'[\d+ ().-]{4,24}',p) else ''
def combine(*parts): return ' · '.join(str(v) for v in parts if v)
def wheels(t):
 return {'yes':'Accès en fauteuil signalé','limited':'Accès en fauteuil partiel','no':'Accès en fauteuil signalé impossible','designated':'Accès prévu en fauteuil'}.get(t.get('wheelchair'),'')
def postal(t,town):
 street=t.get('addr:street') or t.get('addr:place','')
 number=t.get('addr:housenumber','') if street else ''
 return combine((number+' '+street).strip(),(t.get('addr:postcode','')+' '+town).strip())
records=[]
def record(id,lat,lon,name,cat,addr,opening='',fee='',info='',url='',phone='',photo='',visit='',source=OSM,aliases=''):
 assert name and (not photo or (args.dist/photo).is_file()),(id,photo)
 assert 47.25<lat<47.75 and -.95<lon<-.15
 records.append((id,round(lat*1e7),round(lon*1e7),name,cat,addr,opening,fee,info,website(url),phone,photo,visit,source,norm(name),norm(addr),norm(aliases+' '+catkeys[cat]+' '+cat)))
used={'n7784418043'} # second repère du château, ancien tarif contredit par le gestionnaire
def dist2(y,x,la,lo):return ((y-la)*111200)**2+((x-lo)*75200)**2
# Les déclarations d'accessibilité sont rattachées au lieu, jamais à son centroïde.
acc_idx=defaultdict(list)
if args.acces:
 csv.field_size_limit(32*1024*1024)
 if args.acces.suffix=='.json':
  entries=json.loads(args.acces.read_text())
 else: entries=csv.DictReader(args.acces.open(encoding='utf-8-sig',errors='replace',newline=''))
 for d in entries:
  if d.get('code_insee') not in codes:continue
  if not d.get('latitude') or not d.get('longitude'):continue
  try:float(d['latitude']),float(d['longitude'])
  except (TypeError,ValueError):continue
  if d.get('name') and d.get('id'):acc_idx[norm(d['name']),norm(codes[d['code_insee']])].append(d)
matched_access=[]
def access_text(oid,tag,town,y,x):
 name=norm(tag.get('name',''))
 if len(name)<3 or name in ('pharmacie','boulangerie','mairie','bar','tabac','toilettes','parking','wc','restaurant'):return None
 options=[]
 for d in acc_idx[name,norm(town)]:
  metres=math.sqrt(dist2(y,x,float(d['latitude']),float(d['longitude'])))
  if metres>40:continue
  kind=tag.get('amenity') or tag.get('shop')
  if kind=='biergarten' or (kind,d.get('activite')) in {
   ('events_venue','Hôtel'),('cafe','Librairie'),('wine','Boucherie / commerce de viande'),
   ('jewelry','Vêtements'),('outdoor','Décoration Design'),('convenience','Boucherie / commerce de viande')
  }:continue
  if tag.get('addr:street') and d.get('voie') and norm(tag['addr:street'])!=norm(d['voie']):continue
  if tag.get('addr:housenumber') and d.get('numero') and norm(tag['addr:housenumber'])!=norm(d['numero']):continue
  if tag.get('wheelchair')=='yes' and d.get('entree_pmr')=='False':continue
  if tag.get('wheelchair')=='no' and d.get('entree_pmr')=='True':continue
  options.append((d,metres))
 if len(options)!=1:return None
 d,metres=options[0]
 if any(item[1]==d['id'] for item in matched_access):return None
 if d.get('entree_marches') not in ('','0',None) and d.get('entree_plain_pied')=='True':return None
 claims=[]
 def yes(k,msg):
  if d.get(k)=='True':claims.append(msg)
 yes('entree_plain_pied','entrée de plain-pied')
 if d.get('entree_plain_pied')=='False':claims.append('entrée avec dénivelé')
 if d.get('entree_marches','').isdigit() and 0<int(d['entree_marches'])<100:
  claims.append(d['entree_marches']+(' marche' if d['entree_marches']=='1' else ' marches'))
 if d.get('entree_marches_rampe') in ('fixe','amovible'):claims.append('rampe '+d['entree_marches_rampe'])
 if d.get('entree_largeur_mini','').isdigit() and 50<=int(d['entree_largeur_mini'])<=260:
  claims.append('largeur minimale déclarée de '+d['entree_largeur_mini']+' cm')
 yes('entree_aide_humaine','aide humaine')
 yes('entree_balise_sonore','balise sonore')
 yes('accueil_audiodescription_presence','audiodescription')
 yes('accueil_equipements_malentendants_presence','équipements pour personnes malentendantes')
 yes('accueil_cheminement_plain_pied','trajet de plain-pied vers l’accueil')
 yes('stationnement_pmr','stationnement PMR')
 yes('sanitaires_adaptes','sanitaires adaptés')
 if d.get('sanitaires_adaptes')=='False' and d.get('sanitaires_presence')=='True':claims.append('sanitaires non adaptés')
 if not claims:return None
 aliases=[]
 if d.get('entree_plain_pied')=='True':aliases.append('plain pied')
 if d.get('sanitaires_adaptes')=='True':aliases.append('sanitaires adaptés')
 if d.get('entree_marches_rampe') in ('fixe','amovible'):aliases.append('rampe')
 for k,m in [('entree_balise_sonore','balise sonore'),('accueil_audiodescription_presence','audiodescription'),('accueil_equipements_malentendants_presence','malentendant'),('stationnement_pmr','stationnement pmr')]:
  if d.get(k)=='True':aliases.append(m)
 matched_access.append((oid,d['id'],d.get('web_url',''),round(metres,1),tag['name']))
 return 'Acceslibre signale '+', '.join(claims)+'.',' '.join(aliases),d


nearby=defaultdict(list)
for v in tours:
 i=v['id']
 p=classic.get(i,{})
 a=access.get(i,{})
 cr=credits.get(i,{})
 obj=shortid(a.get('objectUrl','')) or shortid(v.get('source',''))
 t=osm.get(obj,(0,0,'',{}))[-1]
 used.add(obj)
 cat=groups[v['cat']]
 name=p.get('name') or v['name']
 info=p.get('description') or v.get('note','')
 if i=='gare':cat=transit
 if v['cat']=='tram':
  info=combine('Arrêt de tramway',v['info'])+'\n'+info
  name='Tram · '+name
 if a.get('access'):info+='\n\n'+a['access']
 if wheels(t):info+='\n'+wheels(t)+' selon OpenStreetMap.'
 lat=a.get('lat') or p.get('lat') or v['lat']
 lon=a.get('lon') or p.get('lon') or v['lon']
 addr=combine(p.get('address'),v['town']) if p.get('address') else postal(t,v['town'])
 photo='images/'+cr['file'] if cr else 'apercus/'+i+'.webp'
 credit=combine('Photo '+cr['author'],cr['license']) if cr else 'Vue illustrée'
 link=p.get('url') or t.get('website') or t.get('contact:website') or v['source']
 h,fee,link,ref=official(i,hours(t.get('opening_hours','')),price(t),link)
 src=combine(TAG,OSM if t else '', 'Acceslibre · 26/12/2026' if 'acceslibre' in a.get('url','') else '',ref+' · 27/12/2026' if ref else '',credit)
 extra=' '.join((v['name'],t.get('name',''),v.get('info',''),v['cat'],v.get('rd',''),{'gare':'sncf train','tram':'tramway irigo station','administration':'service public'}.get(v['cat'],'')))
 if i=='gare':extra+=' gare sncf angers saint laud train tgv ter'
 if t.get('wheelchair')=='yes':extra+=' pmr fauteuil'
 if t.get('tourism')=='museum' or i in ('beaux-arts','saint-jean','galerie-david','museum','villeveque','pince'):extra+=' musée'
 if 'plain-pied' in info:extra+=' plain pied'
 if 'rampe' in info:extra+=' rampe'
 if 'sanitaires adaptés' in info:extra+=' sanitaires adaptés'
 if args.public:
  photo=''
  src=combine(OSM,ref+' · 27/12/2026' if ref else '')
 record('v:'+i,lat,lon,name,cat,addr,h,fee,info,link,contact(t),photo,'' if args.public else 'visite-'+i,src,extra)
 for key in (name,v['name'],t.get('name')):
  if key:nearby[norm(key)].append((v['lat'],v['lon'],cat))
for i,(y,x,town,t) in osm.items():
 if i in used or t.get('access') in ('no','private','military'):continue
 cat,kind=classify(t)
 if not cat:continue
 n=t.get('name:fr') or t.get('name') or t.get('brand','')
 if t.get('amenity')=='parking' and t.get('access') in ('customers','permit'):continue
 if not n:
  if kind not in ('Toilettes','Eau potable','Borne de recharge','Aire de jeux','Réparation vélo','Point de vue','Aire de pique-nique','Distributeur de billets','Location de vélos','Station-service','Pharmacie','Taxi','Boîte à livres') and not (kind=='Parking' and t.get('charge')):continue
  n=kind
 if not norm(n) or len(n)>142:continue
 if any(dist2(y,x,a,b)<80**2 and cat==c for a,b,c in nearby[norm(n)]):continue
 if kind=='Arrêt de bus': n='Bus · '+n
 if kind=='Tram':n='Tram · '+n
 if kind=='Gare' and not norm(n).startswith('gare'):n='Gare de '+n
 if n!=kind:
  if any(dist2(y,x,a,b)<12**2 and cat==c for a,b,c in nearby[norm(n)]):continue
  nearby[norm(n)].append((y,x,cat))
 cuisineText=', '.join(cuisine[q] for q in t.get('cuisine','').split(';') if q in cuisine)
 desc=combine(kind if n!=kind else '',cuisineText,wheels(t))
 if t.get('access')=='customers':desc=combine(desc,'Réservé aux clients')
 if t.get('access')=='permissive':desc=combine(desc,'Accès toléré')
 if t.get('description:fr'): desc+='\n'+t['description:fr']
 extra=' '.join([kind,extras.get(kind,''),cuisineText,t.get('cuisine',''),t.get('brand',''),t.get('short_name',''),t.get('alt_name',''),t.get('official_name',''),t.get('name','') if t.get('name')!=n else '','fauteuil pmr' if t.get('wheelchair')=='yes' else ''])
 if kind=='Gare':extra+=' train sncf ter tgv'
 if kind=='Tram':extra+=' station irigo tramway'
 src=OSM
 addr=postal(t,town)
 acc=None if cat in (transit,address) else access_text(i,t,town,y,x)
 if acc:
  acc_info,acc_terms,d=acc
  src=combine(src,'Acceslibre · Licence Ouverte 2.0'+('' if args.public else ' · 26/12/2026'))
  extra+=' '+acc_terms
  desc=(desc+'\n\n'+acc_info).strip()
  if not t.get('addr:street') and not t.get('addr:place') and d.get('voie'):
   addr=combine(((d.get('numero') or '')+' '+d['voie']).strip(),((d.get('postal_code') or '')+' '+town).strip())
 record('o:'+i,y,x,n,cat,addr,hours(t.get('opening_hours','')),price(t),desc,t.get('website') or t.get('contact:website',''),contact(t),source=src,aliases=extra)
for c in cities: record('c:'+c['code'],*c['center'][::-1],c['name'],address,'Centre de la commune',source=TAG)
poi_count=len(records)
# On conserve les repères numérotés sous forme de coordonnées et d'entiers.
roads=defaultdict(list)
def osm_numbers():
 seen=set()
 for _,(y,x,town,t) in osm.items():
  road=t.get('addr:street') or t.get('addr:place')
  match=re.fullmatch(r'([0-9]{1,4})\s*(bis|ter|qua|qui|[a-z])?',t.get('addr:housenumber','').lower())
  if not road or not match:continue
  no=int(match[1])
  suffix=match[2] or ''
  key='osm_'+hashlib.sha256((norm(road)+'|'+town).encode()).hexdigest()[:16]
  if (key,no,suffix) in seen:continue
  seen.add((key,no,suffix))
  roads[key].append((no,suffix,round(y*1e7),round(x*1e7),road,town,'',t.get('addr:postcode','')))
if args.public and not args.ban.is_file():osm_numbers()
else:
 with gzip.open(args.ban,'rt',encoding='utf-8-sig') as f:
  for r in csv.DictReader(f,delimiter=';'):
   if r['code_insee'] not in codes:continue
   if not r.get('numero','').isdigit() or not r.get('nom_voie'):continue
   if len(r['id'].split('_',2))<3:continue
   k1,k2,n=r['id'].split('_',2)
   suffix=r.get('rep') or ''
   if n!=r['numero'].zfill(5)+('_'+suffix if suffix else ''):continue
   try:y,x=float(r['lat']),float(r['lon'])
   except (ValueError,TypeError):continue
   if not (47.25<y<47.75 and -.95<x<-.15):continue
   roads[k1+'_'+k2].append((int(r['numero']),suffix,round(1e7*y),round(1e7*x),r['nom_voie'],r['nom_commune'],r.get('nom_ancienne_commune',''),r.get('code_postal','')))
ruemap={(norm(n),cities[ti]['name']):(lat,lon,n) for n,ti,lon,lat in load('rues')}
if args.public:
 for _,(y,x,town,t) in osm.items():
  if t.get('name') and t.get('highway') in ('primary','secondary','tertiary','residential','service','pedestrian','unclassified','living_street','track'):
   ruemap.setdefault((norm(t['name']),town),(y,x,t['name']))
numbers=[]
ban_exception=0
for id,segment in sorted(roads.items()):
 segment.sort()
 n,s,y,x,name,town,old,code=segment[len(segment)//2]
 lat,lon,_=ruemap.pop((norm(name),town),(y*1e-7,x*1e-7,name))
 descriptor=combine(old if old!=town else '',town)
 if len({r[5:7] for r in segment})>1:
  ban_exception+=1
  descriptor=town
 alias=' '.join(sorted(set(t for num,su,latx,lonx,road,city,anc,cp in segment for t in (road,anc,cp) if t and t!=name)))
 record('s:'+id,lat,lon,name,address,descriptor,info='Point de repère de la voie. Saisissez un numéro pour préciser votre destination.',source=combine(BAN,OSM) if BAN!=OSM else OSM,aliases=alias)
 numbers.append([(n,s,y,x,combine(old if old!=city else '',cp+' '+city)) for n,s,y,x,road,city,old,cp in segment])
for (n,town),(lat,lon,title) in sorted(ruemap.items()):
 # Les voies absentes de la BAN restent disponibles sous le libellé de la carte.
 if not n:continue
 key=hashlib.sha256((n+'|'+town).encode()).hexdigest()[:16]
 record('r:'+key,lat,lon,title,address,town,info='Point de repère de la voie.',source=OSM)
# Table de chaînes partagée, UTF-8 standard, valeurs numériques en big-endian.
strings={'':0}
body=io.BytesIO()
def ref(t):return strings.setdefault(t,len(strings))
for row in records:
 id,y,x,*txt=row
 body.write(struct.pack('>17i',ref(id),y,x,*map(ref,txt)))
for group in numbers:
 body.write(struct.pack('>i',len(group)))
 for n,s,y,x,area in group:body.write(struct.pack('>5i',n,ref(s),y,x,ref(area)))
assert len(set(row[0] for row in records))==len(records)
with args.sortie.open('wb') as f:
 f.write(b'ALC3'+struct.pack('>5i',len(strings),len(records),poi_count,len(numbers),sum(map(len,numbers))))
 for t in strings:
  b=t.encode('utf-8')
  f.write(struct.pack('>H',len(b))+b)
 f.write(body.getbuffer())
print('Fiches',len(records),'voies numérotées',len(numbers),'adresses',sum(map(len,numbers)),'communes déléguées multiples',ban_exception)
print(Counter(r[4] for r in records))
print('Horaires, tarif ou indication, liens, téléphones, illustrations ou photos, visites',*(sum(bool(r[i]) for r in records) for i in [6,7,9,10,11,12]))
print('Fichier',args.sortie,args.sortie.stat().st_size)


assert len(set(d[1] for d in matched_access))==len(matched_access)
print('Acceslibre, rapprochements uniques avec des POI',len(matched_access))
print('Précisions',[(s,sum(s in row[8] for row in records)) for s in ('plain-pied','rampe','balise sonore','sanitaires adaptés','stationnement PMR','audiodescription')])
if args.registre:
 with args.registre.open('w',encoding='utf-8',newline='') as f:
  w=csv.writer(f)
  w.writerow(['osm','acceslibre','url','ecart_m','nom'])
  w.writerows(matched_access)
