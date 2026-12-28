# Recherche des extérieurs manquants

Le [carnet de Belle-Beille](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Belle-Beille-2.2.0-carnet.pdf) rassemble les 26 vues avant et après, les orthophotographies IGN et les liens vers les photographies. Cette annexe de 30 pages se télécharge en ligne. Les [mesures sur sept sites remodelés](https://github.com/CorbetQ/alm-maps/tree/main/versions/controles/mesures-2.2.0) comparent les deux versions complètes.

Le [carnet de la version 2.1.0](../../versions/controles/Photographies-2.1.0.md) signalait 26 lieux sans autre référence que la vue du ciel. Cette enquête ajoute **42 images de référence pour 23 lieux**. Sur les trois autres, l’orthophoto et les emprises restent les seules bases de dessin validées ici.

| Couverture | Fiches | Interprétation |
|---|---:|---|
| Extérieurs identifiés | 18 | Les éléments décrits sont visibles sur les photographies. Des façades et des abords restent masqués. |
| Archives | 2 | Les vues du logis sont anciennes. Les transformations récentes restent à vérifier. |
| Vues à distance | 3 | Les prises de vue montrent le hall ou sa rue de desserte. Les détails fins et les limites entre parcelles sont incertains. |
| Orthophoto seule | 3 | Les indices portent sur les couvertures et l’implantation. Ils ne justifient aucune attribution de couleur, de fenêtre ou de porte. |

Le [registre de contrôle](references.json) associe chaque identifiant du catalogue à sa fiche, aux emprises BD TOPO, à l’orthophoto observée, aux sources, aux indices architecturaux et aux réserves. Les liens mènent aux pages ou aux photographies des producteurs. Aucune copie des photos n’est intégrée à ce dossier.

Le [complément photographique](complement.md) décrit les cinq nouvelles identifications et les trois cas encore incertains.

## Méthode et limites

Les vues ont été confrontées aux contours des bâtiments dans les images IGN. Les bâtiments proches ou appartenant au même propriétaire peuvent avoir des façades différentes. La recherche a porté sur Panoramax, Commons, les notices Mémoire du ministère de la Culture, les sites des mairies, les offices de tourisme, les constructeurs et les exploitants.

La recherche élargie Panoramax a couvert des carrés de 660 m de côté autour des trois mairies et de 1 010 m ailleurs. Le tri privilégiait les caméras dirigées vers le lieu et les prises de vue espacées. Sur les 96 cadrages examinés, quatre images ont été retenues pour les deux sites industriels. Des haies, talus et constructions masquent les autres cibles. Le champ `orientation_vers_centre_deg` indique l’azimut calculé vers le centre de la fiche. Une perspective fixe ne permet pas toujours de viser exactement cet azimut.

Une confiance haute concerne l’identification de l’élément visible. La confiance moyenne indique une vue partielle, lointaine ou ancienne. Une confiance faible concerne les lieux vus uniquement du ciel. La valeur de hauteur provient du premier identifiant BD TOPO et ne constitue pas un relevé de façade. Le mot « niveaux » décrit uniquement les rangs perceptibles de baies. Les couleurs et matériaux sont des indices visuels.

Le champ `date` correspond à la prise de vue quand elle est connue. Une date de publication disponible apparaît séparément. Une valeur nulle signale une date inconnue. Plusieurs photos peuvent partager la même page source. Les crédits et conditions d’utilisation restent ceux des producteurs. Les deux photos de Montriou sont dans le chapitre 4 du document de la mairie de Feneu. Les représentations de la chapelle sont distinguées du château.

## Comparaison par fiche

### 018 · Mairie de Mûrs-Erigné

**Extérieur identifié** · Confiance haute · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-60028.85317%2C6007161.55481%2C-59585.05053%2C6007605.35745&WIDTH=2000&HEIGHT=2000&STYLES=)

