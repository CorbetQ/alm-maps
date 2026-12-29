# Le tramway angevin en 1925

Au Ralliement, on changeait autrefois de ligne en traversant la place à pied. Après les travaux de 1923, deux services relient directement la Doutre aux quartiers de l'autre rive. Pour observer cette transformation, suivre la rue de la Roë jusqu'à la place, puis la rue d'Alsace. Sur le boulevard de Saumur, les rails se séparent vers la route de Paris et vers la Madeleine.

## Les cinq dessertes

Les lettres et les chiffres servent à sélectionner les parcours dans la carte. Pour les deux lignes fusionnées, IV et V désignent les anciennes branches de la Doutre. L'ordre des terminus correspond au sens de numérisation.

| Repère | Trajet retenu | Longueur modélisée |
| --- | --- | ---: |
| I | Génie, gare Saint-Laud, Voltaire, Chaussée-Saint-Pierre, Ralliement, Lenepveu, Halles, Boreau, place Ney | 3 232 m |
| IV | Place Lionnaise, boulevard de Laval, Descazeaux, Beaurepaire, pont de Verdun, quai National, Molière, Roë, Ralliement, Alsace, boulevard de Saumur, Bressigny, Madeleine | 3 603 m |
| V | Route de Nantes, Montesquieu, Saint-Jacques, boulevard de Laval, même tronc que IV jusqu'au boulevard de Saumur, puis boulevard de la Mairie, Saint-Michel et avenue Pasteur vers la route de Paris | 4 987 m |
| T | Ralliement, rue d'Alsace, boulevard de Saumur, Paul-Bert, André-Leroy, Volney, Justices, La Pyramide, Trélazé | 8 325 m |
| É | Même tronc que T jusqu'à André-Leroy puis route des Ponts-de-Cé, mairie des Ponts-de-Cé, Dumnacus et Louet vers Érigné | 8 063 m |

### Documents retenus

