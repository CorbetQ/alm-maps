"""Contrôles des fenêtres Compose rendues par Captures, sans appareil ni service TalkBack."""
import math,csv,re,json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
screens=root/'verification'
src=root/'app/src/main/java/fr/angersloire/carte'
rows=[]
def test(group, criterion, ok, evidence):
 rows.append([len(rows)+1,group,criterion,"Réussi" if ok else "À corriger",str(evidence)])
def light(rgb):
 z=[(rgb>>i&255)/255 for i in [16,8,0]]
 return sum(f*(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x,f in zip(z,[.2126,.7152,.0722]))
def ratio(a,b):
 x,y=sorted(map(light,[a,b]));return (y+.05)/(x+.05)
for scheme,label in [('regular','courant'),('strong','renforcé')]:
 line=re.search('val '+scheme+r'=Palette\(([^)]+)',(src/'Design.kt').read_text())[1]
 colors=dict(zip(['texte','secondaire','action','fond','sélection','désactivé','alerte'],(int(x,16) for x in line.split(','))))
 colors['blanc']=0xffffff
 for a,b in [('texte','blanc'),('texte','fond'),('secondaire','fond'),('secondaire','blanc'),('action','sélection'),('blanc','action'),('alerte','fond'),('secondaire','désactivé'),('action','blanc'),('texte','sélection')]:
  r=ratio(colors[a],colors[b])
  test('Contraste '+label,a+' sur '+b,r>=4.5,'%.2f pour 1 · seuil 4,5'%r)
def load(n):return json.loads((screens/('ui-'+n+'.json')).read_text())
def match(s,t):return [n for n in load(s) if t in n['name']]
def controls(s):return [n for n in load(s) if n['press']]
pages=['carte','explorer','lieu','trajet','irigo','options','favoris','calques','etapes','lecture','compact','compact-trajet','compact-options','double','double-carte','double-trajet']
reports=['rapports','archives','rapports-double','archives-double']
new=['flotte','suivi','calques-double','flotte-double']
for s in pages+reports+new:
 ns=controls(s)
 fails=[n['name']+' '+str([n['w'],n['h']]) for n in ns if min(n['h'],n['w'])<48 and n['visible']]
 test('Tactile',s+' · cibles visibles de 48 dp',len(ns)>0 and not fails,', '.join(fails) or f"{sum(x['visible'] for x in ns)} contrôles visibles, dimensions de mise en page")
for name in ['carte','explorer','lieu','trajet','options','lecture','double-trajet','compact-options']+reports+new:
 ns=controls(name)
 invalid=[n for n in ns if not n['name'].strip() and not n['edit']]
 test('Lecteur d’écran',name+' · commandes nommées',not invalid and ns,len(ns)-len(invalid))
for screen,title in [('carte','Carte'),('trajet','Trajet'),('favoris','Favoris'),('explorer','Explorer')]:
 ns=[n for n in load(screen) if n['role']=='Tab']
 test('Navigation',title+' · un seul onglet actif',len(ns)==4 and [n['name'] for n in ns if n['selected']]==[title],len(ns))
for s in ['trajet','irigo','compact-trajet','double-trajet']:
 ns=[n for n in controls(s) if n['role']=='RadioButton']
 test('Trajet',s+' · les quatre modes nommés sans troncature',len(ns)==4 and not any(n['overflow'] for n in ns) and sum(n['selected'] for n in ns)==1,[n['name'] for n in ns])
for t in ['Fort contraste','Agrandir le texte','Réduire les animations']:
 a=match('options',t)[0];b=match('lecture',t)[0]
 test('Préférences',t+' · activation via la sémantique',a['switch']=='Off' and b['switch']=='On',a['switch']+' → '+b['switch'])
for s in ['double','compact-options','double-trajet','lecture']+reports+['calques-double','flotte-double']:
 items=[x for x in load(s) if x['visible'] and x['name'] and x['overflow']]
 test('Grossissement',s+' · textes sans ellipse et défilement',any(x['scroll'] for x in load(s)) and not items,[x['name'] for x in items] or 'Défilement vertical disponible')
for t in ['Départ','Arrivée','Inverser le trajet','Calculer le trajet']:
 ns=match('trajet',t)
 test('Trajet','Commande accessible · '+t,any(n['press'] and not n['disabled'] for n in ns),len(ns))
for s in ['explorer','lieu','options','calques','etapes']+reports:
 ns=[n for n in load(s) if n['heading'] and n['name']]
 test('Structure',s+' · titres reconnus',len(ns)>0,len(ns))
test('Erreurs','Calcul désactivé sans départ',match('incomplet','Calculer le trajet')[0]['disabled'],'Départ non défini')
test('Favoris','Action réversible',bool(match('enregistre','Retirer des favoris')),'Ajout par action réelle')
test('Recherche','Champ modifiable',any(n['edit'] for n in load('recherche')),'Champ Compose')
test('Recherche','Annonce du nombre de résultats',any(n['live'] for n in load('recherche')),'Région dynamique')
test('Localisation','Suivi désactivé par défaut',match('options','Suivi GPS')[0]['switch']=='Off','Installation propre')
for s in ('carte','compact','double-carte'):
 top=match(s,'Réglages')[0]; search=match(s,'Rechercher un lieu')[0];layers=match(s,'Couches et commandes')[0]
 bottom=max(top['y']+top['h'], search['y']+search['h'])
 test('Disposition',s+' · recherche séparée des outils',layers['y']>=bottom,'Écart de '+str(layers['y']-bottom)+' dp')
for name,t in [('flotte','Positions Irigo'),('calques','Nuit'),('calques','Météo locale'),('suivi','Arrêter le suivi du tramway')]:
 ns=match(name,t)
 test('Confluences',t,any(n['press'] and not n['disabled'] for n in ns),len(ns))
catalog=json.loads((root/'docs/rapports.json').read_text())
for s in reports:
 archive=s.startswith('archives')
 tab='Atlas' if archive else 'Application'
 ns=controls(s)
 active=[x['name'] for x in ns if x['selected']]
 test('Rapports',s+' · collection active',active==[tab],active)
 for action in ['Télécharger','Ouvrir']:
  labels=[action+' le rapport '+r['nom'] for r in catalog if r['fichier'].startswith('atlas/')==archive]
  chosen=[n for n in ns if any(n['name'].startswith(label) for label in labels)]
  test('Rapports',s+' · '+action+' par titre',len(chosen)==len(labels) and all(min(n['w'],n['h'])>=48 and not n['overflow'] for n in chosen),len(chosen))
with (screens/'accessibilite.csv').open('w',encoding='utf-8-sig') as f:
 w=csv.writer(f);w.writerow(['N°','Famille','Contrôle','Résultat','Mesure ou repère']);w.writerows(rows)
failed=[r for r in rows if r[3]!="Réussi"]
for r in failed:print(r)
print(f"{len(rows)-len(failed)}/{len(rows)} contrôles réussis")
raise SystemExit(bool(failed))