Aile basse et arrondie sur le côté ouest, bandeau blanc relevé à l’extrémité, travées à montants ocre orangé et grandes baies. Inscription HÔTEL DE VILLE à gauche et devise à droite. Toit ancien à lucarnes et cheminée en arrière-plan. La couverture du livret comporte aussi des dessins décoratifs superposés à la photo. Les clichés de l’ancienne mairie ne concernent pas ce bâtiment.

- [Façade actuelle en couverture du livret d’accueil des habitants](https://www.murs-erigne.fr/app/uploads/2025/10/Vignette_LivretAccueilHabitants.jpg) · Ville de Mûrs-Érigné · Photographe non indiqué · publication le 2025-10-01

### 035 · Mairie déléguée de Bauné

**Extérieur identifié** · Confiance haute · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-35699.97716%2C6023571.42365%2C-35256.17452%2C6024015.22629&WIDTH=2000&HEIGHT=2000&STYLES=)

Deux niveaux visibles, trois travées principales, enduit beige rosé et encadrements blancs. Baies du rez-de-chaussée avec volets unis, porte médiane sombre, drapeaux et horloge en couronnement. La hauteur de l’emprise IGN ne rend pas à elle seule les deux niveaux apparents. La façade publiée est ancienne.

- [Mairie de Bauné sur le jardin](https://www.loire-authion.fr/medias/2016/12/Mairie-Baune.jpg) · Loire-Authion · Photographe non indiqué · publication le 2016-12-13

### 041 · Mairie déléguée de Pruillé

**Extérieur identifié** · Confiance haute · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-74072.14443%2C6036520.87455%2C-73628.34180%2C6036964.67719&WIDTH=2000&HEIGHT=2000&STYLES=)

Aile basse crème, toiture sombre à deux pans avec petites ouvertures en rampant. Sas vitré saillant coiffé d’un petit pignon et de deux drapeaux. Portes vitrées à droite et murets bas. La photo de la mairie ancienne publiée sur Commons représente un autre état ou un autre édifice. Retenir la vue communale de la cour.

- [Pruillé, façade de la mairie](https://www.longuenee-en-anjou.fr/medias/2018/05/mairie-pruille-c-delphine-gonidec.jpg) · Longuenée-en-Anjou · Delphine Gonidec · 2018-05-16

### 056 · Château de la Berthière

**Archive** · Confiance moyenne · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-47682.63360%2C6026386.95197%2C-47238.83096%2C6026830.75461&WIDTH=2000&HEIGHT=2000&STYLES=)

Corps de logis à deux niveaux en maçonnerie, grande toiture à croupes et cheminée rectangulaire. Colombier circulaire coiffé d’un cône à l’angle sud-ouest. Baies hautes et oculus visible au nord. Photos d’archives en noir et blanc. La teinte actuelle et les percements récents ne sont pas établis.