- Les [Archives municipales d'Angers, *Les joies du tramway, de Génie à place Ney*](https://archives.angers.fr/chroniques-historiques/les-chroniques-par-annees/1996-2000/les-joies-du-tramway-de-genie-a-place-ney/index.html) établissent les parcours et les deux fusions du **2 octobre 1923**. L'ancienne III rejoint V et VI rejoint IV. L'itinéraire vers le pont de la Basse-Chaîne, Toussaint et la rue Plantagenêt disparaît des services représentés. La Roë reçoit ses rails en avril 1917. La branche I vers Saint-Serge est abandonnée en 1906 et la navette II cesse en septembre 1914.
- Le [dossier historique du Ralliement](https://www.lineoz.net/forum/viewtopic.php?t=12680#p183254) situe le chantier de contournement en 1923 et décrit le [réseau après raccordement](https://www.lineoz.net/forum/viewtopic.php?t=12680#p183256). C'est une source secondaire. Certaines photographies du fil ne sont plus disponibles. La forme précise des aiguilles, le côté de circulation et les éventuels évitements ne sont pas établis par un plan d'exploitation. La boucle est un dessin de restitution.
- Le dictionnaire municipal identifie [la rue Saint-Jacques](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/1085-saint-jacques-rue/index.html), [la rue Montesquieu](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/823-montesquieu-rue/index.html) et [l'ancienne route de Nantes](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/893-patton-avenue-du-general/index.html), rebaptisée en 1947. Le terminus ouest est placé près du débouché de Saint-Jacques vers Montesquieu. À l'est, la [rue de Paris prend le nom d'avenue Pasteur le 7 juin 1923](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/890-pasteur-avenue/index.html).
- Les photographies verticales [IGN, Remonter le temps](https://remonterletemps.ign.fr/) de la couche ORTHOIMAGERY.ORTHOPHOTOS.1950-1965, zoom 18, ont servi à relever les alignements du débouché de la Roë, de Monprofit, de Saint-Jacques, de Montesquieu et de l'avenue Pasteur. Elles sont postérieures à la disparition du tramway. La carte IGN SCAN 50 de 1950 confirme les grands axes à cette date. Aucun cliché brut n'est redistribué.
- Pour les tronçons hérités, consulter [le relevé de 1900 et ses limites](Tramway.md), [les documents sur le Ralliement](Itineraires1900.md) et [la chronologie du remplacement par les autobus](https://archives.angers.fr/chroniques-historiques/les-chroniques-par-annees/pages-histoire-co-2019/l-autobus-succede-au-tramway/index.html).

Les positions exactes des terminus, notamment celles des deux octrois et du point de retournement à Trélazé, restent à vérifier. Les Archives donnent 5,6 km pour Nantes–Paris contre 4,99 km sur l'axe dessiné, et 4,2 km pour I en 1906 contre 3,23 km ici. Ces écarts justifient un examen des plans parcellaires et des tableaux de distances. Le tracé n'a pas été allongé artificiellement. La marche des véhicules est illustrative.

## Réalisation et contrôles

Le [générateur](../../../outils/chrono/tram1925.py) récupère les tangentes de 1900, recalcule les embranchements et réutilise les sommets du [circuit de 208 m](../../../app/src/main/assets/atlas/ralliement-1925.js). Le croisement de Lenepveu et de la Roë est découpé en un sommet commun. Les deux itinéraires de la Doutre sont décalés ensemble au débouché de la place Molière, où le premier essai engageait le gabarit d'une façade. Les branchements partagés sont découpés aux mêmes points pour tous les services.

Pour reproduire le contrôle à la racine du dépôt, exécuter les commandes suivantes.

```sh
python3 outils/chrono/tram1900.py --verifier
python3 outils/chrono/tram1925.py --verifier
node tests/tram1925.mjs
node tests/couloirs_tram.mjs --1925
```

Le graphe de restitution compte **1 608 segments distincts**, soit 25 124,6 m d'axes après dédoublonnage, et huit extrémités hors de la place. Chaque sélection individuelle reste raccordée à la boucle. Le contrôle vérifie les chevauchements partiels, les intersections sans sommet commun et les extrémités libres. Sur les cinq parcours, le circuit et l'aiguille d'Alsace, la variation maximale de cap mesurée atteint 3,80° par sommet. Le contrôle en plan de la caisse, du toit, des tampons et des marchepieds ne détecte aucune collision avec les emprises testées. Cela ne couvre ni les obstacles en hauteur, ni les bâtiments absents de l'inventaire, ni les conflits entre deux véhicules en mouvement.

[Coordonnées WGS 84](../../../app/src/main/assets/chrono/tram1925.json) dérivées notamment des axes actuels © [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

## Galerie hors ligne

Le plan embarque les sept millésimes. À la date de 1925, « Ensemble », « Train » et « Tram » proposent chacun six lieux à comparer avec 1900. Le bouton « Le tour du Ralliement » ajoute deux angles. La commande « Situer sur le plan » recentre la carte sur chaque image. Pour afficher la notice d'une gare, toucher son carré sur le plan ou choisir son nom dans la liste.

Les 20 nouvelles paires sont des captures du même moteur aux deux dates. Les 51 paires précédentes permettent de comparer deux **versions** à la même date. Les quatre vues identiques du Ralliement en 1950, 1965, 1980 et 2000 portent une mention explicite. Les vues des autres sites sont distinctes après encodage.

Pour reconstruire la galerie, fournir le fichier des eaux produit par `outils/chrono/eaux.mjs` ainsi que les quatre dossiers de captures précédentes `avant-reseaux`, `apres-reseaux`, `avant-tram` et `apres-tram`. Le modèle HTML et les cadrages se trouvent dans le dépôt. Les captures intermédiaires ne sont pas incluses. Les liens externes de consultation des sources sont les seuls éléments nécessitant un accès Internet.

```sh
python3 tests/atlas_historique.py rendus/entre-epoques --sites tests/cadrages_reseaux1925.json
python3 outils/chrono/reseaux.py rendus eaux.ndjson --historique anciens-rendus
python3 tests/galerie_reseaux.py rendus
```
