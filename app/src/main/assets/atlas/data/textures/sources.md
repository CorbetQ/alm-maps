# Angers Loire Métropole · Façades et revêtements

**43 textures issues de 32 sources.** L’atlas contient 38 extraits de 27 photographies de la métropole publiées sur Wikimedia Commons et cinq matériaux de voirie Poly Haven. Les photographies locales datent de 2005 à 2024. Avec ces images prises à des saisons différentes, la carte représente plusieurs états du bâti.

## Où les images sont-elles localisées ?

Douze façades sont associées aux murs indiqués ci-dessous. Le repérage s’appuie sur les empreintes des bâtiments de l’IGN et la lecture des vues aériennes. L’orientation est celle de la normale extérieure au mur, mesurée depuis le nord dans le sens horaire. La largeur représente la distance entre les extrémités choisies. La dernière colonne indique la hauteur de référence retenue pour le placage. Huit valeurs approchent la hauteur visible du mur, d’après les sommets de toiture situés à moins de 90 cm de sa ligne de façade. Les autres reprennent la hauteur BD TOPO. Une photographie peut ne montrer qu’une partie de cette hauteur.

| Façade ou détail | Objet | Orientation | Largeur | Hauteur de référence |
|---|---:|---:|---:|---:|
| Ancien hôpital Saint-Jean, façade est | 44279843 | 105,2° | 26,8 m | 26,7 m |
| Cathédrale Saint-Maurice, façade occidentale | 44278282 | 314,0° | 25,5 m | 50,0 m |
| Château de Pignerolle, façade ouest | 44651248 | 247,4° | 25,6 m | 14,3 m |
| Église de Saint-Mathurin-sur-Loire, façade sud | 44611992 | 204,4° | 13,1 m | 14,6 m |
| Galerie David d’Angers, rose de l’abbaye Toussaint | 44277764 | 122,1° | 11,1 m | 22,3 m |
| Gare Saint-Laud, verrière et horloge | 44275655 | 352,6° | 116,1 m | 14,2 m |
| Grand Théâtre, place du Ralliement | 44276833 | 42,7° | 32,2 m | 25,7 m |
| Hôtel de ville, cour d’honneur | 44278312 | 126,8° | 40,3 m | 13,9 m |
| Mairie de Saint-Clément-de-la-Place | 44140263 | 19,4° | 13,3 m | 10,7 m |
| Maison d’Adam, place Sainte-Croix | 44276554 | 213,2° | 8,4 m | 21,6 m |
| Musée des Beaux-Arts, entrée de la cour | 44277779 | 227,8° | 19,1 m | 18,4 m |
| Petit Anjou, ancien bâtiment voyageurs | 44502404 | 15,0° | 12,9 m | 7,2 m |

À Saint-Maurice, l’extrait montre le portail et la base des tours. À la gare, il couvre la verrière et l’horloge. Les vues des Beaux-Arts et de la galerie David d’Angers montrent des détails de cour. Les retraits de façade, les angles et les portes des bâtiments voisins peuvent décaler le placage. Les toits, flèches et reliefs de sculpture relèvent de la géométrie ou de l’apparence de surface selon les cas.

**Les 31 autres motifs peuvent se répéter.** Les 16 modules d’architecture comprennent fenêtres, balcons, colombages, vitrines, façades publiques et portes. Six échantillons de matériaux comprennent trois extraits des maçonneries du château d’Angers. Sur les neuf sols, quatre proviennent de la rue Saint-Évroult, de la rue Voltaire et de la cour de l’hôtel de ville. Deux enrobés, deux pavages et un dallage proviennent du catalogue Poly Haven. Le choix du motif pour un bâtiment ou un tronçon courant est illustratif. Il ne prouve ni le matériau présent sur place ni le nombre de fenêtres, de portes ou de boutiques.

## Fabrication et lecture des données

