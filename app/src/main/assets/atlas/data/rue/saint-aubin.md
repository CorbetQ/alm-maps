# Bilan du mobilier après correction sur l’avenue des Hauts de Saint-Aubin

**Angers Loire Métropole · 27 décembre 2026**

Les 29 communes réunissent **27 550 fiches**. Elles se répartissent en 27 129 fiches ponctuelles et 421 tronçons de ligne de contact. L’inventaire comprend désormais **8 887 lampadaires, 521 feux de circulation et 1 270 feux piétons**. Quinze paires de feux partagent un même pied. Les autres effectifs restent identiques. La seule commune concernée par cette révision est Angers.

## Ce que montrent les vues de l’avenue

La traversée signalée dans OSM sous l’identifiant [949427295](https://www.openstreetmap.org/way/949427295) se situe près de la plateforme du tramway. La première reconstruction figurait deux têtes piétonnes estimées. Les vues de rue montrent aussi des lampadaires et deux signaux tricolores. Le feu ouest comporte un répétiteur inférieur et partage son mât avec une tête piétonne. Le signal du côté est borde le cheminement cyclable. L’usage exact de ce dernier et l’orientation des têtes restent à vérifier auprès du gestionnaire.

| Modification | Repère local, en mètres | Appui pour la position |
|---|---|---|
| Ajout du candélabre est | −1 174,40 / −2 557,00 | Six vues et retours LiDAR |
| Ajout du candélabre nord | −1 185,92 / −2 578,67 | Six vues et retours LiDAR sur le luminaire |
| Ajout du candélabre ouest | −1 184,71 / −2 552,16 | Six vues convergentes, aucun retour LiDAR exploitable |
| Ajout du signal ouest et déplacement du feu piéton associé | −1 186,17 / −2 556,48 | Six vues et retours LiDAR |
| Ajout du signal est | −1 173,97 / −2 562,85 | Six vues et retours LiDAR |
| Déplacement du feu piéton est | −1 175,01 / −2 557,79 | Cinq vues et retours LiDAR |

Le calcul utilise trois mâts de ligne aérienne comme repères fixes. Leur position OSM a été comparée au nuage de points. Les directions observées dans six panoramas successifs permettent d’estimer conjointement la position et l’orientation de chaque caméra, puis la position des nouveaux objets. L’ajustement des directions horizontales laisse un résidu maximal de 1,6 pixel sur des panoramas de 2 048 pixels de large. Il s’agit d’une cohérence entre images, qui ne quantifie pas la précision cartographique absolue. La hauteur de 8,5 m des candélabres est compatible avec les retours sur les deux luminaires visibles au LiDAR. Elle a été reprise pour le troisième, de silhouette comparable. La restitution des bras reste indicative.

## Sources de la correction

- [Vue de repérage](https://panoramax.ign.fr/#pic=97db770f-70c8-40d4-84fc-0c6e0a457b3f) et panoramas [1947](https://panoramax.ign.fr/#pic=473c14b4-92dc-41a8-850c-35b5777f149b), [1948](https://panoramax.ign.fr/#pic=0d8ae788-6353-4e8b-8681-16807553f3a3), [1949](https://panoramax.ign.fr/#pic=0598e13b-b3dd-4081-b98d-052211bc07b0), [1950](https://panoramax.ign.fr/#pic=57c77408-636a-401e-95b2-4dc3f3554189), [1951](https://panoramax.ign.fr/#pic=b2e3e33f-4b9e-4e19-8c09-d633ac0547b9) et [1952](https://panoramax.ign.fr/#pic=696cf004-e47c-4ac8-9c04-838e7e69b270). Panoramax IGN, auteur **mw014**, prises de vue du 8 mai 2026, Licence Ouverte 2.0.
- [LiDAR HD® IGN, nuage classé 0431-6717](https://data.geopf.fr/telechargement/download/LiDARHD-NUALID/NUALHD_1-0__LAZ_LAMB93_FH_2025-06-13/LHD_FXX_0431_6717_PTS_LAMB93_IGN69.copc.laz), livraison référencée 2025-06-13. [Orthophotographie IGN du carrefour](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-63561.96597%2C6022867.13845%2C-63479.12281%2C6022938.14687&WIDTH=1120&HEIGHT=960&STYLES=), utilisée pour situer les passages, les bordures et les ombres. Consultation du 27 décembre 2026, Licence Ouverte 2.0.
- © contributeurs d’OpenStreetMap, [mât nord](https://www.openstreetmap.org/node/12031973461), [mât de rive](https://www.openstreetmap.org/node/12031973459) et [mât sud](https://www.openstreetmap.org/node/12031973460), ODbL 1.0.
