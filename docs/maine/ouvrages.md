# Maine 2.6.0 · Ponts et carrefours dénivelés

## Comparaison des trois têtes de pont

Les liens donnent des cadrages IGN de 120 m de côté. Le fond BD ORTHO de la Géoplateforme peut évoluer. Les géométries utilisent les axes OpenStreetMap et les profils de l’atlas dans le repère métrique local. Les cotes et largeurs corrigées décrivent le modèle, sans valeur de relevé topographique.

| Ouvrage et vue aérienne | Défaut reproduit | Correction |
| --- | --- | --- |
| [Jean-Moulin](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-60825.18303%2C6022143.74015%2C-60647.66198%2C6022321.26120&WIDTH=648&HEIGHT=648&STYLES=) | Anneau à facettes, coupures transversales piétonnes sur les sorties, glissières dans le carrefour. | Recalage des trois axes sur ouvrage de l’anneau au centre local (708,6 m, −2 097,8 m), rayon intérieur 19,36 m, extérieur 27,76 m. Deux accès se raccordent progressivement au sol. Les deux branches du pont occupent ensemble les 9 m de chaussée au point de séparation. La D323 demeure visible dans la trémie. |
| [Basse-Chaîne](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-62709.86490%2C6019066.70852%2C-62532.34385%2C6019244.22958&WIDTH=648&HEIGHT=648&STYLES=) | Deux axes partaient du même milieu de la chaussée de 10 m. Le revêtement se rétrécissait brusquement. Plusieurs prolongements de chemins traversaient les files. | Départ des branches sur deux sections adjacentes de 7,5 et 2,5 m, puis raccord progressif sur 22 et 16 m. Interruption de la matière piétonne sur les voies, ajout de bandes et ajustement des quatre feux piétons. |
| [Haute-Chaîne](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&CRS=EPSG%3A3857&BBOX=-61760.12726%2C6020288.64512%2C-61582.60620%2C6020466.16618&WIDTH=648&HEIGHT=648&STYLES=) | Le haut du mur de rive traversait les trois files. | Ouverture sur la largeur de la culée dans les deux collections, quai et mobilier. Départ des branches sur des sections de 6 et 3 m. |

## Contrôles sur l’ensemble de l’agglomération

Le calcul porte sur les 849 axes de franchissement, les 184 tabliers et leurs accès dans `data/ouvrages.bin`. En plan détaillé, survol et promenade, le moteur exploite le même profil corrigé. Les sections recoupées sont conservées dans les données sources pour maintenir le graphe de circulation et les cheminements piétons.

La grille de recherche de 16 m confronte les axes des cheminements et les deux rives des tabliers aux chaussées supérieures et aux raccordements motorisés. Les points sont espacés de 52 cm au plus. Une différence de cote de plus de 1,05 m exclut une collision, sauf pour la ligne de mur dépourvue de cote propre. Le moteur mémorise les intervalles en abscisse et les transmet au calcul du relief.

- 83 sections piétonnes sur pont et 31 sections piétonnes d’accès en conflit sont retirées du revêtement.
- 764 intervalles de rive sont protégés contre le dessin d’une barrière dans les voies, dont 339 sur les tabliers. Certains étaient déjà neutralisés par les règles de rive commune.
- Trois segments de mur sont interrompus. Les 31 bandes piétonnes sont projetées à la hauteur du tablier suivant les traversées identifiées sur les vues de Jean-Moulin et de Basse-Chaîne.
- Les deux bords et la ligne de partage des trois branches corrigées coïncident à moins de 0,05 mm dans le calcul. Ce chiffre mesure la continuité numérique interne.

Reproduire les tests avec `node tests/maine-ouvrages.mjs`, `node tests/ouvrages.mjs` et `node tests/rocade-ouvrages.mjs`. Cadrages de contrôle en coordonnées locales et angles en radians, dans l’ordre x, y, échelle, inclinaison, rotation.

| Jean-Moulin | Basse-Chaîne | Haute-Chaîne |
| --- | --- | --- |
| 707, −2097, 10.22, 0.70, 2.80 | −567, −17, 12.2, 0.45, 0.83 | 75, −843, 7, 0.82, 0.22 |

Les trois cadrages ont bénéficié d’une lecture visuelle ciblée. Le contrôle métropolitain des autres ouvrages est géométrique. Une section supprimée en entier au droit d’un croisement peut laisser un court retrait de bordure. Le détail des îlots, les hauteurs sous ouvrage, les raccordements en terrain naturel et les positions des feux restent des restitutions à vérifier sur place.

Sources © IGN, BD ORTHO et données altimétriques de l’atlas, Licence ouverte Etalab 2.0. © Les contributeurs d’OpenStreetMap, ODbL.

## D82 à Loire-Authion

Le tablier OpenStreetMap 1000866801 apparaît une seule fois dans le fichier des ouvrages, avec un raccordement de chaque côté. Dans la cellule de sols `11_-3.bin`, les enregistrements 21649 et 21650 ont les cinq mêmes sommets, la même largeur de 6,1 m et le même étage. Le filtre de sélection ne conserve que le premier dans l’inventaire de rendu. Une section distincte du même axe est conservée. Le test de non-régression lit directement les deux jeux de données.
