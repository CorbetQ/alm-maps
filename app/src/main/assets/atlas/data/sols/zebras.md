# Bandes piétonnes du mode illustré

## Couverture

Le tracé simplifié comprend **19 356 bandes regroupées en 3 457 portions de traversée**, soit 88,9 % des 3 888 portions associées à des masques aériens. Ces portions représentent 3 360 identifiants OpenStreetMap sur 320 fenêtres. Les 431 portions restantes conservent le masque brut. Cette proportion porte sur la sélection analysée et ne mesure pas l’exhaustivité du réseau métropolitain.

| Fenêtre de 300 m | Portions tracées | Bandes |
| --- | ---: | ---: |
| Rue du Maine et rue de Buffon, m004 | 30 sur 30 | 179 |
| Place Monprofit, m065 | 23 sur 25 | 162 |
| Rue du Mail, mairie | 19 sur 24 | 115 |

## Méthode et contrôles

Dans chaque fenêtre, le calcul combine l’axe piéton d’OpenStreetMap, le masque de peinture et la luminance de la photographie aérienne. Il essaie plusieurs orientations proches de l’axe pour repérer des séries d’au moins trois crêtes parallèles. Un second passage mesure les contrastes autour de la ligne médiane du groupe pour retrouver les bandes tronquées par le masque routier.

La position de chaque bande suit un pic de contraste. Le dessin applique une orientation commune et rapproche les dimensions de chaque rectangle des médianes de son groupe pour lisser les effets de flou. Les médianes des estimations par groupe sont de 3,15 m de longueur, 0,50 m de largeur et 1,01 m entre centres. Une bande manquante n’est pas interpolée à partir du seul rythme des bandes voisines.

Les filtres portent sur les dimensions, le contraste, l’appui du masque, les écarts entre bandes et les fortes divergences d’orientation. En cas de chevauchement, le groupe au score le plus faible est écarté. La vérification finale confirme la validité géométrique de tous les quadrilatères, l’absence d’intersection et le rattachement univoque aux clés de l’index.

Les planches qc/z-m004.png et qc/z-m065.png juxtaposent le cliché et les tracés de contrôle en turquoise. Le carrefour Maine–Buffon compte 22 bandes relevées sur quatre branches. Un contrôle des cas les moins contrastés a motivé l’exclusion de groupes présentant aussi un écart d’orientation important.

## Limites et format

Les passages obliques, la peinture usée, les ombres, les véhicules et le décalage entre dates de prise de vue et cartographie peuvent entraîner des omissions ou des erreurs. La vérification visuelle porte sur un échantillon. Les valeurs sont des estimations issues d’une grille locale à 15 cm de pas. L’arrondi au centimètre sert au stockage. Cette couche ne peut établir la conformité ou l’accessibilité d’une traversée.

Le tableau zebras.json et sa copie gzip zebras.bin portent chacun les champs tile, id, segment, xy et stripes. La clé de rapprochement est le triplet tile, id, segment. Les coordonnées sont en mètres du repère de l’atlas, x vers l’est et y vers le sud. Chaque bande contient quatre sommets successifs à fermer au dessin. Le champ xy contient l’axe de référence associé à la traversée. Les masques PNG sources restent inchangés.

## Sources

© IGN, BD ORTHO® via [Géoplateforme](https://data.geopf.fr/wms-r), couche ORTHOIMAGERY.ORTHOPHOTOS, consultation du 27 décembre 2026, [Licence Ouverte Etalab 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Millésimes de prise de vue variables. Les liens des requêtes sont conservés dans sources.json.

© [Contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), extrait régional Geofabrik du 25 décembre 2026, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Les photographies de rue sont uniquement des vues de comparaison.
