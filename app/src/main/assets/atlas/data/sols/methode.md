# Couverture communale du réseau

Les fichiers couverture.csv et couverture.json contiennent les mêmes 29 lignes. Le CSV est encodé en UTF-8 avec séparateur point-virgule et virgule décimale. Le JSON utilise les nombres natifs et les codes INSEE sous forme de chaînes de caractères.

Les calculs sont effectués dans le repère local de l’atlas, en mètres. Chaque portion linéaire est attribuée en entier à la commune contenant le point situé à mi-longueur du tracé. Au contact exact entre deux communes, le plus petit code INSEE départage les deux. Les longueurs cumulent les axes distincts. Un tronçon de rue ne représente pas nécessairement une rue entière. Aucune géométrie n’a nécessité de rattachement hors du périmètre.

| Indicateur | Définition | Total métropolitain |
|---|---|---:|
| troncons | Portions motorisées intégrées, y compris voies de service et ajouts de la métropole | 33 383 |
| files_documentees | Nombre de files provenant de la donnée métier ou d’OpenStreetMap | 19 349 |
| largeurs_documentees | Largeur issue de la donnée métier ou d’OpenStreetMap, y compris 28 largeurs explicites de tablier | 16 309 |
| largeurs_alm_osm | Même calcul, limité aux libellés de provenance ALM et OSM | 16 281 |
| trottoirs_m | Longueur locale cumulée des axes de trottoir, lignes explicites et décalages de côté attestés | 1 185 060,5 m |
| traversees | Sections piétonnes ou cyclables rendues sur la carte | 13 700 |
| marquees | Sections dont une source OpenStreetMap signale un marquage | 10 711 |
| emprises_pietonnes | Zones piétonnes de l’inventaire des places, hors parterres, bassins et repères | 460 |
| fenetres_ign | Fenêtres de marquage retenues après traitement des orthophotographies IGN | 363 |
| traversees_recoupees | Sections distinctes rapprochées des détections dans les fenêtres IGN | 3 888 |
| marquees_recoupees | Parmi les sections recoupées, celles que la carte source signalait déjà comme marquées | 3 709 |
| identifiants_recoupes | Identifiants de traversée distincts, après regroupement des sections | 3 748 |

Les emprises piétonnes reprennent les effectifs du fichier des places, qui affecte les surfaces par centroïde ou, à défaut, par intersection avec les contours. Les fenêtres IGN sont comptées dans la commune du centre de leur texture après rognage. Les 29 communes possèdent au moins une fenêtre. Chaque traversée recoupée est affectée à sa propre commune, indépendamment de celle de l’image qui l’a documentée.

Le couple identifiant et numéro de segment assure la correspondance avec les fenêtres IGN. Les 3 888 couples sont distincts et tous présents dans le réseau intégré. Parmi eux, 179 correspondent à des traversées dont le marquage était inconnu dans la source cartographique. Pour deux identifiants répartis entre plusieurs communes, le regroupement à l’identifiant retient la commune qui porte la plus grande longueur de sections recoupées. Les recoupements automatiques ne valent pas validation sur le terrain.

Les longueurs sont arrondies au décimètre avec répartition des plus forts restes afin de conserver le cumul métropolitain. L’affichage de la décimale exprime la précision du calcul, sans garantir celle du levé. Le script couverture.py contrôle les résultats à partir des fichiers du réseau intégré, du registre des places et de l’index des textures. Les totaux sont conservés dans controle.json.
