# Ouvrages et raccords de voirie · AquaVita

## Ce qui change

Dans le plan détaillé, le survol et la promenade, un même calcul suit les deux bords de chaque chaussée ou voie ferrée. Il tient compte des largeurs variables, des angles obliques aux culées et du sens de l’axe amont. L’ancienne obturation par disques débordait de certaines branches des échangeurs. La nouvelle géométrie comble les intervalles angulaires entre rives voisines, y compris lorsqu’un axe aboutit sur un sommet intérieur d’un autre axe.

Les culées se prolongent sur les accès compatibles par des ailes à largeur et hauteur décroissantes. Les glissières ont un retour abaissé vers le talus. Les profils routiers rapides, parapets de cheminements et lisses ferroviaires se distinguent. Les supports communs évitent une double barrière intérieure. Un séparateur suit le milieu de deux chaussées lorsque leurs sens, écarts et niveaux le permettent. Les deux divergences de l’A11 à Angers gardent leurs raccords particuliers et le dessin des chevrons. La largeur et la position des retenues restent des estimations.

Le marquage reprend sa phase de part et d’autre du tablier. Sur voie rapide, la période des séparations est de 13 m dont 3 m peints. Sur autoroute, la rive de la bande d’arrêt reçoit 39 m peints puis 13 m libres quand l’emprise disponible permet sa représentation, avec une réserve maximale de 2,05 m. Les rails ne reçoivent aucun marquage routier. En survol, les derniers mètres des accès routiers prennent progressivement la teinte voisine du sol en dehors des modes photo et altimétrique.

Les bords du remblai se raccordent au terrain sous les accès. Le relief parasite est plafonné localement sous le tablier sans rehausser la voie inférieure. Les portails ont des murs de retour évasés, un couronnement décroissant et un repère de pied. Si le relief est coupé, 55 extrémités de rampes identifiées rejoignent le fond conventionnel des tunnels, sur 48 m au plus. Les cotes absolues ne sont plus ajoutées au plan à l’altitude locale zéro.

À l’échelle intermédiaire du survol, les panneaux acoustiques des ponts de l’A11 sont continus. Les lamelles et les montants rapprochés réapparaissent au zoom de détail. Les bords de voies rapides profilées rejoignent progressivement le terrain sur 2,5 m, ou 3,5 m le long des bretelles. Ce traitement réduit les motifs verticaux parasites sans modifier le sol des voies déjà réglées.

Un contrôle géométrique des 88 stations de piles réparties sur 21 ouvrages teste les pieds modélisés contre l’emprise des voies. Il exclut le trafic porté par le même tablier et écarte les voies dont la cote connue est très proche ou supérieure. Deux stations à risque sont omises dans les deux vues en volume, à 24 m sur le tablier 629288328 près du boulevard de l’Industrie et à 482,69 m sur le viaduc 629274949. L’altitude des deux voies rencontrées manque dans les données de profils. Cette exclusion visuelle est prudente et ne prouve pas l’absence de piles sur site.

## Contrôle numérique

Base contrôlée par `node tests/ouvrages.mjs` depuis la racine du dépôt. [Données et provenance des profils](../../app/src/main/assets/atlas/data/ouvrages.md) et [inventaire des axes](../../app/src/main/assets/atlas/data/ouvrages.csv). Les chiffres décrivent le modèle embarqué et ne constituent pas un décompte d’ouvrages d’art distincts.

| Mesure | Résultat |
|---|---:|
| Axes portés, dont 75 ferroviaires et 6 de tramway | 849 |
| Extrémités d’axes | 1 698 |
| Tabliers regroupant plusieurs axes | 184 |
| Accès raccordés, dont 25 paliers et 12 sections entre ouvrages | 1 438 |
| Têtes en jonction, avec recouvrement possible des accès | 273 |
| Nœuds simples / complexes | 85 / 57 |
| Sommets intérieurs pris en compte | 36 |
| Correspondances coin de tablier et rive d’accès avant filtrage du détail | 1 936 |
| Intervalles réservés au passage d’une branche dans les barrières | 90 |
| Retours de sentiers au terrain sans profil routier aval identifié | 203 |
| Sections de tunnels / bouches explicites | 30 / 56 |

