# Voirie historique et franchissements de la Maine

[Filtre du moteur cartographique](../../../app/src/main/assets/atlas/voirie-temps.js) · [Données du bâti](Bati.md) · [Fonds photographiques](IGN.md) · [Tramway de 1900](Tramway.md)

## Ce que montre la carte

Le filtre s’applique aux données vectorielles de la carte 3D pendant le chargement de chaque vue. Il conserve les profils et les chaussées de la carte récente quand leur présence à l’époque retenue semble plausible. Il retire les axes postérieurs identifiés, change certains noms de rues et rétablit trois passages anciens. La carte récente reste indépendante du filtrage.

Les observations les mieux documentées concernent le centre d’Angers. Sur toute l’agglomération, la date des constructions voisines sert d’indice pour écarter des voies locales de lotissements plus récents. Cette méthode laisse subsister des rues et trottoirs modernes. Elle peut aussi supprimer un chemin ancien bordé de maisons récentes. Une voie absente du dessin n’est donc pas nécessairement absente à l’époque. Les routes détruites qui n’ont laissé aucune trace dans la géométrie actuelle nécessitent une restitution distincte.

## Trois comparaisons à essayer

1. **Pont de la Basse-Chaîne.** En 1900 et 1950, le passage reprend le franchissement oblique mesuré sur le cliché IGN de 1949. En 1965, le tablier contemporain se trouve plus en aval. La Ville date la première ouverture partielle du nouvel ouvrage du 21 mars 1961 dans l’[Almanach de 1945 à 1962](https://archives.angers.fr/aide-memoire/angers-en-dates/almanach-d-angers/1945-1962/index.html). Les Archives présentent également le [pont de la Basse-Chaîne](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/235-chaine-pont-de-la-basse/index.html). La largeur, les cotes verticales et la répartition des piles du tablier reconstitué sont estimées. Il en va de même du raccord entre les voies anciennes et les actuelles de chaque côté.
2. **Pont de la Haute-Chaîne.** En 1900, l’ouvrage est suggéré sur l’axe historique. Au repère de 1950, la photo de 1949 montre un passage étroit à l’amont, après les destructions de guerre. La carte représente cette passerelle et le nouveau tablier à partir du repère de 1965. Voir le [dictionnaire municipal](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/236-chaine-pont-de-la-haute/index.html) et la [chronologie de l’ouvrage reconstruit en 1951](https://fr.wikipedia.org/wiki/Pont_de_la_Haute-Cha%C3%AEne).
3. **Quais et voie rapide.** Avant le repère de 1980, les chaussées actuelles de la voie des berges sont écartées. Trois tracés rétablissent le passage par les quais de Ligny, National et Gambetta. Leur position est approchée à partir des vues de 1949 et du plan Baedeker de 1899. Le quai National devient [quai René-Bazin](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/81-bazin-quai-rene/index.html) en 1954. Le [boulevard de la Maine](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/2415-maine-boulevard-de-la/index.html) reprend le nom actuel de la voie des berges en 2019. La géométrie de la berge elle-même reste celle de l’atlas. Les trois axes sont donc décalés vers la terre pour éviter un passage dans la Maine. Un contrôle automatique échantillonne leurs axes et leurs deux bords tous les mètres au plus contre le polygone d’eau au zoom 14. Les pelouses contemporaines de Cœur de Maine et du tram au pied du quai sont écartées.

Les contrôles ont utilisé la couche IGN `ORTHOIMAGERY.ORTHOPHOTOS.1950-1965` au zoom 18, notamment les tuiles 130660–130662 / 91696–91698 pour la Basse-Chaîne et 130667–130669 / 91689–91691 pour la Haute-Chaîne. Le pixel représente environ 40 cm au sol à Angers. La résolution du fond ne donne pas la précision du calage des ouvrages.

## Événements retenus et limites

| Événement | Conséquence pour les époques proposées |
| --- | --- |
| [Pont de Pruniers, 1908](https://fr.wikipedia.org/wiki/Pont_de_Pruniers) | Aucun tablier en 1900. L’emprise plus récente du pont reste une approximation du pont ferroviaire. |
| [Trémie Saint-Léonard et rocade Est en 1971, quatrième pont en 1973](https://archives.angers.fr/aide-memoire/angers-en-dates/almanach-d-angers/1971-1977/index.html) | Le corridor oriental et le passage de l’Atlantique sont visibles dès le repère de 1980. Les emprises de la rocade actuelle servent d’approximation. |
| [Base nautique du lac de Maine en 1978](https://archives.angers.fr/aide-memoire/angers-en-dates/almanach-d-angers/1978-1988/index.html) | Aux trois premières dates, les polygones du lac et du bassin annexe sont figurés en prairie. Le lac a été creusé progressivement. L’eau au fil de l’exploitation et les chenaux antérieurs ne sont pas reconstruits. |
| [A11 ouest en 1981](https://fr.wikipedia.org/wiki/Autoroute_A11_(France)), [Angers–Durtal en 1987](https://archives.angers.fr/aide-memoire/angers-en-dates/almanach-d-angers/1978-1988/index.html), [contournement nord en 2008](https://archives.angers.fr/aide-memoire/angers-en-dates/almanach-d-angers/2008-2013/index.html) | En 2000, deux branches séparées. La continuité du contournement nord n’apparaît qu’en 2010. Les limites des branches et les échangeurs suivent les segments encore présents. |
| [Pont Jean-Moulin en 1989](https://archives.angers.fr/aide-memoire/angers-en-dates/almanach-d-angers/1989-1994/index.html) | Visible à partir de la vue de 2000. |
| [A85 à Corzé en 1997](https://fr.wikipedia.org/wiki/Autoroute_A85_(France)) et [A87 vers Cholet en 2002](https://fr.wikipedia.org/wiki/Autoroute_A87_(France)) | L’A85 apparaît dès 2000. La dénomination A87 est écartée en 2000 et le prolongement vers Cholet est réservé à 2010. |
| [Pont Confluences en octobre 2010](https://archives.angers.fr/aide-memoire/angers-en-dates/almanach-d-angers/2008-2013/index.html) et [pont des Arts et Métiers](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/2416-arts-et-metiers-pont-des/index.html) en 2019 | Le premier est visible en 2010. Le second reste absent des époques historiques. Le tramway contemporain est supprimé dans ces six vues. |

Les anciens noms et les repères chronologiques des grands boulevards s’appuient sur le dictionnaire municipal, notamment [Foch](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/464-foch-boulevard-du-marechal/index.html), [Bessonneau](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/118-bessonneau-boulevard/index.html), [Résistance-et-Déportation](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/997-resistance-et-de-la-deportation-boulevard-de-la/index.html), [Clemenceau](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/306-clemenceau-boulevard-georges/index.html), [Dumesnil](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/412-dumesnil-boulevard-gaston/index.html), [Foulques-Nerra](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/1307-foulques-nerra-boulevard/index.html), [Monplaisir](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/815-monplaisir-boulevard-de/index.html), [Coubertin](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/342-coubertin-boulevard-pierre-de/index.html), [Jeanneteau](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/2298-jeanneteau-boulevard-jean/index.html) et [Montaigne](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/818-montaigne-avenue/index.html). Une date de dénomination donne un indice pour les quartiers aménagés en même temps que leur voirie. Elle n’établit pas à elle seule une date d’ouverture. Les rues ayant changé de nom mais conservé leur tracé sont maintenues quand l’ancien nom est identifié.

## Méthode de calcul

Une grille de 90 m couvre l’ensemble des empreintes datables de la BDNB utilisées pour le bâti des 29 communes. Pour chaque construction, le calcul retient le centre de la boîte englobante du contour extérieur et la borne haute de sa datation. Une maille est considérée comme probablement occupée lorsqu’au moins un huitième de ses empreintes datées existe à la date retenue. La grille, compressée par répétitions de valeurs, est embarquée avec le moteur pour ne dépendre ni du zoom ni de l’ordre de chargement des bâtiments.

- L’indice `plausible` exige une observation dans la maille locale pour inclure un bâtiment non daté. Un volume déduit de cette manière conserve une date inconnue.
- Pour une rue locale, le calcul prend en compte les quatre mailles contiguës par un côté. Une occupation ancienne proche joue en faveur du maintien. Une maille sans aucune date et sans voisinage documenté ne suffit pas à supprimer un chemin. Avant 1965, les accès de service anonymes font l’objet d’un filtrage supplémentaire.
- Les voies intercommunales et les franchissements ne dépendent pas de la densité bâtie. Les ouvertures connues et les catégories routières priment. Les bretelles et voies rapides insuffisamment documentées sont écartées des premières dates. Les débuts et fins des segments modernes ne coïncident pas toujours avec les anciennes intersections.
- Le moteur conserve les objets vectoriels des trottoirs et des places. Il écarte les marquages photographiques contemporains, les couches d’enrobé fusionnées et les pistes cyclables récentes. Avant 1965, la largeur représentée des chaussées détaillées est réduite et leur marquage automatique est désactivé.
- Les principales données contemporaines proviennent de l’atlas de l’application, © [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL. La [provenance des dates BDNB](Bati.md) et les [conditions de réutilisation IGN](IGN.md) restent applicables.

## Contrôles reproductibles

Depuis la racine du dépôt, ces commandes vérifient la grille, les tuiles du fond de plan et les ouvrages modélisés.

```sh
python3 tests/grille_voirie_temps.py
node tests/voirie-temps.mjs
```

L’option `--ecrire` du script Python régénère les constantes de la grille si les données du bâti changent. Le test Node relit les 819 tuiles des zooms 10, 12 et 14, les profils d’ouvrages et les trottoirs d’une tuile de détail. Il contrôle les passages de la Maine, la chronologie des autoroutes, l’absence du tram contemporain et la conservation des données sources. Il ne valide pas visuellement chaque rue.

| Zoom | Fragments actuels | 1900 | 1950 | 1965 | 1980 | 2000 | 2010 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | 25 953 | 21 267 | 21 837 | 22 397 | 24 277 | 25 310 | 25 730 |
| 12 | 51 208 | 19 724 | 20 381 | 42 942 | 46 858 | 49 360 | 50 541 |
| 14 | 81 940 | 41 158 | 43 697 | 66 399 | 73 660 | 78 294 | 80 558 |

Le tableau compte les fragments MVT conservés, hors tracés ajoutés et sans dédoublonner les frontières de tuiles. Il ne mesure ni les kilomètres historiques ni le pourcentage de rues authentifiées.
