# Grand-Maine · les raccords de voirie

[Rapport PDF](../versions/2.5.0-Grand-Maine.pdf) · [Comparateur hors ligne](https://github.com/CorbetQ/alm-maps/releases/download/v2.5.0/Angers-Loire-Carte-2.5.0-Comparateur.html) · [Cadrages et sources](cadrages.csv)

Le comparateur contient 44 paires de vues à cadrage demandé identique entre AquaVita et Grand-Maine. Les 15 premiers cadrages présentent des ouvrages et des cas détaillés. Les 29 suivants donnent un point de contrôle par commune, y compris les rues où la différence est discrète. En promenade, le moteur choisit le niveau de la chaussée. Ouvrir le HTML téléchargé dans un navigateur. Les 36 vues IGN sont intégrées, les liens vers les photographies de rue renvoient à leur hébergeur.

[Recherche par rue, cahier des 29 communes et résultats complémentaires](../../versions/controles/Grand-Maine/README.md)

## Étendue du contrôle

| Inventaire | Résultat et interprétation |
|---|---|
| [Axes](axes.csv.gz) et [communes](communes.csv) | 33 383 axes motorisés des tuiles de sol, dont les voies de service. Longueur cumulée de 3 906,26 km. Les deux sens séparés comptent chacun. Une voie peut être découpée en plusieurs tronçons. |
| [217 dalles IGN](dalles.csv) | Trois traces à 1 m par pixel, sur l’axe et de chaque côté à 27 % de la largeur estimée, avec un déport compris entre 0,70 et 3 m. Les 2 175 415 positions sont espacées au maximum de 1,90 m. |
| [Mesures de peinture](peinture.csv.gz) et [vues IGN détaillées](ortho-detail.csv) | 50 352 profils de contraste sur 50 357 objets. 998 emprises à 15 cm par pixel, dont 961 avec des traits. Le registre conserve aussi les cinq éléments sans mesure. |
| [Photographies de rue](photos.md) | 194 300 prises de vue indexées et 291 examinées. 14 références municipales complémentaires. La proximité d’une photo à 15 m couvre 26,15 % de la longueur et ne garantit pas la visibilité de la route. |
| [Jonctions et giratoires](chaussees.md) | 2 080 surfaces pour 1 276 nœuds. Les statistiques de largeur et les corrections locales sont séparées. |
| [Ponts, tunnels et auvents](ouvrages.md) | 1 762 extrémités, avec sources et niveau de vérification. |

## Traiter les traits en double

Les peintures relevées restent prioritaires. Les trois superpositions dont l’écart latéral est inférieur à 21,5 cm et qui satisfont le critère de recouvrement sont masquées dans le dessin. Les données originales restent consultables. Les lignes calculées réservent aussi les vides entre tirets mesurés consécutifs. Le changement de tuile ne doit pas réinitialiser la cadence.

La reconstruction des 685 axes rapides unidirectionnels en surface produit 110 896 sections et 387 joints réciproques. Les voies de circulation et les raccordements de bretelles utilisent la même géométrie pour les rives et les traits axiaux. Les réservations au voisinage d’une fourche et les 573 emprises d’approche de pont réduisent les superpositions. Les tracés de trois insertions à Beaucouzé, Mûrs-Erigné et Verrières-en-Anjou sont ajustés spécifiquement sur la photographie. La position des axes du calcul d’itinéraires est conservée.

## Reproduire les contrôles

Les fichiers CSV utilisent le point-virgule et UTF-8. La clé de rapprochement des tronçons est `uid`. Les coordonnées x et y sont celles du moteur local, en mètres de Mercator corrigés à la latitude 47,47°, origine 47,47° N et 0,555° O, y positif vers le sud. Les fichiers des dalles utilisent Lambert-93. Les journaux donnent les adresses des vues et leurs empreintes. L’orthophotographie du service courant peut changer de millésime.

Depuis la racine du dépôt, exécuter `python3 tests/rocade.py`, puis les tests Node `tests/chaussees.mjs`, `tests/corridors.mjs`, `tests/reservations.mjs` et `tests/rocade-ouvrages.mjs`. Le script de vérification des index photos est dans [outils/rocade/photos](../../outils/rocade/photos/). Les scripts d’analyse [aérienne](../../outils/rocade/aerien.py) et [photométrique](../../outils/rocade/peinture.py) utilisent les images d’origine, les contours communaux et les catalogues locaux indiqués dans leurs en-têtes. Ils nécessitent NumPy, Shapely 2, Pillow et pyproj. Les caches complets ne font pas partie de l’APK.

Les positions masquées par un arbre, un véhicule ou une autre route restent incertaines. Des ruptures de rive, des passages incomplets et des différences de largeur peuvent subsister. Les chemins non motorisés ne font pas partie du décompte des 33 383 axes. Les franchissements incluent aussi les ouvrages piétons et ferroviaires de l’atlas.

Cartographie © Angers Loire Métropole, IGN BD TOPO® et BD ORTHO® sous Licence ouverte 2.0. Données dérivées © contributeurs OpenStreetMap sous ODbL. Photographies Panoramax liées avec leurs attributions dans le registre. Aucun cliché de rue tiers n’est embarqué dans ce comparateur.
