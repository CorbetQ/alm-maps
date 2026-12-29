# Le relief au fil du temps

[Visites illustrées en PDF](Relief.pdf) · [Mesures par résolution](Relief.csv) · [Ouvrir les visites dans l’application](README.md)

Les corrections modifient les altitudes utilisées par la carte 3D et la promenade. Pour les voir, ouvrir **Au fil du temps**, puis **Archives et visites** et **Relief**. La sélection ouvre la même caméra à deux dates. Le côté gauche conserve la date déjà choisie si elle appartient à la période de restitution, sinon la visite utilise une date de référence.

## Refaire les mesures

Ces valeurs en mètres IGN69 sont celles du moteur, arrondies au décimètre. La colonne actuelle provient du relief de l’atlas. Les valeurs anciennes modifiées sont des hypothèses de restitution. La précision de stockage ne donne pas une précision historique.

| Point contrôlé | 1900 à 1965 | 1980 | 2000 | 2010 et actuel |
| --- | ---: | ---: | ---: | ---: |
| Haute-Chaîne, trémie | 21,2 | 16,2 | 16,2 | 16,2 |
| Ligny | 20,3 | 18,9 | 18,9 | 18,9 |
| Jean-Moulin | 20,7 | 17,8 | 17,8 | 17,8 |
| A11, accès ouest | 37,8 | 37,8 | 37,8 | 31,1 |
| A11, accès est | 51,2 | 51,2 | 51,2 | 47,1 |
| Mûrs-Érigné, tranchée | 58,6 | 53,8 | 53,8 | 53,8 |
| Remblai de l’Aubance | 22,3 | 22,3 | 22,3 | 29,9 |

## Trois chantiers

- [A11 et D 775](Contournement.md). Les vues IGN permettent de délimiter 28 axes de travail, sur environ 11,09 km d’axe principal et 4,44 km de bretelles. La partie souterraine centrale est exclue. Les deux approches retrouvent leur relief antérieur jusqu’à 2000. Le tracé de retour vers Nantes est rétabli à Troussebouc. À Beaucouzé, l’ancien chemin rural, les chaussées traversantes puis le giratoire sont visibles à des périodes différentes. Les bassins du nouvel échangeur sont absents des vues IGN de 1949, 1992 et 2002. Le modèle reconstitue le sol à leur emplacement jusqu’en 2000.
- [Voies sur berges](Quais.md). Les 65 tronçons couvrent 3 324 m de la rive gauche. Les cotes sont raccordées au terrain adjacent en évitant les hauts murs du château. Le quai de Ligny reprend son front bâti. La scène de 1980 simplifie le chantier de la voie rapide, qui s’est poursuivi dans les années 1980.
- [Rocade et A87](Chantier.md). Les 23 axes de travail ont trois calendriers. La dernière date de correction est 1965, 1980 ou 2000. Sur les dernières vues avant le prolongement de l’A87, la plateforme de la RN 260 est protégée dans une bande de 12 m de part et d’autre de son axe, avec un raccord progressif de 9 m.

## Calcul du terrain et limites

Le [générateur](../../../outils/chrono/relief.py) travaille avant découpage en tuiles. Il utilise le meilleur niveau de détail disponible pour construire le relief environnant. Sur les axes autoroutiers, il prolonge les pentes entre les points conservés par interpolation harmonique à plusieurs résolutions. Les petites surfaces enclavées entre les bretelles et deux plateformes identifiées sur les vues de 2008 sont traitées avec le talus. La transition occupe environ 14 m supplémentaires. Les surfaces théoriques des notices décrivent les tracés initiaux, avant ce raccord et les exclusions. Les berges utilisent les cotes locales indiquées dans le tracé plutôt qu’une interpolation entre deux rives.

Les cours d’eau et les plans d’eau restent protégés par les contours vectoriels de l’atlas et une marge d’une cellule. Seuls les deux bassins routiers identifiés à Beaucouzé sont exclus de ce masque. Le lit ancien des cours d’eau n’est pas reconstitué. Le LiDAR récent peut conserver la trace de fossés, chemins, remblais ou parcelles non documentés. Les travaux entre deux visites ne sont pas simulés.

Le fichier de 226 085 octets contient 57 blocs de valeurs locales pour les six grilles du moteur aux pas de 1, 2, 5 ou 25 m. Le tableau de calcul compte 403 035 modifications de nœuds, dont 201 887 écarts d’au moins un mètre. Les résolutions et les dates peuvent couvrir les mêmes points, donc ces nombres ne sont ni des surfaces ni des positions uniques.

Le [lecteur](../../../app/src/main/assets/atlas/relief-temps.js) ne modifie jamais la grille source. Une clé de cache distincte accompagne chaque profil. Le test vérifie 952 raccords de bords, toutes dates confondues, et contrôle la réversibilité des changements. Un second test compare les niveaux dans les deux fenêtres du moteur de carte après permutation des dates aux cinq points de visite.

## Reproduction locale

Une fois les données de l’atlas installées, utiliser Node.js, Python avec NumPy, Pillow et SciPy, Chromium et Playwright.

```sh
mkdir relief
node outils/chrono/eaux.mjs > relief/eaux.ndjson
python3 outils/chrono/relief.py relief
node tests/relief_temps.mjs
node tests/voirie-temps.mjs
python3 tests/atlas_historique.py relief/parcours --parcours
python3 tests/atlas_historique.py relief/apres --sites tests/cadrages_relief.json
```

Pour la comparaison des versions, exécuter le même jeu de cadrages dans un second dossier avec les ressources de la révision `4305284` et le script de capture courant. Puis exécuter `python3 outils/chrono/galerie_relief.py relief/avant relief/apres relief.html`. Les 26 comparaisons incluent des témoins, dont les deux têtes du tunnel en 2010.
