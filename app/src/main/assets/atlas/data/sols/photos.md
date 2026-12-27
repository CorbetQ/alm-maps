# Marquages de chaussée et vues de rue

## Ce que montre la carte

Les relevés locaux couvrent **363 fenêtres de 300 m de côté** réparties dans les 29 communes. Ces fenêtres disjointes représentent 32,67 km² de scènes, dont seules les chaussées retenues sont analysées. Le choix favorise les traversées rapprochées, les carrefours à feux, les changements de file et les échangeurs. La couverture reste partielle. Un tronçon sans trace détectée peut porter de la peinture.

Le croisement des bandes blanches avec les données OpenStreetMap fait ressortir **3 888 axes ou fragments de traversée** sur 3 748 identifiants. Une traversée de deux chaussées séparées peut compter plusieurs fragments. Une concordance géométrique ne prouve ni la conformité du marquage ni sa présence aujourd’hui.

## Du cliché à la texture

Le traitement lit la BD ORTHO® dans le système EPSG:3857 à un pas de 15 cm dans le repère local de la carte. Cet échantillonnage ne garantit aucune précision de localisation. Chaque extrait de 2 000 × 2 000 pixels porte sur un carré de 300 m. Le masque des chaussées suit les axes et les largeurs attribuées aux routes dans l’atlas, avec un retrait de 10 cm par rive. Des exclusions limitent les superpositions avec les tabliers et les portails de tunnel.

Sur chaque pixel suffisamment clair et peu coloré, le calcul compare l’intensité à celle du revêtement des deux côtés, dans huit directions. Il conserve les crêtes lumineuses fines, puis examine la longueur, l’épaisseur, la saturation et la forme des composantes connexes. Au droit des traversées connues, une seconde lecture recherche au moins trois crêtes présentant des espacements réguliers sur l’axe piéton. Les traits suivent les pixels détectés. Leur restitution utilise trois nuances de blanc et de jaune et cinq niveaux d’opacité pour les rendre lisibles sur le fond illustré. Les teintes restent approximatives.

L’ensemble comprend 4 605 635 pixels classés, dont 1 235 en teintes jaunes, dans 4 909 915 octets de PNG indexés. Les bandes claires constituent l’essentiel du signal. Le seuil chromatique peut confondre de la peinture colorée et des objets clairs. Le liseré des bordures, les portiques, les ombres, les véhicules et l’usure peuvent laisser des faux positifs ou des lacunes. Les chaussées dessinées à partir de largeurs estimées peuvent tronquer les bandes latérales ou un îlot hachuré. Les symboles fins, notamment les pointes des flèches et les vélos, peuvent rester incomplets.

## Contrôle

Un examen visuel sur **27 fenêtres** compare des extraits de l’orthophoto avec le résultat sur un fond de chaussées simplifié. Ce contrôle par sondage ne vérifie pas chaque trait. Les passages de la place Monprofit sont bien lisibles. À la jonction de la D 775 à Avrillé, des chevrons sont tronqués par la largeur du masque. À la Basse-Chaîne, une ligne jaune se distingue au premier plan sur le cliché du 20 juin 2026. Le relevé aérien ne permet pas de confirmer cette ligne au même endroit. Les dix vues de rue servent de repères de comparaison. Elles n’alimentent pas le calcul des pixels de peinture.

Les coordonnées des vues proviennent des métadonnées Panoramax. L’azimut est fourni en degrés depuis le nord, dans le sens horaire. La précision des positions et du cap varie avec l’appareil. Les vignettes de 500 × 300 pixels sont les fichiers publics fournis par Panoramax. L’examen visuel n’y a relevé aucune plaque lisible ni aucun visage identifiable.

## Crédits

