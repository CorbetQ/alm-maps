# Saint-Aubin · Vérification visuelle complémentaire

[Contrôles photographiques et 67 variantes 3D, ZIP de 11 Mo](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Saint-Aubin-2.3.0-complements.zip)

Décompressez l’archive et ouvrez **Verifications.html** dans un navigateur récent. Choisissez **Dans le complément Blender** sous **Variante** et touchez **Comparer en 3D**. Sur un téléphone, ouvrez le fichier dans le navigateur si le lecteur de fichiers masque les commandes. Avec un clavier, les flèches permettent de pivoter et de changer l’inclinaison. Les touches + et − règlent le zoom. Échap ferme la comparaison.

La galerie contient 545 vignettes de l’IGN et les 67 variantes extérieures des deux scènes Blender. Les modèles apparaissent isolés au centre. Les images couvrent une zone plus large et certains cadrages se chevauchent. Seuls les liens vers les sources nécessitent Internet. Les variantes servent à la vérification et restent séparées de l’APK 2.3.0. Les contrôles techniques du maillage n’établissent pas l’exactitude des détails architecturaux.

## Les grandes emprises de la carte

La BD TOPO embarquée comprend 165 383 emprises en service. Parmi les 7 755 sans maillage mesuré, 6 042 font moins de 20 m², 1 046 entre 20 et 99 m², 562 entre 100 et 499 m² et 105 au moins 500 m². Les classes utilisent la surface arrondie du registre. La première série du carnet montre ces 105 dernières emprises. Pour les 41 cas les plus lisibles, une variante géoréférencée est jointe dans BD-TOPO/toitures.blend. Les deux scènes du fichier partagent leur géométrie. Ces variantes couvrent 65 460 m² dans 13 communes. Le CSV contient aussi les 64 cas écartés. Les numéros g0 à g104 suivent l’ordre des surfaces décroissantes.

## Les contours à vérifier avec OpenStreetMap

Une lecture distincte a porté sur 170 752 objets surfaciques portant l’attribut building dans l’extrait régional daté du 25 décembre 2026 à 21 h 21 UTC. La sélection retient un point intérieur dans le périmètre des 29 communes et exclut notamment les valeurs explicites de chantier, projet et démolition. Les contours sont projetés dans le même repère que la carte. Pour 11 045 surfaces, la somme des intersections avec les emprises de la carte représente moins de 5 % de leur aire. Sur celles-ci, 5 294 se situent à au moins trois mètres et 440 atteignent également 100 m², selon les valeurs arrondies. Seules ces 440 sont dans la seconde série. Les numéros sont les rangs dans la liste des 11 045 écarts classés par surface, à partir de zéro.

Un objet OSM peut représenter un réservoir, un auvent, un bateau ou un ouvrage souterrain. Il peut aussi être rendu par une couche dédiée de l’application. Les écarts ne peuvent donc pas être additionnés aux 165 383 objets BD TOPO. Par exemple, la serre o211 est traitée avec Métamorphose. Les examens du relief et des photos ont conduit à isoler 26 variantes dans OSM/complements.blend, dont les quatre îlots commerciaux de L’Atoll.

## Estimation de la hauteur

La grille est le MNS LiDAR HD IGN métrique en Lambert-93. Une bande interne de 1,25 m est écartée pour limiter les effets de bord. Le niveau du sol est approché par le 20ᵉ percentile des valeurs dans une couronne située entre 1,5 et 5 m à l’extérieur du contour. Les hauteurs aux 10ᵉ, 50ᵉ et 90ᵉ percentiles sont rapportées à cette référence. La mesure exige plus de 15 cellules valides de chaque côté, plus de 83 % à l’intérieur et plus de 75 % dans la couronne.

| Classe | Critère | Objets |
|---|---|---:|
| Relief net | 10ᵉ percentile à 2 m ou davantage | 100 |
| Relief faible | Médiane inférieure à 1,5 m | 249 |
| Relief variable | Autres valeurs calculables | 73 |
| Données insuffisantes | Couverture trop faible | 18 |

Les arbres, les ombres, les toits voisins, les dates de prise de vue et les secteurs floutés peuvent expliquer des écarts. La classe « relief net » ne suffit pas à confirmer un bâtiment. Les six tours rapprochées signalées dans la notice OSM emploient une couronne élargie pour la maquette. Les valeurs de contrôle initiales restent dans le CSV.

## Sources et données

- © IGN, BD TOPO, BD ORTHO et LiDAR HD, [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Vignettes produites à partir des 545 extraits demandés au service Géoplateforme. Les requêtes d’origine sont dans les CSV. Les images sont séparées des fichiers Blender.
- © [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright). Les données dérivées du dossier OSM sont mises à disposition sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Le CSV renvoie aux objets d’origine. Contours.json contient pour chaque cas le numéro, la fiche, les mesures initiales et les anneaux extérieurs en mètres dans le repère local de la carte, X est, Y sud, origine 47,47° N et 0,555° O.
- [Périmètres des communes](https://geo.api.gouv.fr/epcis/244900015/communes?fields=nom,code,contour) et [méthode de contrôle IGN](https://github.com/CorbetQ/alm-maps/tree/v2.3.0/docs/saint-aubin/controle).
