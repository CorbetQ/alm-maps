# Version 4.0.0 · Les bourgs à travers sept époques

[Les 29 témoins et leurs identifiants](Bourgs1925.md) · [Sources et légendes](Temoins1925.json) · [Datation des mosaïques](IGN.md)

Les mêmes 29 lieux ont été contrôlés à sept dates. **32 présences supplémentaires** corrigent les absences de six églises en dehors de 1925. La vérification porte sur un témoin principal par commune. Elle ne mesure pas le degré de fidélité de tous les bâtiments d’une commune.

| Année de visite | Témoins visibles avant | Après | Clochers complémentaires | Commun de la Perrière | Retours du parvis Saint-Gilles |
| --- | ---: | ---: | ---: | --- | --- |
| 1900 | 23 | 28 | 14 | — | — |
| 1925 | 29 | 29 | 17 | Oui, avec deux corps bas | 2 |
| 1950 | 23 | 29 | 17 | Oui | 2 |
| 1965 | 23 | 29 | 17 | Oui | 2 |
| 1980 | 23 | 29 | 17 | Oui | 2 |
| 2000 | 24 | 29 | 17 | — | — |
| 2010 | 25 | 29 | 17 | — | — |

L’état-major, les clichés de 1923 et 1926 lorsqu’ils sont disponibles, puis les séries IGN de juin 1949, 1965–1980, 1980–1995, 2000–2005 et 2006–2010 ont servi au rapprochement visuel des plans et couvertures. Les quatre dernières séries ont donné lieu à 116 lectures locales supplémentaires, une par lieu et par série. Le repère 1965 repose sur des prises de vue plus tardives dont les métadonnées divergent entre 1971 et 1979. Les trois derniers repères s’appuient localement sur des images autour de 1992, 2002 et 2008. Une date de visite ne fixe donc pas une année de construction ou de démolition.

## Les six absences récurrentes

| Commune | Emprise | Pourquoi modifier le filtre |
| --- | --- | --- |
| Beaucouzé | 44502822 | Le filtre photographique écartait Saint-Gilles, sans date. La [commune](https://www.beaucouze.fr/ville-attractive/patrimoine/les-edifices-remarquables) décrit l’édifice du XIIᵉ siècle, rénové jusqu’en 1995. L’axe de sa couverture est lisible sur les prises successives. |
| Briollay | 44384214 | La date 2009 aurait laissé la place vide. La [notice communale de Saint-Marcel](https://www.briollay.fr/leglise-saint-marcel/) situe le clocher à l’est, la sacristie en 1786 et la reprise du chœur en 1890. |
| Cantenay-Épinard | 44604258 | Le repère de l’état-major au bourg et le long toit de Saint-Hilaire sur les séries aériennes rendent très improbable une première construction en 2017. Le détail de 1900 est une hypothèse. |
| Mûrs-Érigné | 44620689 | La prise IGN 1522-0391 nº 49 de juin 1926, puis les couvertures suivantes malgré les arbres, contredisent la date 2015. La position ancienne de Saint-Pierre reste trop incertaine en 1900 pour forcer son apparition. |
| Saint-Martin-du-Fouilloux | 44501526 | Le symbole d’église sur l’état-major et l’implantation en bord de voie visible dès 1949 motivent la continuité probable. Une [photographie de 2013](https://clochers.org/Fichiers_HTML/Accueil/Accueil_clochers/49/accueil_49306.htm) précède elle-même la date de 2023. |
| Soulaines-sur-Aubance | 44317516 | La [carte postale de la place](https://www.cparama.com/forum/download/file.php?id=80433), la prise 1522-0391 nº 43 et la couverture de 1949 montrent le bâtiment avant 1989. Le rapprochement avec 1900 demeure une estimation. |

## Variations des volumes

La [notice de Sarrigné](https://www.sarrigne.fr/decouvrir/806) décrit le clocher-porche sans flèche reconstruit en 1874. À [Trélazé](https://www.trelaze.fr/ville-rayonnante/tourisme/un-peu-dhistoire), Saint-Pierre est bénie en 1843 puis restaurée en 1877. À [Villevêque](https://rivesduloirenanjou.fr/tourisme/), la commune signale Saint-Pierre et ses origines médiévales. Les autres rapprochements s’appuient sur les photographies de silhouette et les emprises détaillées dans le carnet de 1925. Les cadrans de Soulaines, Trélazé, Saint-Lambert et Villevêque sont illustratifs. Leurs aiguilles ne donnent pas l’heure. Trois compléments de tour restent limités à 1925 et aux repères suivants, à Érigné, Saint-Clément-de-la-Place et Saint-Sylvain-d’Anjou, faute de pouvoir caler leur forme antérieure. La nef existante conserve le filtre ordinaire en 1900.

Les petits volumes d’accompagnement de Saint-Gilles, Saint-Pierre d’Érigné, Notre-Dame de Soulaines et Saint-Pierre de Trélazé s’appuient sur les couvertures successives dès le repère 1925. Leur implantation générale peut se maintenir malgré des reprises de maçonnerie. Le modèle garde le contour disponible dans l’atlas.

À Beaucouzé, les deux toitures occidentales du parvis sont encore visibles dans la série de 1992. Le dégagement ultérieur est visible en 2002. À Avrillé, le commun nord de la Perrière précède le bâtiment actuel de 1990. Les deux petits corps occidentaux ne sont maintenus qu’en 1925, et les rangées d’arbres comme les allées se réduisent après 1925 puis disparaissent de ce complément après le repère 1950. Les arbres ordinaires de la carte gardent leurs propres règles.

## Reproduire les contrôles

- `node tests/bourgs_temps.mjs` contrôle les identifiants et les positions dans les tuiles de zoom 14, les dates de l’atlas, les exclusions locales et les états de présence des 203 couples lieu–année.
- `node tests/disparus_1925.mjs` vérifie les centres des 17 tours dans leurs nefs, les ressources documentaires et la géométrie des 20 maquettes aux sept repères et au présent. Les limites de validité entre repères ne valent pas datation historique.
