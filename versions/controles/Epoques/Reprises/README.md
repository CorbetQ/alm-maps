# Pont de Verdun · 4.5.0

- [Dernier état des 212 dossiers](Suivi-4.5.csv). Les 43 compléments comprennent 12 dossiers routiers, 9 ferroviaires dont 5 mises à jour documentaires, 17 sur le patrimoine et les bâtiments, et 5 corrections de toits. Les anciennes fiches sont conservées pour comparer les états. La colonne « passe » signale la dernière fiche modifiée, indépendamment des changements généraux de rendu.
- [Voirie aux huit dates](Voirie-4.5.csv). Les 11 ruptures, 25 accès éloignés et 69 références sans cible recensés lors de la passe précédente ne sont plus détectés. Les accès redirigés tombent dans la demi-largeur de la chaussée. Le test de rendu de 577 profils datés ne signale plus de marquage au seul zoom intermédiaire. Les critères et limites du test initial sont décrits plus bas. Les dates et les largeurs des rampes anciennes restent approximatives, notamment aux Gatignolles en 1980.
- [Gabarits](Gabarits-4.5.csv). Parmi 290 occurrences, 55 estimations sont sous 4 m, dont 33 pour les classes 7 et 8. Faute de plan coté de l’intrados, aucune cote n’a été changée. Ne pas utiliser pour la navigation.
- [Rail, photos de 1923 et tramway](Rail-4.5.md) et [six églises](../Nefs.md).
- [Toitures](Versants-4.5.csv). MNS IGN à 1 m et orthophoto. Bande de 80 cm en bordure, végétation probable et écarts de 1,9 m ou plus exclus de l’ajustement pour éviter les décalages de millésimes. Un damier sépare les points d’ajustement des points de contrôle de la même mission. La régression robuste des altitudes des sommets utilise les poids barycentriques. On retient les gains d’au moins 10 % et plus de 1,7 cm d’erreur absolue moyenne sur le contrôle, avec amélioration sur l’ensemble de la surface étudiée. Les corrections touchent 15 sommets sur cinq bâtiments. L’appariement sur la même mission ne remplace pas un levé indépendant.
- [Lisières](Lisieres-4.5.csv). 665 houppiers probables s’ajoutent aux 1 046 du premier passage pour le présent seulement. Maxima locaux des hauteurs IGN supérieures à 4 m filtrés par couleur de végétation, distance au bâti et aux autres arbres, hors de la chaussée modélisée. Les nombres ne constituent pas un recensement botanique.

La réception par dossier reste ouverte. Les chiffres ci-dessous décrivent la passe initiale et servent de référence.

# Angers Loire Carte • Reprises de l’audit des 29 communes

État de travail par rapport à `b329f7d`. Les sept époques historiques sont 1900, 1925, 1950, 1965, 1980, 2000 et 2010. La valeur 0 désigne le présent. Les CSV emploient le séparateur point-virgule et des coordonnées WGS84.

## Organisation de la réception

- Dossiers-212.csv rattache un responsable, une preuve, une suite et un critère de réception à chaque demande. Les 677 observations initiales peuvent concerner plusieurs époques pour un même objet. Les 26 P1 ont été reprises en premier. Sur ces 26, 11 défauts sont modifiés et 15 dossiers sont partiels. Au total, 66 sont modifiés, 66 partiels et 80 à instruire. Le statut global ne certifie pas chaque date ni chaque ornement.
- Reseaux-232.csv contient un état par commune et par date. Les routes sont affectées à la commune du milieu de leur axe. Les alertes le sont par leurs coordonnées. Les colonnes train et tram comptent les longueurs de polylignes découpées sur la commune. Le train actuel n’y reprend que les deux axes principaux. Le chantier de tram A est inclus en 2010. Une longueur nulle ne garantit pas l’absence de voies.
- Affectations.csv distingue les vérifications ciblées et les 928 contrôles de réception, un par réseau, commune et date. R1 concerne les discontinuités et les gabarits. R2 porte sur les références internes, les contacts de proximité et les quais. R3 porte sur les points kilométriques et la vérification documentaire des quatre réseaux. Les numéros RES sont propres à ce relevé et distincts des dossiers ALC. Les coordonnées des lignes de réception désignent un repère de la zone à vérifier.
- Contrastes.csv recense des observations faibles sur les photos avec une équipe pour chaque segment. Comparer les pixels au centre et des deux côtés à une demi-largeur plus 3 m, tous les 5 m. Six points consécutifs de contraste absolu moyen inférieur à 12 niveaux RVB déclenchent une vérification humaine. Masque végétal, ombre et décalage temporel sont possibles. Les 745 séries peuvent se recouper.
- Toitures.csv concerne les maillages du socle et le MNS à 1 m, avant les modèles spécifiques. Les écarts sur la bande externe de 1 m sont exclus de la mesure intérieure. Pour l’Arena Loire, contrôler séparément la géométrie cintrée. Aucune hauteur n’a été forcée sur cette seule comparaison.