Les clichés originaux sont conservés sans retouche. Chaque extrait local est défini par quatre coins relevés sur l’image. Une homographie inverse permet de lire la photographie selon le plan du mur ou du sol. Le rééchantillonnage bilinéaire à neuf points par pixel atténue les effets d’escalier. Trois motifs utilisent en outre une répétition en miroir pour raccorder leurs bords. À Saint-Jean, des branches et une ombre très forte masquent des travées. Le rendu reconstitue par symétrie le côté gauche du pignon à partir du droit, et la moitié droite des arcades à partir de la gauche. Ce choix illustratif est signalé par le champ **symmetric**. Les pignons de la maison d’Adam, de la galerie David d’Angers, du Grand Théâtre et de Saint-Jean ont été intégrés dans le cadre photographique. Les textures Poly Haven reprennent la carte de couleur diffuse redimensionnée. L’atlas est assemblé sous Node.js avec sharp.

- `textures.webp` contient 2 048 × 2 032 pixels en couleur avec transparence, sur 782 736 octets. Chaque rectangle est entouré de quatre pixels de marge de filtrage.
- `textures.json` associe à chaque motif son libellé, sa source et ses paramètres. Les nombres `x`, `y`, `w`, `h` désignent le coin supérieur gauche, la largeur et la hauteur en pixels de l’atlas, hors marges. Les axes vont vers la droite et vers le bas.
- `uv` enregistre les quatre coins de l’extrait dans la photo source orientée, entre 0 et 1, depuis le coin supérieur gauche et dans le sens horaire. Pour Poly Haven, la surface source est utilisée en entier. `repeat` vaut `none`, `x` ou `xy` selon les axes autorisés. `mirror` signale un effet miroir déjà intégré dans la tuile.
- `wm` et `hm` donnent les dimensions de référence en mètres. Pour les motifs répétables locaux, elles sont estimées par proportion. Pour les cinq autres sols, elles proviennent de Poly Haven.
- `place` relie la façade au lieu. `building` et `cleabs` identifient le bâtiment dans l’extrait cartographique et la BD TOPO. `ends` désigne les extrémités gauche et droite vues de l’extérieur. `edges` détaille les segments. Les coordonnées sont des paires longitude et latitude en degrés WGS84. `azimuth` donne l’orientation en degrés.
- Le champ **eavesHm** conserve la hauteur de référence BD TOPO lorsque **hm** a été ajusté. Les zones transparentes laissent apparaître le matériau de fond. Les masques écartent notamment les trouées de ciel et les arbres devant la cathédrale. Dix façades utilisent un masque, dont Saint-Maurice (33 % du cadre), Saint-Jean (39 %), le Grand Théâtre (29 %) et l’hôtel de ville d’Angers (14 %). En mode cartoon, la carte stylise les ouvertures et peut simplifier les volumes lorsque les mesures LiDAR sont compatibles avec un toit plat, un toit à deux pans ou une toiture à croupes. Cette simplification peut être désactivée.

Les contrôles ont porté sur la lecture finale du WebP, les marges, l’absence de chevauchements, les coordonnées normalisées, les positions des douze murs et la présence des crédits. Le contrôle visuel des extraits a privilégié les murs dégagés, sans passant ni plaque lisible. Ombres portées, reflets, végétation résiduelle et répétitions symétriques peuvent rester visibles. Une campagne de prises de vue frontales récentes par temps couvert, avec points de contrôle au sol, améliorerait le calage des baies et la cohérence de l’éclairage.

## Sources et licences