- © IGN, [BD ORTHO®](https://www.data.gouv.fr/datasets/bd-ortho-r), [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Service WMS 1.3.0 de la Géoplateforme, couche `ORTHOIMAGERY.ORTHOPHOTOS`, consultée le 27 décembre 2026. Les acquisitions aériennes peuvent être antérieures aux travaux et aux photographies de rue.
- Axes de chaussée et traversées © [contributeurs d’OpenStreetMap](https://www.openstreetmap.org/copyright), [extrait Geofabrik des Pays de la Loire](https://download.geofabrik.de/europe/france/pays-de-la-loire.html) du 25 décembre 2026, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- Dix clichés © mw014 via [Panoramax IGN](https://panoramax.ign.fr/), [Licence Ouverte 2.0](https://alliance.numerique.gouv.fr/licence-ouverte-open-licence/). Dates de prise de vue indiquées ci-dessous.

| Repère | Commune | Cliché | Azimut | Position du photographe (lon, lat) |
|---|---|---|---:|---|
| [Rue du Maine et rue de Buffon](https://panoramax.ign.fr/api/collections/f0957ab5-fc77-49b1-8b11-85ab36470524/items/45e55166-2850-4826-893b-bd508f23be83) | Angers | [2026-06-13](https://panoramax.ign.fr/api/pictures/45e55166-2850-4826-893b-bd508f23be83/thumb.jpg) | 36° | -0.5490265, 47.4760908 |
| [Rue du Mail](https://panoramax.ign.fr/api/collections/7ae22626-e042-47fb-b56e-15c928c20a5d/items/17c5b5ca-bb7f-4342-9364-445e9e748356) | Angers | [2026-05-08](https://panoramax.ign.fr/api/pictures/17c5b5ca-bb7f-4342-9364-445e9e748356/thumb.jpg) | 290° | -0.5471254, 47.4713997 |
| [Quai Félix-Faure](https://panoramax.ign.fr/api/collections/cbf0ff5f-34b0-4611-b3bb-15ee565d3793/items/d0281296-a6ea-4618-9677-3cb9a9499fb6) | Angers | [2026-04-19](https://panoramax.ign.fr/api/pictures/d0281296-a6ea-4618-9677-3cb9a9499fb6/thumb.jpg) | 31° | -0.5532869, 47.4773441 |
| [Pont de la Basse-Chaîne](https://panoramax.ign.fr/api/collections/bad546be-9c9a-48c8-951e-971441c3824c/items/0e8f9255-0494-40ec-b375-7f6e7d2dd2b9) | Angers | [2026-06-20](https://panoramax.ign.fr/api/pictures/0e8f9255-0494-40ec-b375-7f6e7d2dd2b9/thumb.jpg) | 297° | -0.5621548, 47.4701124 |
| [Avenue des Hauts-Saint-Aubin](https://panoramax.ign.fr/api/collections/b5cebaf5-df0e-43a3-b6ba-c2431c9d701e/items/d2c4286f-fdc9-4565-b67d-72291deb7bc0) | Angers | [2026-05-08](https://panoramax.ign.fr/api/pictures/d2c4286f-fdc9-4565-b67d-72291deb7bc0/thumb.jpg) | 152° | -0.5707895, 47.4930384 |
| [A11 · Entrée est](https://panoramax.ign.fr/api/collections/b2bb5c93-1bfd-459c-aac9-2d01d99572f9/items/98d7fdba-cb2a-4579-8206-d7beb4814e8d) | Angers | [2026-05-15](https://panoramax.ign.fr/api/pictures/98d7fdba-cb2a-4579-8206-d7beb4814e8d/thumb.jpg) | 244° | -0.570059, 47.4940483 |
| [Bretelle de la D 775](https://panoramax.ign.fr/api/collections/b2bb5c93-1bfd-459c-aac9-2d01d99572f9/items/bdee45c6-9623-4433-940c-e07ab2c7761a) | Avrillé | [2026-05-15](https://panoramax.ign.fr/api/pictures/bdee45c6-9623-4433-940c-e07ab2c7761a/thumb.jpg) | 352° | -0.6227602, 47.4948679 |
| [Chemin du Champ des Martyrs](https://panoramax.ign.fr/api/collections/b5cebaf5-df0e-43a3-b6ba-c2431c9d701e/items/8c2b5b0e-3cf7-435a-bfe4-4f333203b136) | Avrillé | [2026-05-08](https://panoramax.ign.fr/api/pictures/8c2b5b0e-3cf7-435a-bfe4-4f333203b136/thumb.jpg) | 52° | -0.5779323, 47.4925989 |
| [Jonction A11 et A87](https://panoramax.ign.fr/api/collections/48315517-4cf7-4c45-8f4a-200670d1af89/items/eea3c934-7960-4be6-a600-b2b08f419ee6) | Écouflant | [2026-05-08](https://panoramax.ign.fr/api/pictures/eea3c934-7960-4be6-a600-b2b08f419ee6/thumb.jpg) | 270° | -0.5023906, 47.5023339 |
| [A87 · Bretelle](https://panoramax.ign.fr/api/collections/b2a52fd9-a2ab-43bd-893f-9f365b605274/items/3ddffb69-6b6c-4269-b0d3-731e3e4ee17f) | Saint-Barthélemy-d'Anjou | [2026-06-20](https://panoramax.ign.fr/api/pictures/3ddffb69-6b6c-4269-b0d3-731e3e4ee17f/thumb.jpg) | 33° | -0.5148232, 47.4680267 |

## Extraits aériens de contrôle

| Secteur | Extrait WMS | Centre du détail (lon, lat) |
|---|---|---|
| Place Monprofit · Angers | [m065](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-63388.88294%2C6019547.49471%2C-62945.08030%2C6019991.29735&WIDTH=2000&HEIGHT=2000&STYLES=) | -0.5675848, 47.4743566 |
| Rue du Maine × rue de Buffon · Angers | [m004](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-61365.14291%2C6019867.03261%2C-60921.34027%2C6020310.83525&WIDTH=2000&HEIGHT=2000&STYLES=) | -0.5489933, 47.4761441 |
| Rue du Mail · Angers | [mairie](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-61152.11764%2C6019121.44418%2C-60708.31501%2C6019565.24682&WIDTH=2000&HEIGHT=2000&STYLES=) | -0.5472126, 47.4714193 |
| A87 · Saint-Barthélemy-d’Anjou | [m019](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-57530.68811%2C6018588.88101%2C-57086.88548%2C6019032.68365&WIDTH=2000&HEIGHT=2000&STYLES=) | -0.514694, 47.4681584 |
| A11 · secteur de Troussebouc | [m100](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-76862.73104%2C6018375.85575%2C-76418.92841%2C6018819.65839&WIDTH=2000&HEIGHT=2000&STYLES=) | -0.6873733, 47.4675116 |
| Moulin Marcille · Les Ponts-de-Cé | [m018](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-56998.12495%2C6013582.78725%2C-56554.32231%2C6014026.58989&WIDTH=2000&HEIGHT=2000&STYLES=) | -0.5100295, 47.4376507 |
| Hauts-Saint-Aubin · Angers | [a11](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-63653.68518%2C6022828.67555%2C-63209.88254%2C6023272.47819&WIDTH=2000&HEIGHT=2000&STYLES=) | -0.5706945, 47.4929649 |
| Basse-Chaîne · Angers | [basse](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-62803.06346%2C6018911.37760%2C-62359.26082%2C6019355.18024&WIDTH=2000&HEIGHT=2000&STYLES=) | -0.5622426, 47.4701617 |
