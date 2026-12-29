# Le tramway angevin à la fin de 1900

Dans **Au fil du temps**, choisir **1900**. Le bouton **Tram 1900** ouvre la liste des lignes et deux raccourcis vers l’ensemble du réseau et la place du Ralliement. Le bouton garde le code de la ligne quand elle est isolée. La commande permet de masquer le réseau. En comparaison, seule la partie datée de 1900 le montre.

En vue rapprochée, les voies, les poteaux, les fils et les motrices sont modélisés en 3D. Les motrices sont fixes en survol. En balade, elles peuvent rouler si les animations sont activées. Leur placement et leurs déplacements servent à illustrer les itinéraires. Les horaires de 1900 restent inconnus.

Le parcours de la ligne V change en juillet. L’ancien trajet cesse le 6 novembre. La carte retient la situation après ce changement et avant les remaniements de 1906. La [chronique de Sylvain Bertoldi publiée par les Archives municipales d’Angers](https://archives.angers.fr/chroniques-historiques/les-chroniques-par-annees/1996-2000/les-joies-du-tramway-de-genie-a-place-ney/index.html) décrit les itinéraires et les prolongements. Les points sont reconstruits d’après les noms de rues, le plan Baedeker de 1899, les photographies IGN de 1949 et les axes actuels. Pour la Basse-Chaîne, le franchissement retenu est en amont du pont des années 1960.

| Ligne | Parcours retenu | Longueur dessinée, arrondie |
| --- | --- | ---: |
| I | Génie, gare Saint-Laud, Ralliement, place Ney | 3,23 km |
| I, seconde branche | Même départ, puis Carnot et gare Saint-Serge | 3,15 km |
| II | Gare Saint-Laud, boulevards, gare Saint-Serge | 1,93 km |
| III | Gare Saint-Laud, Pélican, octroi de la route de Paris | 2,85 km |
| IV | Ralliement, pont du Centre, place Lionnaise | 1,75 km |
| V | Ralliement, pont de la Basse-Chaîne, église Saint-Jacques | 1,80 km |
| VI | Ralliement, Bressigny, Madeleine | 1,87 km |
| Trélazé | Ralliement, André-Leroy, Volney, Justices, La Pyramide, bourg | 8,35 km |
| Érigné | Ralliement, André-Leroy, Rabelais, Les Ponts-de-Cé, rive sud du Louet | 8,09 km |

Les deux branches de I partagent un long tronc commun. Leurs longueurs ne s’additionnent pas pour mesurer le réseau. « I bis », « T » et « É » sont des identifiants internes. Les archives donnent 4,2 km pour I en 1906, 2,1 km pour IV et 1,8 km pour VI. Les écarts restent à instruire, notamment la position précise des terminus. Les changements de nom, la reconstruction des quais et des ponts et la disparition de certaines voies limitent le calage. Le tracé représente un axe par desserte. Aiguillages, évitements, arrêts intermédiaires, sens d’exploitation, horaires et nombre de voitures ne sont pas restitués. Le mouvement des symboles est illustratif.

Le fichier [tram1900.json](../../../app/src/main/assets/chrono/tram1900.json) est une base géographique dérivée des axes actuels © [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Les couples de coordonnées sont en longitude, latitude WGS 84. Les scans de l’ouvrage de Karl Baedeker, *Northern France*, [1899, plan gravé et imprimé par Wagner & Debes](https://archive.org/details/northernfrance00karl/page/n358/mode/2up), proviennent de l’exemplaire numérisé de la bibliothèque de l’Université de Toronto. Les feuillets sont géoréférencés séparément. Le pli manquant reste ouvert sur le fond IGN.

[Repères et plan de 1899](Archives.md) · [Fonds IGN](IGN.md)

## Courbes et aiguillages

La [comparaison du Ralliement](Itineraires1900.md) sépare les deux terminus en 1900 et la boucle vers 1925. Le point géographique de la place ne contraint plus tous les services à passer par son centre. Le contrôle des [couloirs de passage](../../../tests/couloirs_tram.mjs) couvre les neuf parcours, les aiguilles du triangle et l’extrait local de 1925.

## Les rues et les terminus

La chronologie et les itinéraires urbains proviennent principalement de Sylvain Bertoldi, [Les joies du tramway, de Génie à place Ney](https://archives.angers.fr/chroniques-historiques/les-chroniques-par-annees/1996-2000/les-joies-du-tramway-de-genie-a-place-ney/index.html), Archives municipales d’Angers. La page détaille les ouvertures, les changements de terminus et les projets restés sans suite. Les étapes ci-dessous indiquent des axes de passage. Elles ne constituent pas une liste des arrêts commerciaux.

| Ligne | Itinéraire retenu | Date et choix de représentation |
| --- | --- | --- |
| I | Génie, avenues Vauban et Chanzy, Létanduère, place Marengo, Denis-Papin, gare Saint-Laud, rue de la Gare, Talot, Lices, Voltaire, Chaussée-Saint-Pierre, Ralliement, Lenepveu, place des Halles, Botanique puis Boreau jusqu’à la place Ney | Le parcours de gare à gare via le Ralliement ouvre le 13 juillet 1896. Les prolongements vers le Génie et Ney datent de 1898 ou 1899. |
| I bis | Même parcours jusqu’à la rue Botanique, puis Carnot et Ayrault vers la gare Saint-Serge | Second terminus de I, maintenu jusqu’en 1906. La fréquence relative des deux services reste inconnue. |
| II | Gare Saint-Laud, Denis-Papin, Préfecture, boulevards du Roi-René, de Saumur et de la Mairie, place du Pélican, Carnot et Ayrault jusqu’à Saint-Serge | Ouverte le 13 juillet 1896. La réduction à la navette Pélican – Saint-Serge intervient en 1906. |
| III | Depuis Saint-Laud, même parcours que II jusqu’au Pélican, puis Saint-Michel et route de Paris par le Pré-Pigeon jusqu’à l’octroi | En service le 28 août 1896. Prolongement à l’octroi en 1898 ou 1899. |
| IV | Ralliement, Chaussée-Saint-Pierre, Plantagenêt, Molière, quai National, pont du Centre, Beaurepaire, Laiterie, boulevards Descazeaux et de Laval, place Lionnaise | Ouverte le 5 août 1896. Les rails de la rue de la Roë ne seront posés qu’en 1917. |
| V | Ralliement, Chaussée-Saint-Pierre, Chaperonnière, Toussaint, boulevard du Château, pont de la Basse-Chaîne, boulevard de Nantes, rue Saint-Jacques vers l’église | Nouveau parcours de juillet 1900. L’ancienne desserte de la rue Pascal est écartée. |
| VI | Ralliement, rue d’Alsace, boulevard de Saumur, rues Bressigny et de la Madeleine | Ouverte le 5 août 1896. La fusion avec IV ne date que de 1923. |

## Deux destinations au sud

Le guide de [Karl Baedeker de 1899](https://archive.org/details/northernfrance00karl/page/n358/mode/2up), pages 238 et 244, cite les deux itinéraires et les excursions aux ardoisières de Trélazé et aux Ponts-de-Cé. Les petits traits transversaux sur le plan permettent de suivre les rails dans les rues du centre. Le parcours partagé depuis le Ralliement emprunte la rue d’Alsace, le boulevard de Saumur et la rue Paul-Bert. Les lignes se séparent place André-Leroy.

**T · Trélazé.** La branche est suit la rue Volney. On rejoint la rue Saumuroise, la place des Justices et la route de la Pyramide, puis l’axe des actuelles rues Jean-Jaurès, Ferdinand-Vest et Louis-Pasteur. La ligne ouvre jusqu’à La Pyramide le 8 juin 1896 selon la chronologie détaillée. Le prolongement vers Trélazé est déclaré d’utilité publique le 17 août 1897. Le guide de 1899 mentionne Trélazé sans garantir le dernier point desservi. Le [guide La Loire de 1903](https://books.google.com/books?id=QHcBAAAAYAAJ&dq=%22terminus%22+%22Tr%C3%A9laz%C3%A9%22) indique un terminus un peu au-delà de l’église. La carte place donc le terminus sur l’axe de Louis-Pasteur, à l’est de l’église Saint-Pierre. Cette indication est postérieure de trois ans à la vue de 1900. La date de mise en service du dernier tronçon et le point de retournement sont à confirmer sur un plan d’exploitation.

Deux lieux portent aujourd’hui le nom de La Pyramide. Le [dictionnaire municipal](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/967-pyramide-route-de-la/index.html) rattache le nom de la route au monument commémorant la levée de Loire. Le plan IGN du milieu du XXᵉ siècle indique « la Pyramide » au changement de direction vers le bourg, près de la limite des Ponts-de-Cé. Le repère est placé sur la rue Jean-Jaurès à l’approche du carrefour, côté Trélazé.

**É · Érigné.** Depuis André-Leroy, le plan figure la branche de la rue Rabelais. Le corridor retenu suit l’ancienne route des Ponts-de-Cé. Il traverse successivement le secteur du pont Bourguignon, celui du pont de Verdun, l’île de la mairie, le bras de Loire au pont Dumnacus, Saint-Maurille et le Louet. Le terminus est approché sur la rive sud, vers Château-Érigné. Les Archives datent l’ouverture jusqu’aux Ponts-de-Cé du 23 mai 1896 puis celle jusqu’à Érigné du 29 mai. Une [carte postale de la mairie des Ponts-de-Cé, collection A. Collet, n° 335](https://commons.wikimedia.org/wiki/File:Collet_335_-_LES_PONTS-DE-CE_-_La_Mairie.JPG) montre une rame devant la mairie. Il s’agit d’un témoignage postérieur à 1900.

Les sources ne donnent pas toujours le même degré de précision. L’[Almanach de 1871 à 1900](https://archives.angers.fr/aide-memoire/angers-en-dates/almanach-d-angers/1871-1900/index.html) regroupe les premières mises en service en mai 1896 alors que la chronologie détaillée place l’ouverture de La Pyramide le 8 juin. Pour les deux lignes, les notices de l’application retiennent l’année. La chronique [Les tramways](https://archives.angers.fr/chroniques-historiques/les-chroniques-par-annees/pages-histoire-co-2019/les-tramways/index.html) situe la fête d’inauguration à Érigné le 19 juillet et localise le dépôt au 99 route des Ponts-de-Cé. Les dernières dessertes sont remplacées par l’autobus en décembre 1948 pour Érigné et le 1ᵉʳ mai 1949 pour Trélazé, selon [L’autobus succède au tramway](https://archives.angers.fr/chroniques-historiques/les-chroniques-par-annees/pages-histoire-co-2019/l-autobus-succede-au-tramway/index.html). L’ancien réseau n’apparaît donc pas en 1950.

## Retrouver les anciens noms

Le *Dictionnaire des rues* des Archives municipales permet de retrouver les équivalences suivantes.

| En 1900 | Repère actuel |
| --- | --- |
| Boulevard de Saumur | [Boulevard du Maréchal-Foch](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/464-foch-boulevard-du-marechal/index.html) |
| Boulevard de la Mairie | [Boulevard de la Résistance-et-de-la-Déportation](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/997-resistance-et-de-la-deportation-boulevard-de-la/index.html) |
| Route de Paris | [Avenue Pasteur](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/890-pasteur-avenue/index.html) |
| Place Lionnaise | [Place du Docteur-Bichon](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/122-bichon-place-du-docteur/index.html) |
| Quai National | [Quai René-Bazin](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/81-bazin-quai-rene/index.html) |
| Boulevard de Laval | [Boulevard Georges-Clemenceau](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/306-clemenceau-boulevard-georges/index.html) |
| Boulevard du Château | [Boulevard du Général-de-Gaulle](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/510-gaulle-boulevard-du-general-de/index.html) |
| Boulevard de Nantes | [Boulevard Gaston-Dumesnil](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/412-dumesnil-boulevard-gaston/index.html) |
| Route des Ponts-de-Cé | [Rue des Ponts-de-Cé](https://archives.angers.fr/aide-memoire/angers-en-lieux/dictionnaire-des-rues/937-ponts-de-ce-rue-des/index.html) |

## Construire et vérifier les tracés

Les lignes sont des axes de lecture reconstruits à partir des itinéraires publiés, du plan de 1899 et de la voirie actuelle © [contributeurs d’OpenStreetMap, ODbL](https://www.openstreetmap.org/copyright). Les portions écartées du centre restent moins certaines. Sur les branches suburbaines, le [SCAN 50® historique de l’IGN](https://data.geopf.fr/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetCapabilities) (couche `GEOGRAPHICALGRIDSYSTEMS.MAPS.SCAN50.1950`) a servi de recoupement pour les routes de Trélazé et de la rive sud du Louet. Il est postérieur au passage du tram. Les chaussées doubles et giratoires actuels sont ramenés à un axe de passage quand nécessaire. Les angles des courbes et la position des voies sur les ponts restent indicatifs.

| Branche | Ordre de grandeur indiqué par les Archives | Longueur calculée ici |
| --- | ---: | ---: |
| Ralliement – Trélazé | 8,2 km | 8,35 km |
| Ralliement – Érigné | 8,0 km | 8,09 km |

Les longueurs sont estimées en additionnant les segments en projection locale. Les chiffres des Archives portent sur l’histoire de chaque ligne, sans millésime précis pour la mesure. Leur proximité ne valide pas l’emplacement exact des terminus. Les deux branches partagent les mêmes coordonnées entre le Ralliement et André-Leroy. Les aiguillages, évitements, remises, horaires et positions des rames en 1900 ne sont pas documentés dans ce fichier.
