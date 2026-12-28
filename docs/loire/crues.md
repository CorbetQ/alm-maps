# Maine et Loire • Lire les emprises de crue

**La carte montre où l’eau pourrait s’étendre selon des scénarios précalculés.** Les mesures horodatées concernent les stations. Entre les stations, les contours ne constituent ni un relevé de terrain ni une prévision. Une zone sans couleur peut être inondée. Ne pas utiliser cette couche pour décider de franchir une route, d’évacuer ou de naviguer. Consulter [Vigicrues](https://www.vigicrues.gouv.fr/) et les consignes des autorités.

## Ce que représentent les chiffres

Les 23 scénarios VIGInond retenus nécessitent chacun les hauteurs **de deux stations distinctes**. Chaque seuil est relatif au zéro de sa propre échelle hydrométrique. Pour Angers, le premier scénario associe par exemple 3,00 m à Basse-Chaîne et 4,00 m à Cheffes-sur-Sarthe. Ces valeurs ne renseignent pas la profondeur de l’eau dans les rues.

| Secteur | Première station | Seconde station | Couples de hauteurs, en mètres, dans l’ordre des colonnes |
|---|---|---|---|
| Maine, 9 scénarios | [Angers Basse-Chaîne](https://www.vigicrues.gouv.fr/station/M410191050) | [Cheffes-sur-Sarthe](https://www.vigicrues.gouv.fr/station/M073061010) | 3,00 / 4,00 · 3,80 / 4,70 · 4,30 / 5,20 · 4,90 / 5,80 · 5,20 / 6,10 · 5,50 / 6,50 · 5,80 / 6,80 · 6,10 / 7,20 · 6,50 / 7,60 |
| Loire amont, 6 scénarios | [Saumur](https://www.vigicrues.gouv.fr/station/L800001020) | [Les Ponts-de-Cé](https://www.vigicrues.gouv.fr/station/L870001010) | 3,50 / 3,70 · 4,00 / 4,30 · 4,50 / 4,50 · 5,00 / 4,90 · 5,50 / 5,30 · 6,10 / 5,70 |
| Loire aval, 8 scénarios | [Montjean-sur-Loire](https://www.vigicrues.gouv.fr/station/M530001010) | [Ancenis](https://www.vigicrues.gouv.fr/station/M612001010) | 3,50 / 3,10 · 4,00 / 3,60 · 4,50 / 4,15 · 5,00 / 4,65 · 5,50 / 5,15 · 5,80 / 5,40 · 6,30 / 5,95 · 6,80 / 6,40 |

Pour chaque secteur, comparer les deux mesures récentes aux deux seuils et retenir le dernier couple atteint simultanément. Ce choix de visualisation peut sous-estimer localement l’étendue d’une crue. Les couples disponibles sont discrets. Le niveau d’eau observé peut diverger des conditions du scénario, par exemple selon le débit des affluents ou le fonctionnement des ouvrages. Une seule station ne suffit pas pour déterminer l’emprise. L’étendue calculée ne doit pas être prolongée au-delà du dernier contour ni étendue aux autres rivières par analogie.

## Origine et transformation des données

© VIGICRUES, VIGInond, [Licence Ouverte Etalab 2.0](https://github.com/etalab/licence-ouverte/blob/master/LO.md), [mentions légales](https://www.vigicrues.gouv.fr/categorie/2). Les dates de mise à jour des géométries sont le 2 octobre 2025 pour la Maine et le 15 juin 2023 ou le 12 février 2025 selon le scénario pour la Loire. L’[inventaire des emprises](emprises.csv) précise la date de chaque scénario, les codes des stations, les seuils en millimètres et les superficies avant et après simplification.

Le [service WFS de la Géoplateforme IGN](https://data.geopf.fr/wfs?service=WFS&request=GetCapabilities) diffuse les deux couches utilisées.

- Pour la Maine, les zones d’inondation potentielle (ZIP) sont extraites de [VIGINOND-DIFFUSION:zip, exemple 7989](https://data.geopf.fr/wfs?service=wfs&version=2.0.0&request=GetFeature&typename=VIGINOND-DIFFUSION%3Azip&outputFormat=application%2Fjson&cql_filter=idzip%3D7989).
- Pour la Loire, le générateur réunit les cinq classes de hauteur d’eau du type 1 des zones d’iso-classe de hauteur (ZICH) de [VIGINOND-DIFFUSION:zich, exemple 5719](https://data.geopf.fr/wfs?service=wfs&version=2.0.0&request=GetFeature&typename=VIGINOND-DIFFUSION%3Azich&outputFormat=application%2Fjson&cql_filter=idzip%3D5719). Les géométries du type 2, décrites par un intervalle unique de 0 à 9 999 999 mm, sont exclues. La couche affichée représente uniquement l’emprise des classes retenues sans distinction de profondeur.

Les contours sont découpés sur la limite d’Angers Loire Métropole fournie par l’atlas, projetés dans son repère métrique local, puis simplifiés avec préservation de la topologie à 1,6 m de tolérance et arrondis au décimètre. Les superficies servent au contrôle de la transformation dans ce repère. L’écart maximal de superficie par rapport à la géométrie découpée est de **0,0431 %**. Cet indicateur ne mesure pas l’exactitude hydraulique du modèle.

Les 244 polygones et 104 271 sommets, fermetures incluses, occupent 626 308 octets avec l’index. Chaque fichier `atlas/crues/<idzip>.bin` contient du JSON compressé en gzip. Chaque polygone conserve son anneau extérieur puis les éventuels trous. Les coordonnées alternent x vers l’est et y vers le sud en mètres dans le repère de l’atlas. Les rectangles englobants permettent d’écarter les polygones hors écran. Chaque entrée de `index.json` indique le secteur, les deux seuils **en mm**, le type de source, l’identifiant du scénario et son rectangle.

## Limites des données de fond

Aucun modèle bathymétrique ouvert et continu du lit de l’ensemble du réseau métropolitain n’a été identifié dans les catalogues consultés, notamment [Angers Loire Métropole](https://data.angers.fr/), [la Région](https://data.paysdelaloire.fr/), [data.gouv.fr](https://www.data.gouv.fr/) et les [levés bathymétriques du Shom](https://services.data.shom.fr/INSPIRE/wfs?service=WFS&version=2.0.0&request=GetCapabilities). Les emprises exactes des 14 campagnes du Shom renvoyées par la recherche rectangulaire ne croisent pas le territoire. Cette recherche laisse ouverte la possibilité d’obtenir d’autres levés auprès des gestionnaires. Une fréquence d’apparition de l’eau en surface, une hauteur à la station et une altitude du fond sont trois grandeurs distinctes.

## Reproduire et contrôler

Depuis la racine du dépôt, après installation des données de l’atlas dont `app/src/main/assets/atlas/data/territoire.json`, utiliser Python 3.11 ou ultérieur avec NumPy et Shapely 2.1 ou ultérieur (GEOS 3.12+).

```sh
python3 outils/loire/crues.py /tmp/alm-viginond
cp /tmp/alm-viginond/emprises.csv docs/loire/emprises.csv
python3 tests/emprises_crues.py
```

Le premier argument désigne un cache de réponses WFS. Utiliser un dossier vide pour demander une nouvelle extraction. Le générateur vérifie les unités, les références aux stations, le droit de diffusion, le nombre de résultats et la validité des géométries. La sélection des identifiants est explicite et doit être revue lors d’une nouvelle publication du catalogue. Le contrôle hors ligne relit les fichiers embarqués et vérifie leur concordance avec l’inventaire, les seuils, les fermetures d’anneaux, les rectangles, les surfaces et le nombre de sommets.

## Références altimétriques des stations locales

Le [référentiel hydrométrique Hub’Eau](https://hubeau.eaufrance.fr/api/v2/hydrometrie/referentiel/stations?bbox=-0.95,47.25,-0.25,47.65&en_service=true&size=200) fournit la cote du zéro. Les fiches HydroPortail ci-dessous précisent le système de référence associé à chaque échelle active.

| Station et fiche HydroPortail | Zéro de l’échelle | Début de validité | Système indiqué |
|---|---:|---|---|
| [Maine • Angers Basse-Chaîne](https://www.hydro.eaufrance.fr/stationhydro/M410191050/fiche) | 13,66 m | 08/07/2011 | Système altimétrique inconnu |
| [Maine • Angers Haute-Chaîne](https://www.hydro.eaufrance.fr/stationhydro/M410191040/fiche) | 13,66 m | 08/07/2011 | Système altimétrique inconnu |
| [Loire • Les Ponts-de-Cé](https://www.hydro.eaufrance.fr/stationhydro/L870001010/fiche) | 15,33 m | 01/01/1990 | IGN 1969 |
| [Aubance • Soulaines-sur-Aubance, Charuau](https://www.hydro.eaufrance.fr/stationhydro/M501421020/fiche) | 21,03 m | 01/11/1981 | IGN 1969 |

La cote de l’eau au droit d’une échelle s’obtient en ajoutant la hauteur mesurée en mètres à la cote du zéro. Aux Ponts-de-Cé, une hauteur de 1,20 m donnerait 16,53 m NGF-IGN69. À Angers, le rattachement au NGF reste à confirmer. Cette conversion locale ne permet de déduire ni la profondeur de la rivière ni l’altitude de sa surface en un autre lieu.

## Occurrence historique de l’eau en surface

**Source: EC JRC/Google** • [JRC Global Surface Water v1.4](https://developers.google.com/earth-engine/datasets/catalog/JRC_GSW1_4_GlobalSurfaceWater), couche « occurrence », 1984–2021. Cette couche donne la fréquence de détection d’eau de surface à partir des images Landsat, à une résolution nominale de 30 m. Des cours d’eau étroits ou sous couvert végétal peuvent être absents. Cette observation historique ne mesure pas le niveau actuel.

Les [conditions de diffusion du JRC](https://global-surface-water.appspot.com/download) autorisent la réutilisation gratuite dans le cadre du programme Copernicus et précisent les mentions et citations attendues. Référence scientifique de la méthode publiée par Jean-François Pekel, Andrew Cottam, Noel Gorelick et Alan S. Belward, « High-resolution mapping of global surface water and its long-term changes », *Nature* 540, 418–422 (2016), [doi:10.1038/nature20584](https://doi.org/10.1038/nature20584).

## Fonctionnement sur Android

La commande **Couches et commandes → Rivières et crues** est aussi disponible via le bouton en forme de vagues en haut de la page Affichage. **Stations** affiche les relevés des quatre stations de l’agglomération et de six stations voisines. Un point sur la carte est disponible pour les quatre stations situées dans l’agglomération.

Le client Android consulte [le service officiel](https://www.vigicrues.gouv.fr/services/observations.json) toutes les cinq minutes au premier plan. La requête de détail porte sur la série H, en mètres, au format simple. Après le premier chargement, l’index des dates évite de relire les séries inchangées. Un indicateur donne l’heure de la consultation et chaque carte présente l’heure de la mesure. La tendance horaire retient le relevé le plus proche de chaque heure, à vingt minutes près. Les trous de mesure restent vides.

- À plus de 90 minutes, la valeur est signalée comme ancienne et n’alimente plus la carte de crue. Deux mesures séparées de plus de 30 minutes ne sont pas associées. Les hauteurs aux stations ont des zéros distincts et les valeurs négatives sont possibles.
- Le fond coloré en bleu correspond au dernier palier dépassé simultanément, secteur par secteur. Un seuil non atteint, des données manquantes ou l’absence de modélisation ne garantissent pas l’absence de danger.
- En simulation, le bandeau et les contours changent de couleur. Le scénario sélectionné remplace l’ensemble des emprises automatiques. La croix rétablit le calcul courant. Une réponse de chargement en retard est ignorée.
- Les emprises sont dessinées sur le sol en plan et en survol. En promenade, un changement d’emprise demande la mise à jour de la scène dès la fin du calcul en cours. Le calcul d’itinéraires n’exploite pas ces zones.

## Fabriquer les fonds

Le script [fonds.py](../../outils/loire/fonds.py) prend en entrée la tuile d’occurrence JRC v1.4 dont il vérifie l’empreinte. Depuis la racine du dépôt, après installation des données de l’atlas, exécuter `python outils/loire/fonds.py occurrence_10W_50Nv1_4_2021.tif` avec Node, Pillow, NumPy, SciPy et rasterio. Le fichier est disponible sur [le serveur de diffusion](https://storage.googleapis.com/global-surface-water/downloads2021/occurrence/occurrence_10W_50Nv1_4_2021.tif).

Le calcul assemble 10 201 géométries d’eau des tuiles de plan au niveau 14. Une même rivière traverse plusieurs tuiles. Ce chiffre ne compte donc pas les rivières. Le calcul par distance aux berges utilise un masque commun pour limiter les coutures. Les 62 textures WebP contiennent le dégradé et une marge de raccord. Les petits cours d’eau cartographiés par un seul axe conservent une largeur illustrative. Le moteur ne crée pas de profondeur sous-marine. Les points GPS ne sont envoyés ni à Vigicrues ni à Irigo.

## Continuité des observations

L’application utilise directement [l’adresse finale du service Vigicrues](https://www.vigicrues.gouv.fr/services/observations.json/index.php?CdStationHydro=M410191050&GrdSerie=H&FormatSortie=simple), sans dépendre de la redirection HTTP 302 de l’adresse courte. Un premier essai sur Android a montré que l’écran restait disponible même lorsque cette redirection empêchait l’accès aux observations. Le test d’installation vérifie maintenant la présence d’au moins un relevé récent dans l’interface.

Si une série est absente ou trop ancienne, une requête groupée ne portant que sur les codes concernés consulte [Hub’Eau, Hydrométrie](https://hubeau.eaufrance.fr/page/api-hydrometrie). Les valeurs H du réseau hydrométrique national sont en millimètres dans cette API. Les deux sources partagent les mêmes codes de station et les mêmes règles de fraîcheur. Une valeur de secours n’écrase jamais un relevé plus récent. La fiche signale la source et la courbe partielle, limitée aux mesures disponibles parmi les 180 dernières observations de la requête.