## Lecture des chiffres

Le graphe est évalué après filtrage chronologique des rues, voies, ouvrages et terrains. Pour les extrémités d’axes de classe 5 ou supérieure, on recherche la perte d’une liaison actuelle à 5 cm près et une distance de 12 m ou plus aux axes restants. Les accès sans référence incluent les cas où un autre axe passe à proximité. Les 11 ruptures et 25 accès éloignés sont des occurrences datées. Le contrôle ne démontre ni la continuité de toutes les restitutions ni la topologie de toutes les rues secondaires. Les 55 gabarits théoriques sous 4 m concernent 16 couples tablier–chaussée, dont 33 occurrences sur des axes de classe 7 ou 8. Ne pas utiliser pour la navigation.

Pour les dates avant 1980, tester le rendu du tablier après filtrage. Un appel isolé au générateur de bandes ignore la règle de visibilité. Le test graphique de 585 profils datés ne relève plus de bande claire réapparaissant uniquement au zoom intermédiaire.

Les fenêtres de comparaison utilisent l’état-major de 1838 ou 1847, les séries aériennes IGN de juin 1949, 1971 / 1979, mai 1992, 2002, septembre 2008 et l’orthophoto récente. Pour 1925, le fond de 1949 est seulement indicatif. Les clichés de 1923 et 1926 sont examinés à part. Les emprises de vol couvrent 98,56 km sur 159,73 km d’axes. Ni l’emprise ni une mesure de contraste ne constituent une validation du tracé.

## Origine des données et limites

IGN Géoplateforme, MNS LiDAR HD et BD ORTHO sous Licence Ouverte 2.0, SCAN 50, photographies IGN 1522-0401/0021 et 1522-0411/0011 de 1923, SNCF Réseau [gares](https://ressources.data.sncf.com/explore/dataset/liste-des-gares/) et [lignes](https://ressources.data.sncf.com/explore/dataset/lignes-par-statut/), [GTFS Irigo](https://chouette.enroute.mobi/api/v1/datas/Irigo/gtfs.zip), données ALM, CSTB / BDNB, © contributeurs OpenStreetMap sous ODbL 1.0, Réseau du Petit Anjou de maferikotupi sur uMap. Les notices de ce dossier et du répertoire parent détaillent les autres sources. Les pièces volumineuses et les galeries HTML accompagnent le rapport de contrôle séparément des ressources Android.

Les 1 046 houppiers contemporains sont des maxima de hauteur probable, filtrés par couleur, occupation bâtie et distance aux arbres existants. L’altitude historique au chemin de Vrigné est interpolée entre les versants en préservant les eaux. Les 106 coupes mesurent un écart local à ces versants. La position ancienne des fossés et des limites parcellaires reste ouverte.

## Rejouer les tests depuis la racine

```sh
node tests/routes_temps.mjs
node tests/routes_croisements.mjs
node tests/voirie-temps.mjs
node tests/tabliers_temps.mjs
node tests/reseaux_temps.mjs
node tests/tram1925.mjs
node tests/bassins_temps.mjs
node tests/relief_temps.mjs
node tests/edifices_releves.mjs
node tests/lisieres.mjs
python3 tests/atlas_historique.py /tmp/alm-centres --bourgs
python3 tests/atlas_historique.py /tmp/alm-panoramas --serie
```

Les captures requièrent Chromium et Playwright. Pour comparer une nouvelle passe, choisir de nouveaux dossiers de sortie. Les tests de la carte embarquée ne couvrent pas les commandes natives Android ni les performances GPU sur téléphone.