Géométrie et repérage © IGN, [BD TOPO](https://geoservices.ign.fr/bdtopo) et [BD ORTHO](https://geoservices.ign.fr/bdortho), consultées en décembre 2026, [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/).

Les extraits adaptés restent chacun sous la licence indiquée pour leur source. Cette mention inclut les recadrages, redressements, réductions, répétitions et masques décrits ci-dessus. Pour les extraits CC BY-SA, tout partage d’une adaptation doit conserver les crédits et la licence de partage dans les mêmes conditions. Les dates correspondent aux photographies d’après leurs notices ou leur titre, et à la publication des matériaux Poly Haven.

### Wikimedia Commons

| Source | Année | Auteur ou autrice | Licence | Motifs |
|---|---:|---|---|---|
| [AAPA 2023 – Bâtiment voyageurs – 1.jpg](<https://commons.wikimedia.org/wiki/File:AAPA_2023_%E2%80%93_B%C3%A2timent_voyageurs_%E2%80%93_1.jpg>) | 2023 | Ltrlg | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | `site-petit-anjou`, `maison4` |
| [Angers - 10 rue Saint-Aignan.jpg](<https://commons.wikimedia.org/wiki/File:Angers_-_10_rue_Saint-Aignan.jpg>) | 2024 | Fab5669 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) | `colombage` |
| [Angers - 11-13 rue Hoche.jpg](<https://commons.wikimedia.org/wiki/File:Angers_-_11-13_rue_Hoche.jpg>) | 2024 | Fab5669 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) | `centre3` |
| [Angers - 12 rue Saint-Aignan.jpg](<https://commons.wikimedia.org/wiki/File:Angers_-_12_rue_Saint-Aignan.jpg>) | 2024 | Fab5669 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) | `maison3` |
| [Angers - 14 place du Ralliement.jpg](<https://commons.wikimedia.org/wiki/File:Angers_-_14_place_du_Ralliement.jpg>) | 2024 | Fab5669 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) | `centre1`, `commerce2` |
| [Angers - 19 rue Saint-Évroult.jpg](<https://commons.wikimedia.org/wiki/File:Angers_-_19_rue_Saint-%C3%89vroult.jpg>) | 2024 | Fab5669 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) | `maison1`, `porte2`, `bordure`, `pave-angers` |
| [Angers - 25 rue Voltaire.jpg](<https://commons.wikimedia.org/wiki/File:Angers_-_25_rue_Voltaire.jpg>) | 2024 | Fab5669 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) | `commerce`, `rue-voltaire` |
| [Angers - 3 rue du Musée 01.jpg](<https://commons.wikimedia.org/wiki/File:Angers_-_3_rue_du_Mus%C3%A9e_01.jpg>) | 2024 | Fab5669 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) | `porte` |
| [Angers - 37 rue Saint-Aubin.jpg](<https://commons.wikimedia.org/wiki/File:Angers_-_37_rue_Saint-Aubin.jpg>) | 2024 | Fab5669 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) | `centre2` |
| [Angers - 6-8 rue Saint-Laud.jpg](<https://commons.wikimedia.org/wiki/File:Angers_-_6-8_rue_Saint-Laud.jpg>) | 2024 | Fab5669 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) | `tuffeau` |
| [Angers - 7 rue du Parvis-Saint-Maurice.jpg](<https://commons.wikimedia.org/wiki/File:Angers_-_7_rue_du_Parvis-Saint-Maurice.jpg>) | 2024 | Fab5669 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) | `maison2`, `ardoise` |
| [Angers - Abbaye Toussaint (1).jpg](<https://commons.wikimedia.org/wiki/File:Angers_-_Abbaye_Toussaint_(1).jpg>) | 2011 | Selbymay | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | `site-galerie-david` |
| [Angers - Angers Loire métropole.jpg](<https://commons.wikimedia.org/wiki/File:Angers_-_Angers_Loire_m%C3%A9tropole.jpg>) | 2024 | Fab5669 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) | `public` |
| [Angers - angle rues Saint-Aignan & Saint-Paul.jpg](<https://commons.wikimedia.org/wiki/File:Angers_-_angle_rues_Saint-Aignan_%26_Saint-Paul.jpg>) | 2024 | Fab5669 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) | `moellons` |
| [Angers - centre de secours.jpg](<https://commons.wikimedia.org/wiki/File:Angers_-_centre_de_secours.jpg>) | 2024 | Fab5669 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) | `moderne` |
| [Angers - DDFiP.jpg](<https://commons.wikimedia.org/wiki/File:Angers_-_DDFiP.jpg>) | 2024 | Fab5669 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) | `public2` |
| [Angers - hôtel de ville 02.jpg](<https://commons.wikimedia.org/wiki/File:Angers_-_h%C3%B4tel_de_ville_02.jpg>) | 2024 | Fab5669 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) | `site-hotel-ville`, `dalle-angers` |
| [Angers - Logis Barrault (3)-edit.jpg](<https://commons.wikimedia.org/wiki/File:Angers_-_Logis_Barrault_(3)-edit.jpg>) | 2011 | Selbymay, retouche de MenkinAlRire | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) | `site-beaux-arts` |
| [Angers grand theatre.jpg](<https://commons.wikimedia.org/wiki/File:Angers_grand_theatre.jpg>) | 2005 | Denis Pithon | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | `site-grand-theatre` |
| [Angers-Place de la Gare.JPG](<https://commons.wikimedia.org/wiki/File:Angers-Place_de_la_Gare.JPG>) | 2009 | Suzelfe | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | `site-gare` |
| [Château d'Angers, South view 20170611 1.jpg](<https://commons.wikimedia.org/wiki/File:Ch%C3%A2teau_d%27Angers,_South_view_20170611_1.jpg>) | 2017 | DXR | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | `schiste`, `calcaire`, `forteresse` |
| [Château de Pignerolle (Eusebius).jpg](<https://commons.wikimedia.org/wiki/File:Ch%C3%A2teau_de_Pignerolle_(Eusebius).jpg>) | 2011 | Eusebius | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) | `chateau`, `site-pignerolle` |
| [Église de Saint-Mathurin.JPG](<https://commons.wikimedia.org/wiki/File:%C3%89glise_de_Saint-Mathurin.JPG>) | 2012 | Sébastien Ridé | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | `site-saint-mathurin` |
| [Façade de l'ancien hôpital Saint-Jean - Angers - 20090624.jpg](<https://commons.wikimedia.org/wiki/File:Fa%C3%A7ade_de_l%27ancien_h%C3%B4pital_Saint-Jean_-_Angers_-_20090624.jpg>) | 2009 | Sémhur | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | `site-saint-jean` |
| [Maison Adam Angers.jpg](<https://commons.wikimedia.org/wiki/File:Maison_Adam_Angers.jpg>) | 2008 | Coyau | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | `site-maison-adam` |
| [Saint-Maurice cathedral, west facade. Angers, France.jpg](<https://commons.wikimedia.org/wiki/File:Saint-Maurice_cathedral,_west_facade._Angers,_France.jpg>) | 2011 | Ввласенко | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | `site-cathedrale` |
| [Stclémentdelapl-03.JPG](<https://commons.wikimedia.org/wiki/File:Stcl%C3%A9mentdelapl-03.JPG>) | 2015 | Labiloute | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | `site-mairie-49271` |

### Poly Haven

| Source | Année | Auteur ou autrice | Licence | Motifs |
|---|---:|---|---|---|
| [Asphalt 01](<https://polyhaven.com/a/asphalt_01>) | 2022 | Dario Barresi · Charlotte Baglioni | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | `enrobe2` |
| [Asphalt 04](<https://polyhaven.com/a/asphalt_04>) | 2023 | Jenelle van Heerden · Sergej Majboroda | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | `enrobe` |
| [Cobblestone 03](<https://polyhaven.com/a/cobblestone_03>) | 2023 | Charlotte Baglioni | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | `pave` |
| [Concrete Pavement](<https://polyhaven.com/a/concrete_pavement>) | 2024 | Charlotte Baglioni | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | `dalle` |
| [Floor Pavement](<https://polyhaven.com/a/floor_pavement>) | 2022 | Dario Barresi · Charlotte Baglioni | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | `trottoir` |

## Grand Théâtre · Détail de proximité

Fab5669, [vue oblique](https://commons.wikimedia.org/wiki/File:Angers_-_grand_th%C3%A9%C3%A2tre_11.jpg) et [corps central](https://commons.wikimedia.org/wiki/File:Angers_-_grand_th%C3%A9%C3%A2tre_02.jpg), 10 juillet 2024, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Le fichier `theatre.webp` combine cinq plans redressés, une palette simplifiée et des masques d’occultation. Les parties basses derrière les obstacles sont interprétées. L’ancienne illustration est conservée en repli.