- [Ensemble sud-est](https://www.pop.culture.gouv.fr/notice/memoire/AP12R055244) · Ministère de la Culture, POP Mémoire · Baldet, R. · 1974
- [Colombier, angle sud-ouest](https://www.pop.culture.gouv.fr/notice/memoire/AP12R055243) · Ministère de la Culture, POP Mémoire · Baldet, R. · 1974
- [Façade nord](https://www.pop.culture.gouv.fr/notice/memoire/AP12R055245) · Ministère de la Culture, POP Mémoire · Le Pocreau · 1971

### 057 · Château de la Perrière

**Extérieur identifié** · Confiance haute · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-64784.09488%2C6025359.34175%2C-64340.29224%2C6025803.14439&WIDTH=2000&HEIGHT=2000&STYLES=)

Longue aile sur parc aux murs beige clair, travées à menuiseries verticales et lucarnes à frontons. Pavillons en saillie et cheminées de brique. Cour latérale à deux niveaux. Seules les images identifiées de la façade du parc et de la cour sont retenues. La page de l’exploitant présente également d’autres lieux.

- [Façade sur parc](https://commons.wikimedia.org/wiki/File:Ch%C3%A2teau_de_la_Perri%C3%A8re_-_Avrill%C3%A9_%2849%29_-_04.JPG) · Wikimedia Commons · Nono vlf · 2010-04-05
- [Aile sur cour, détail des fenêtres et pavillons de la façade sur parc](https://lamaisonyounan.com/fr/la-perriere) · La Maison Younan · Photographe non indiqué · prise de vue non datée · [Photo](https://lamaisonyounan.com/_next/image?url=https%3A%2F%2Fcms.lamaisonyounan.com%2Fwp-content%2Fuploads%2F2025%2F03%2Fimage00011_3_119151-170047459282312.webp&w=3840&q=75)

### 059 · Château de la Thibaudière

**Archive** · Confiance moyenne · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-71187.07224%2C6030884.96568%2C-70743.26960%2C6031328.76831&WIDTH=2000&HEIGHT=2000&STYLES=)

Deux niveaux, tour polygonale en avant-corps et pavillon haut à toiture très pentue. Lucarnes ornées, encadrements et lignes de corniche claires. La silhouette du logis repose sur un cliché de 1900 à 1920. Les vues plus récentes montrent les communs et ne permettent pas d’actualiser le logis.

- [Ensemble sur parc](https://www.pop.culture.gouv.fr/notice/memoire/AP67L05073) · Ministère de la Culture, POP Mémoire · Lemaire, Gustave-William (1848-1928) · 1900-1920
- [Vue éloignée sur les communs](https://www.pop.culture.gouv.fr/notice/memoire/AP67L05065) · Ministère de la Culture, POP Mémoire · Lemaire, Gustave-William (1848-1928) · 1900-1920
- [Bâtiment de la Cavalerie, sur cour](https://www.pop.culture.gouv.fr/notice/memoire/AP12R054072) · Ministère de la Culture, POP Mémoire · Gallard, Jean-Paul · 1993

### 060 · Château de Montriou

**Extérieur identifié** · Confiance moyenne · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-66406.23791%2C6042356.46503%2C-65962.43527%2C6042800.26767&WIDTH=2000&HEIGHT=2000&STYLES=)

Logis à tourelle polygonale ponctuée de chaînes d’angle claires. Couronnement en encorbellement, toit aigu à épi et lucarnes à frontons sur le logis. La chapelle séparée présente un pignon aigu, une baie à trois lancettes et une porte décentrée. Les pages communales montrent un angle du logis et la chapelle. Les seules archives POP concernent la chapelle. Ne pas reporter sa baie sur le logis.

- [Chapitre 4, vue du château à gauche de la chapelle](https://www.feneu.fr/tourisme/patrimoine/) · Commune de Feneu · Photographe non indiqué · prise de vue non datée
- [Chapitre 4, détail du couronnement et des lucarnes](https://www.feneu.fr/tourisme/patrimoine/) · Commune de Feneu · Photographe non indiqué · prise de vue non datée
- [Chapelle, façade est](https://www.pop.culture.gouv.fr/notice/memoire/MHR52_20264900090) · Ministère de la Culture, POP Mémoire · Carcaud, Benjamin · 2026
- [Chapelle, même élévation en 1960](https://www.pop.culture.gouv.fr/notice/memoire/AP12R053247) · Ministère de la Culture, POP Mémoire · Enguehard, H. · 1960

### 094 · Musée du Génie

**Extérieur identifié** · Confiance haute · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-63128.42997%2C6016800.94812%2C-62684.62733%2C6017244.75076&WIDTH=2000&HEIGHT=2000&STYLES=)

Mur bas courbe ocre, ouvertures basses en bande, volumes hauts bleu nuit scandés de nervures claires, mur d’entrée blanc courbe avec lettrage noir. Pont métallique vert olive présenté à l’extérieur. L’exposition extérieure peut évoluer. Les images du musée reproduites par plusieurs offices de tourisme sont comptées une seule fois.

- [Entrée du musée, murs et drapeaux](https://www.destination-angers.com/tourisme/organiser-son-sejour/activites-a-faire-a-angers/sites-visites-angers/musee-du-genie-angers-fr-1617280/) · Destination Angers · Musée du Génie · prise de vue non datée · [Photo](https://api.cloudly.space/resize/cropratio/1920/1080/75/aHR0cHM6Ly9zdGF0aWMuYXBpZGFlLXRvdXJpc21lLmNvbS9maWxlc3RvcmUvb2JqZXRzLXRvdXJpc3RpcXVlcy9pbWFnZXMvMTMwLzk5LzM1MjE4MzA2LmpwZw==/image.webp)
- [Pont d’exposition et mur portant le nom du musée](https://www.destination-angers.com/tourisme/organiser-son-sejour/activites-a-faire-a-angers/sites-visites-angers/musee-du-genie-angers-fr-1617280/) · Destination Angers · Musée du Génie · prise de vue non datée · [Photo](https://api.cloudly.space/resize/cropratio/1920/1080/75/aHR0cHM6Ly9zdGF0aWMuYXBpZGFlLXRvdXJpc21lLmNvbS9maWxlc3RvcmUvb2JqZXRzLXRvdXJpc3RpcXVlcy9pbWFnZXMvMTMxLzk5LzM1MjE4MzA3LmpwZw==/image.webp)

### 106 · Parc André Délibes

**Extérieur identifié** · Confiance haute · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-51485.85948%2C6027131.97825%2C-51042.05685%2C6027575.78089&WIDTH=2000&HEIGHT=2000&STYLES=)

Passerelle sombre à tablier bois, garde-corps à trois lisses, rives plantées de joncs et cheminement clair en courbe. La photo panoramique montre le parc dans son contexte. Les essences et les hauteurs de végétation ne se déduisent pas de cette vue.

- [Passerelle sur le plan d’eau](https://www.verrieresenanjou.fr/medias/2025/10/Parc-Andre-Delibes.jpg) · Verrières-en-Anjou · Photographe non indiqué · publication le 2025-10-29
- [Vue panoramique du parc](https://www.verrieresenanjou.fr/medias/2025/10/Vue-aerienne-Verrieres-en-Anjou-Parc-Andre-Delibes.jpg) · Verrières-en-Anjou · Photographe non indiqué · publication le 2025-10-29

### 111 · Parc de l’étang de Grélories

**Extérieur identifié** · Confiance haute · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-74775.67517%2C6033819.99525%2C-74331.87253%2C6034263.79789&WIDTH=2000&HEIGHT=2000&STYLES=)

Gazon, berges basses, haie taillée et arbre isolé près d’un banc. Table en bois et pergola de bois avec plantes grimpantes le long de la clôture végétale. Le mobilier et les plantations peuvent avoir changé depuis les photos publiées en 2018.

- [Aire de pique-nique de la Grélorie](https://www.longuenee-en-anjou.fr/medias/2018/05/la-membrolle-aire-pique-nique-etang-de-la-grelorie-c-nathalie-pommier-5.jpg) · Longuenée-en-Anjou · Nathalie Pommier · 2018-03-13
- [Berges et pergola](https://www.longuenee-en-anjou.fr/medias/2018/05/la-membrolle-aire-pique-nique-etang-de-la-grelorie-c-nathalie-pommier-6.jpg) · Longuenée-en-Anjou · Nathalie Pommier · 2018-03-13

### 136 · Bouvet · Atelier d’extrusion

**Orthophoto seule** · Confiance faible · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-75888.93930%2C6034429.05520%2C-75445.13666%2C6034872.85784&WIDTH=2000&HEIGHT=2000&STYLES=)

Deux grandes nappes rectangulaires de toiture claire séparées par une bande sombre. Aire de stockage au sud-est et voie de service sur le côté sud-ouest. Les photos institutionnelles montrent le siège et une autre grande usine. Les vues à plus de 360 m sont bouchées par le talus. Aucun détail de façade n’est transposé.

La vérification s’appuie aussi sur ce document de contexte. [Photos du groupe Bouvet](https://www.menuiseries-bouvet.com/page/efficience-industrielle)

### 143 · Framatome

**Extérieur identifié** · Confiance haute · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-69352.18503%2C6028586.17156%2C-68908.38239%2C6029029.97420&WIDTH=2000&HEIGHT=2000&STYLES=)

Hall blanc grisé en bardage vertical avec pignon à deux pentes peu marquées. Grande porte sombre décentrée, cartouche blanc et bleu au-dessus, petit faîtage surélevé. Le cliché de l’exploitant documente une extrémité du hall et les annexes latérales visibles. Le linéaire complet reste non vérifié.

- [Site de Montreuil-Juigné](https://www.framatome.com/fr/implantations/montreuil-juigne/) · Framatome · Cyrille Dupont / The Pulses · prise de vue non datée · [Photo](https://www.framatome.com/app/uploads/2021/09/montreuil-juigne.jpg)

### 144 · Giffard

**Extérieur identifié** · Confiance haute · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-64561.23199%2C6024516.93038%2C-64117.42935%2C6024960.73302&WIDTH=2000&HEIGHT=2000&STYLES=)

Logo de l’Espace Menthe-Pastille sur vitrage. Cadres métalliques vert menthe clair, bandeau et sous-face du porche assortis. Retour vitré oblique à droite, seuil en béton beige et parking en reflet. Le cliché confirme seulement l’entrée. Les façades turquoise de Saint-Léger concernent un autre établissement.

- [Entrée de l’Espace Menthe-Pastille depuis le parvis](https://mapstr.com/place/Y6qvArJkCvg) · Photographie de visiteur référencée sur Mapstr · Photographe non indiqué · prise de vue non datée · [Photo](https://lh3.googleusercontent.com/p/AF1QipOR8eLfTF53bH6ty0Es-EtNVV_1Vy00l1SCAXzo=s1600-w640)

### 145 · Giffard Sirops

**Extérieur identifié** · Confiance haute · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-77661.72373%2C6018971.61641%2C-77217.92109%2C6019415.41905&WIDTH=2000&HEIGHT=2000&STYLES=)

Grand bandeau turquoise alternant avec des montants blancs, socle de métal gris côté jardin. Motifs de feuilles sur la peau claire ajourée et cartouche Giffard à l’angle. La photo officielle identifie le côté jardin à Saint-Léger-des-Bois. Ne pas répéter les motifs figuratifs sur les quatre côtés.

- [Usine de Saint-Léger-des-Bois, côté jardin](https://www.giffard.com/fr/maison-giffard) · Maison Giffard · Photographe non indiqué · prise de vue non datée · [Photo](https://www.giffard.com/img/wdi/content/instit/GIFFARD%20St%20Le%CC%81ger%20des%20Bois%20co%CC%82te%CC%81%20jardin%20hdc%402x-min.jpg)
- [Écran de façade lors de l’inauguration](https://www.anjouloireterritoire.fr/actualite/giffard-inaugure-sa-nouvelle-usine) · Alter · Photographe non indiqué · prise de vue non datée · [Photo](https://www.anjouloireterritoire.fr/media/cache/fo_thumbnail_S_16-9/uploads/actualite/photo.782.jpg)
- [Angle et pignon du site](https://www.anjouloireterritoire.fr/actualite/la-nouvelle-unite-de-giffard-est-operationnelle) · Alter · Photographe non indiqué · prise de vue non datée · [Photo](https://www.anjouloireterritoire.fr/media/cache/fo_thumbnail_S_16-9/uploads/actualite/photo.729.jpg)

### 146 · Hitachi Astemo

**Vue à distance** · Confiance moyenne · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-55851.51645%2C6019583.91612%2C-55301.20118%2C6020134.23139&WIDTH=2000&HEIGHT=2000&STYLES=)

Depuis le sud, longue façade gris clair quasi aveugle, nom en caractères foncés sur panneau blanc. Pelouse, alignement d’arbres et clôture en retrait du trottoir. Observation à environ 190 m du centre de la fiche. La hauteur du panneau et les accès de l’autre côté du site ne sont pas mesurés.

- [Vue du hall portant le cartouche Astemo](https://panoramax.xyz/#pic=7c804cf8-0322-47ee-b337-3033c8df630d) · Panoramax · mw014 · 2026-07-10
- [Continuité du mur sud et arbres](https://panoramax.xyz/#pic=18ddf992-c0b6-4713-8a23-9cdc8e576182) · Panoramax · mw014 · 2026-07-10

### 151 · Rousseau Constructeur bois

**Vue à distance** · Confiance moyenne · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-75361.96804%2C6030661.06724%2C-74918.16540%2C6031104.86988&WIDTH=2000&HEIGHT=2000&STYLES=)

Halles séparées de part et d’autre de voies de desserte. Grand parc de stockage au sud. La vue oblique montre un pignon clair à deux versants peu marqués, une large baie sombre décentrée et une avancée centrale. Des éléments clairs ponctuent les toitures grises. La vue réduite ne permet pas de confirmer le nombre exact de baies et la hauteur des ouvertures.

- [Vue aérienne oblique des halles et du parc de stockage](https://www.rousseausa.fr/entreprise/environnement) · Rousseau SAS · Photographe non indiqué · prise de vue non datée · [Photo](https://www.rousseausa.fr/media/yootheme/cache/5d/vueaerienneentrepriserousseau-5ddca115.jpg)

### 156 · ADEME

**Extérieur identifié** · Confiance haute · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-67131.39662%2C6016834.35166%2C-66687.59399%2C6017278.15430&WIDTH=2000&HEIGHT=2000&STYLES=)

Ensemble en peigne le long de la voie courbe. Le pignon de l’extension présente trois registres vitrés et un encadrement gris métallique à retour rouge vif. Les côtés portent des baies horizontales et des panneaux bronze. Une passerelle suspendue vitrée relie les corps du bâtiment. Le projet est daté de 2010. Certaines ailes ont pu évoluer depuis les photographies.

- [Pignon de l’extension et flanc à fenêtres groupées](https://www.frederic-rolland.com/projets-architecture/projet_tertiaire/siege-social-ademe-angers-2010/) · Rolland & associés · Photographe non indiqué · prise de vue non datée · [Photo](https://www.frederic-rolland.com/wp-content/grand-media/image/thumb/ADEME-3.png)
- [Passerelle vitrée entre les ailes](https://www.frederic-rolland.com/projets-architecture/projet_tertiaire/siege-social-ademe-angers-2010/) · Rolland & associés · Photographe non indiqué · prise de vue non datée · [Photo](https://www.frederic-rolland.com/wp-content/grand-media/image/thumb/ADEME-4.png)

### 159 · Atos Bull

**Vue à distance** · Confiance moyenne · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-67924.33880%2C6019129.62494%2C-67480.53616%2C6019573.42758&WIDTH=2000&HEIGHT=2000&STYLES=)

Sur la desserte sud, totem bleu, mâts à drapeaux et volume bas clair devant des retours sombres à sheds. Le modèle de surface confirme les pans répétés de la halle. La photo oblique a été prise à 135 m du centre. Le totem est sur le bord gauche du champ et le site voisin est très proche. Ne pas reproduire de logotype à partir de cette seule image.

- [Vue oblique de la rue de desserte, volumes en sheds](https://panoramax.xyz/#pic=bea83ebf-1f82-4904-a747-a9706770b43f) · Panoramax · Ltrlg · 2025-05-24
- [Même desserte et ligne de toiture à gauche](https://panoramax.xyz/#pic=e12818e3-63de-44a5-af69-42f4cc955f54) · Panoramax · Ltrlg · 2025-05-24

### 165 · Inovalys

**Extérieur identifié** · Confiance haute · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-67616.90192%2C6021007.23556%2C-67173.09928%2C6021451.03820&WIDTH=2000&HEIGHT=2000&STYLES=)

Avant-corps de deux niveaux apparents, parement ocre jaune, vitrage toute hauteur à l’angle, bandeaux vitrés étroits et grande rive claire en surplomb. La vue publiée concerne le pavillon d’accueil arrondi. Elle ne documente pas toutes les ailes parallèles à l’arrière.

- [Laboratoire Inovalys à Angers](https://www.inovalys.fr/infos-des-labos/angers) · Inovalys · Photographe non indiqué · prise de vue non datée · [Photo](https://www.inovalys.fr/fileadmin/newsletter/Angers.jpg)

### 185 · Faculté de Lettres, Langues et Sciences Humaines

**Orthophoto seule** · Confiance faible · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-67345.54619%2C6020431.01701%2C-66901.74355%2C6020874.81964&WIDTH=2000&HEIGHT=2000&STYLES=)

Pavillon compact isolé au sud du grand ensemble, couverture sombre et lanterneau rectangulaire central. Le hall de la fiche UFR 44259165 est sur une autre emprise. La façade du pavillon 44259278 reste à documenter.

La vérification s’appuie aussi sur ce document de contexte. [Plan du campus de Belle-Beille](https://www.univ-angers.fr/fr/acces-directs/plans/campus-belle-beille.html)

### 197 · Centre de Santé Mentale Angevin (CESAME)

**Orthophoto seule** · Confiance faible · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-62973.70557%2C6010878.09125%2C-62529.90293%2C6011321.89389&WIDTH=2000&HEIGHT=2000&STYLES=)

Volume allongé est-ouest avec deux retours et un avant-corps sur la façade sud. Alignement de pavillons plus au nord. Le château de Sainte-Gemmes, à environ 210 m, et les vues d’archives du CESAME ne documentent pas cette emprise particulière.

La vérification s’appuie aussi sur ce document de contexte. [Plan du CESAME de Sainte-Gemmes-sur-Loire](https://www.ch-cesame-angers.fr/sites/ch-cesame.fr/files/2026-02/2026.02.04%20Plan%20CESAME.pdf)

### 204 · Centre Logistique Leroy Merlin

**Extérieur identifié** · Confiance haute · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-77490.60822%2C6018448.59500%2C-77020.17743%2C6018919.02580&WIDTH=2000&HEIGHT=2000&STYLES=)

Entrepôt presque carré, bandes claires de couverture et rangs de lanterneaux. Bardage anthracite nervuré, fenêtres verticales étroites et numéros de quais sur panneaux vert anis. Grand vitrage en retrait entre les quais 36 et 37. Des camions masquent les portes sur une partie de la façade. La numérotation complète reste à vérifier.

- [Vue oblique de l’entrepôt et des quais à Saint-Léger-des-Bois](https://www.prd-fr.com/fr/prd/references/leroy-merlin-saint-leger-des-bois-49/) · PRD · Photographe non indiqué · prise de vue non datée · [Photo](https://www.prd-fr.com/storage/188/conversions/1280x720-leroy-merlin-saint-leger-des-bois-49170-20210426174547-full.jpg)
- [Détail des quais et des bandeaux verts](https://www.prd-fr.com/fr/prd/references/leroy-merlin-saint-leger-des-bois-49/) · PRD · Photographe non indiqué · prise de vue non datée · [Photo](https://www.prd-fr.com/storage/191/conversions/1280x720-leroy-merlin-saint-leger-des-bois-49170-20210426174610-full.jpg)
- [Vue de l’angle de la plateforme du Grand Ouest](https://www.angers-developpement.com/leroy-merlin-inaugure-sa-plate-forme-grand-ouest/) · Angers Développement · Photographe non indiqué · prise de vue non datée · [Photo](https://www.angers-developpement.com/wp-content/uploads/2019/03/PLATEFORMELEROY500-400x250.png)

### 208 · Hyper U

**Extérieur identifié** · Confiance haute · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-67843.41878%2C6026589.48870%2C-67399.61615%2C6027033.29134&WIDTH=2000&HEIGHT=2000&STYLES=)

Entrée sous une haute verrière courbe à nervures claires, façades vitrées à montants noirs et médaillon U rouge sur la partie haute. Bornes métalliques devant le parvis. Le grand stationnement est au nord-est. La cote exacte du portique et son axe restent à relever.

- [Entrée du magasin d’Avrillé](https://www.magasins-u.com/magasin/hyperu-avrille) · Magasins U · Photographe non indiqué · prise de vue non datée · [Photo](https://www.magasins-u.com/magasin/hyperu-avrille.photopresentation.jpg)

### 215 · Super U

**Extérieur identifié** · Confiance haute · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-44188.48667%2C6016979.37157%2C-43744.68403%2C6017423.17421&WIDTH=2000&HEIGHT=2000&STYLES=)

Haut fronton triangulaire blanc sur ossature métallique, remplissage vitré, U rouge dans l’axe et arbres du parvis à feuillage pourpre. Le parking principal borde le sud de l’emprise. La végétation dissimule les portes de droite.

- [Entrée du magasin d’Andard](https://www.magasins-u.com/magasin/superu-andard) · Magasins U · Photographe non indiqué · prise de vue non datée · [Photo](https://www.magasins-u.com/magasin/superu-andard.photopresentation.jpg)

### 228 · Carrefour Market

**Extérieur identifié** · Confiance haute · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-65381.17216%2C6024554.56484%2C-64937.36952%2C6024998.36748&WIDTH=2000&HEIGHT=2000&STYLES=)

La façade sur le parking à l’ouest et au sud-ouest comporte une entrée vitrée, deux rangées de baies et une casquette métallique fine. L’aile basse porte une enseigne en hauteur. Bornes grises et places bleues devant l’entrée. L’inscription sur le verre identifie Avrillé. Deux montages sont retenus, chacun comme une seule référence. Les aménagements du parking peuvent évoluer.

- [Montage avec le côté gauche de la devanture depuis le parking](https://fr.restaurantguru.com/Carrefour-Market-Avrille-Avrille) · Restaurant Guru · Photographe non indiqué · prise de vue non datée · [Photo](https://img02.restaurantguru.com/c3ce-Restaurant-Carrefour-Market-Avrille-image.jpg)
- [Montage montrant l’entrée et le bandeau Avrillé](https://fr.restaurantguru.com/Carrefour-Market-Avrille-Avrille) · Restaurant Guru · Photographe non indiqué · prise de vue non datée · [Photo](https://img02.restaurantguru.com/c4ac-Carrefour-Market-Avrille-photo.jpg)

### 231 · Électro Dépôt

**Extérieur identifié** · Confiance haute · [Vue IGN](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-67670.80914%2C6026644.20956%2C-67227.00651%2C6027088.01220&WIDTH=2000&HEIGHT=2000&STYLES=)

Bardage métallique gris bleu, cartouche jaune orangé à lettres noires sur la partie droite, ouvertures rectangulaires en bande mince et portes sombres. Passage piéton devant le pignon. Les façades commerciales peuvent changer. Le cliché concerne le magasin d’Avrillé et son parvis, du côté nord-ouest du bâtiment.

- [Magasin Angers à Avrillé](https://www.electrodepot.fr/nos-magasins/magasin-angers) · Electro Dépôt · Photographe non indiqué · prise de vue non datée · [Photo](https://magasins.electrodepot.fr/api/v1/medias/poi/one?mediaid=722d0b6e-d25e-4ab4-ab60-aa38613421ea)

© IGN, BD ORTHO et BD TOPO sous Licence Ouverte 2.0. © Contributeurs OpenStreetMap sous ODbL pour les identifiants et points d’intérêt. Les autres crédits figurent en regard des sources.
