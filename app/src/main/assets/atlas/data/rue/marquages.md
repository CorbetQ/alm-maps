# Marquages de chaussée du mode illustré

## Ce qui a été relevé

Les 363 extraits de 300 m de côté sélectionnés pour la version 6 couvrent des carrefours et des échangeurs dans les 29 communes. La version 7 ajoute **31 230 tracés** et conserve séparément les **19 356 bandes piétonnes**. Les zones de prise de vue totalisent 32,67 km². L’analyse se limite aux chaussées sélectionnées dans ces zones.

| Forme | Nombre | Lecture |
|---|---:|---|
| Tiret | 15 793 | Segment associé à d’autres traits alignés |
| Trait | 14 267 | Portion rectiligne ou courbe, parfois isolée |
| Flèche | 880 | 646 tout droit, 97 à gauche, 54 à droite, 31 tout droit ou à gauche et 52 tout droit ou à droite |
| Barre transversale | 144 | Peut correspondre à un arrêt, une rive de traversée ou un autre trait court |
| Carreau de damier | 72 | Deux couloirs de la place Monprofit |
| Hachure | 31 | Trait oblique au sein d’une série |
| Chevron | 21 | A87 et raccordement à Avrillé |
| Triangle | 19 | Marques ponctuelles aux intersections |
| Rappel de vitesse | 3 | Inscription « 30 » stylisée dans une ellipse |

Un tracé correspond à un élément de dessin. Une file discontinue fournit plusieurs tirets, une ligne continue peut être découpée et aucun de ces nombres ne constitue un inventaire de la signalisation réglementaire.

## Méthode

Le traitement part des masques V6 de couleur et de contraste. Il relit aussi la luminance de la BD ORTHO® à l’emplacement des composantes détectées. Les pixels sont échantillonnés tous les 15 cm dans le repère local de la carte. Les axes et largeurs de chaussées proviennent du réseau fondé sur OpenStreetMap.

Pour chaque composante, l’analyse des axes principaux donne une direction initiale. La mesure des centres successifs sur des tranches d’environ 1,3 m suit les courbes. Les centres sont lissés, puis simplifiés avec un seuil de 6,7 cm. L’épaisseur apparente est réduite pour compenser le flou. Sa valeur reste indicative. Un groupe de traits de longueurs proches et sensiblement alignés suggère une ligne discontinue.

Pour les flèches, une corrélation locale compare plusieurs angles et translations aux modèles visibles au carrefour Carnot, près de la mairie et dans le secteur Maine–Buffon. Les seuils de corrélation utilisés sont 0,918 pour les flèches droites et 0,85 pour les autres modèles. Un écart minimal de 0,055 est exigé entre les directions concurrentes évaluées. Les formes sont normalisées sur des gabarits de peinture observés. La direction de la voie sert de contrainte. Il reste des risques de confusion avec un tiret, une ombre ou un sens de circulation modifié.

Les **183 objets manuels** sont placés d’après les orthophotos, avec consultation de vues de rue. Certains prolongent des limites mal détectées au voisinage des masques. Les carreaux réguliers sont ajustés sur le rythme mesuré du damier. La position des trois indications « 30 » est relevée sur la photographie et les chiffres sont redessinés pour rester lisibles. Les pictogrammes vélos visibles depuis la rue mais trop indistincts en vue verticale ne sont pas inclus parmi les mesures.

## Vérifications et limites

- Le contrôle géométrique porte sur tous les objets. Aucune empreinte nominale ne coupe les rectangles de traversée V6. La sélection élimine 23 doublons, 63 candidats à faible contraste, 5 chevauchements piétons et 9 superpositions d’autres tracés.
- Un second calcul compare les niveaux de gris le long du dessin à des points voisins situés à 0,85–0,90 m. Le contraste médian atteint au moins 15 niveaux sur 255 pour 30 699 des 31 047 tracés automatiques. Cette comparaison utilise la même photographie que l’extraction.
- Sur 180 tracés manuels testés, 144 dépassent ou atteignent ce seuil et 11 ont un contraste local inférieur à 5. Les cellules claires adjacentes d’un damier peuvent fausser le test. Des hachures et des traits peu visibles ou masqués présentent une incertitude de position. Les trois ellipses de vitesse sont exclues du calcul.
- Les 363 scènes ont été dessinées sur un canevas transparent avec le module final. Aucune sortie n’était vide et le contexte retrouve ses paramètres après le dessin. Les planches de contrôle juxtaposent le cliché et le seul calque de marquage sur fond gris.
- Les prises de vue diffèrent dans le temps. Les alignements sous les véhicules, les bordures, les ombres et la peinture effacée restent incertains. L’analyse ne vérifie ni la signalisation en vigueur ni les règles de circulation. Le mode relevé conserve les masques antérieurs sans ces régularisations.

## Emplacements de contrôle

| Secteur | Tuile | Centre local en mètres | Détail |
|---|---|---:|---|
| Angers, place Monprofit | m065 | −939, −492 | Flèches, triangles et damier |
| Angers, place Monprofit, côté est | m065 | −915, −467 | Damier à cinq colonnes |
| Angers, Maine–Buffon | m004 | 453, −684 | Traversées et flèches |
| Saint-Barthélemy-d’Anjou, A87 | m019 | 3023, 219 | Biseaux d’insertion |
| Avrillé | m005 | −5097, −2770 | Chevrons progressifs |
| Angers, secteur du tramway | m064 | −395, −493 | Indications « 30 » |

## Crédits et fichiers

© IGN, BD ORTHO® via [Géoplateforme](https://data.geopf.fr/wms-r), couche ORTHOIMAGERY.ORTHOPHOTOS, requêtes du 27 décembre 2026, [Licence Ouverte Etalab 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Millésimes de prise de vue variables. Les 363 requêtes, centres et comptes par scène sont dans provenance.json.

© [Contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), extrait régional Geofabrik du 25 décembre 2026, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

Les vues de rue consultées proviennent de © mw014, Panoramax IGN, [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). La vérification comprend [l’A87](https://panoramax.ign.fr/#pic=db54506c-3912-4d4a-924f-5e20c11346b6), [la mairie](https://panoramax.ign.fr/#pic=5cd7aa82-bc90-4692-90d2-0cb7d1f174db) et [la zone 30](https://panoramax.ign.fr/#pic=97d29612-8c1c-40e5-9641-f6e9e63e2bc9) le 8 mai 2026 ainsi que [la place Monprofit](https://panoramax.ign.fr/#pic=2b2ba484-a1e0-44f9-8c5e-6446646bca5e) le 20 juin 2026. Aucune photographie de rue supplémentaire n’est embarquée dans cette couche.

La géométrie est fournie dans marques.json et dans sa copie gzip marques.bin. Le champ xy contient des coordonnées en mètres avec x vers l’est et y vers le sud. Les polygones portent closed vrai. Les ellipses de vitesse utilisent quatre coins orientés et le champ value. Le champ manual distingue les compléments dessinés à la main. Le module marques.js reçoit uniquement les objets des tuiles affichées, après lecture du masque et avant le dessin des bandes piétonnes. Les statistiques détaillées sont conservées dans stats.json.