Aux 1 438 raccords, les altitudes à l’axe étaient cohérentes dans la donnée source. Le maximum mesuré entre les rives du tablier et celles du raccord au départ est inférieur à 0,00005 m. Cet écart exprime la cohérence interne des calculs de dessin, sans indication de précision réelle sur le terrain. Le contrôle vérifie aussi la finitude des sommets de chaque complément et des retours de portail, les motifs des bandes, les transitions altimétriques, puis exécute les rendus sur sept secteurs avec des coupes de terrain synthétiques. Les tests de non-régression complémentaires sont `node tests/performances_rails.mjs` et `node tests/rails_confluences.mjs`.

## Comparaisons visuelles

Les six orthophotographies IGN et les cadrages Panoramax proviennent des relevés archivés du projet. Les liens permettent de revoir les sources disponibles. Le service orthophoto peut servir un millésime plus récent. Les vues de rue montrent parfois seulement le dessous ou l’accès. Les corrections portent sur la lecture des bords, des protections et des continuités. Aucun relevé centimétrique de chantier ni contrôle photographique exhaustif des 849 axes n’est revendiqué.

| Secteur | IGN BD ORTHO® | Panoramax, photographies de mw014 sous Licence Ouverte 2.0 |
|---|---|---|
| Trélazé · Ligne de Tours à Saint-Nazaire | [935487118](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-50114.82739%2C6015291.95258%2C-49889.96739%2C6015516.81258&WIDTH=1041&HEIGHT=1041&STYLES=) | Pas de vue associée |
| Écouflant, Verrières-en-Anjou · Ligne du Mans à Angers Maître-École | [745958113](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-57196.88936%2C6025683.56917%2C-56948.35988%2C6025932.09864&WIDTH=1151&HEIGHT=1151&STYLES=) | [1](https://panoramax.xyz/#pic=0756fe26-f012-4fef-8558-5dcd2905e27b) · [2](https://panoramax.xyz/#pic=e25a1fd9-c734-4555-98cd-3153cb226e39) · [3](https://panoramax.xyz/#pic=640efd8a-b67f-4834-94ab-c9ec2716d6b3) · [4](https://panoramax.xyz/#pic=7662bcf4-725c-4ab3-a4d5-4dbd29dffe1e) |
| Beaucouzé · L’Océane | [745958130](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-69527.81252%2C6022923.87122%2C-69163.89436%2C6023287.78938&WIDTH=1685&HEIGHT=1685&STYLES=) | [1](https://panoramax.xyz/#pic=3ee76f44-695f-4c98-803b-33bb0d0786b2) · [2](https://panoramax.xyz/#pic=9d668653-fa5d-469f-97cd-5b49b4892de4) · [3](https://panoramax.xyz/#pic=2981becc-d8ea-4d84-930c-acdf255b152d) · [4](https://panoramax.xyz/#pic=ee929c01-0004-4605-ad8f-b0842af89e32) |
| Écouflant · L’Océane | [629288328](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-58346.23464%2C6023218.88163%2C-58062.20095%2C6023502.91532&WIDTH=1315&HEIGHT=1315&STYLES=) | [1](https://panoramax.xyz/#pic=a6bd34ef-0ee6-408b-966a-5c0cb771de7a) · [2](https://panoramax.xyz/#pic=32a266c7-baef-4492-9efc-bf888b8e62ad) · [3](https://panoramax.xyz/#pic=65335a59-9207-4be7-905d-36d56089fb0c) · [4](https://panoramax.xyz/#pic=ccd42c53-10de-4bcd-a511-8f5a6093322f) |
| Angers · L’Océane | [629274948](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-59860.65197%2C6022463.27805%2C-59609.16380%2C6022714.76621&WIDTH=1164&HEIGHT=1164&STYLES=) | [1](https://panoramax.xyz/#pic=bdcafacf-81e7-4192-a9ff-1943f6c5a2bc) · [2](https://panoramax.xyz/#pic=de47da5c-50bb-45b1-9b37-f0e19120f88e) · [3](https://panoramax.xyz/#pic=0e076dbe-3016-4d38-aabc-b0882e6f34a2) · [4](https://panoramax.xyz/#pic=c7f93e6f-d287-47ff-a982-ce780e5d5581) |
| Angers · Pont Jean Moulin | [629275889](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-61008.40695%2C6022216.99717%2C-60720.68970%2C6022504.71442&WIDTH=1332&HEIGHT=1332&STYLES=) | [1](https://panoramax.xyz/#pic=c5c2848e-3846-4bea-865b-e3f9279ada94) · [2](https://panoramax.xyz/#pic=c85b1ff5-5b43-4abd-bf98-25ec3ea80ec3) · [3](https://panoramax.xyz/#pic=07e769b1-3b7b-4fb0-b9fa-21867a002841) |
