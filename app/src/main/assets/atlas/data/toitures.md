# Les toitures du centre d’Angers

## Du nuage de points au maillage

Les quatre dalles de 1 km² du [LiDAR HD de l’IGN](https://www.data.gouv.fr/datasets/lidar-hd/) couvrent un carré de 2 km de côté autour du château, de la cathédrale et des quais. Le levé du 14 janvier 2025, mission 24LHDFH2, a été publié dans l’édition du 13 juin 2025. Les coordonnées sont en Lambert-93 et les altitudes dans le système IGN69. Les données IGN sont diffusées sous Licence Ouverte 2.0.

Les quatre dalles contiennent 83 659 699 retours laser, dont 24 158 963 classés « bâtiment ». Dans la seule emprise de la chapelle et du logis royal du château, des retours non classés ont aussi été retenus après contrôle de la surface. Les retours classés « bâtiment » y couvraient moins de 9 % de la grille fine.

Le calcul conserve les points hauts par cellule de 50 cm, ou de 25 cm pour 88 objets détaillés, dont les monuments. Le traitement atténue les points isolés et relie les sommets par des triangles contraints aux contours de la BD TOPO®. De nouveaux sommets sont ajoutés en priorité là où la surface s’écarte le plus du relevé. Les coordonnées et altitudes finales sont arrondies au décimètre.

Sur 7 257 objets bâtis entièrement inclus dans le carré, 6 724 ont reçu une toiture triangulée. Sur les 533 restants, le [modèle de surface](mns/sources.md) apporte 329 toitures supplémentaires. Le modèle conserve une représentation simplifiée pour les 204 autres objets. Les 27 fichiers de toiture issus du nuage classé totalisent 3,95 Mo compressés, 383 777 sommets et 622 082 triangles.

## Fidélité après décodage

Le contrôle compare les altitudes du maillage final aux maxima des cellules LiDAR retenues, avant filtrage des points isolés. Il porte sur les cellules communes aux deux surfaces après arrondi des sommets. Les 11 822 cellules de bordure qui ne recouvrent plus le maillage ont été exclues. Ces résultats mesurent la fidélité à la source ayant servi à la reconstruction. Une campagne de terrain indépendante serait nécessaire pour en vérifier l’exactitude réelle.

| Secteur | Cellules comparées | Écart absolu moyen | Écart inférieur à 0,70 m |
|---|---:|---:|---:|
| Ensemble du carré | 4 317 605 | 0,27 m | 94,03 % |
| Château, 10 objets | 76 067 | 0,15 m | 98,11 % |
| Cathédrale, 7 objets | 39 244 | 0,39 m | 93,80 % |

Les 17 tours du château ont été repérées à la fois dans les empreintes et dans le nuage de points. Les deux flèches de la cathédrale atteignent 119,9 et 122,9 m d’altitude IGN69. Le couronnement central atteint 106,3 m. Ces altitudes se rapportent au niveau de référence national.

Une surface par sommet horizontal ne restitue pas les surplombs, les sous-faces et les détails verticaux des façades. Sur le seul corps des tours de la cathédrale, les fortes pentes portent l’écart moyen à 1,74 m. La végétation, les échafaudages, le décalage entre les empreintes et les toits ainsi que les changements depuis le vol peuvent modifier l’aspect local du modèle.

## Dalles sources

- [0431-6714, château](https://data.geopf.fr/telechargement/download/LiDARHD-NUALID/NUALHD_1-0__LAZ_LAMB93_FH_2025-06-13/LHD_FXX_0431_6714_PTS_LAMB93_IGN69.copc.laz)
- [0432-6714, cathédrale](https://data.geopf.fr/telechargement/download/LiDARHD-NUALID/NUALHD_1-0__LAZ_LAMB93_FH_2025-06-13/LHD_FXX_0432_6714_PTS_LAMB93_IGN69.copc.laz)
- [0431-6715, nord-ouest](https://data.geopf.fr/telechargement/download/LiDARHD-NUALID/NUALHD_1-0__LAZ_LAMB93_FH_2025-06-13/LHD_FXX_0431_6715_PTS_LAMB93_IGN69.copc.laz)
- [0432-6715, nord-est](https://data.geopf.fr/telechargement/download/LiDARHD-NUALID/NUALHD_1-0__LAZ_LAMB93_FH_2025-06-13/LHD_FXX_0432_6715_PTS_LAMB93_IGN69.copc.laz)
