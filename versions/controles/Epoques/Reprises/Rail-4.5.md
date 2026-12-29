# Réseaux ferrés, vérifications 4.5.0

## ALC-143 · Angers – Trélazé, ligne de Loudun

Sur la vue IGN d’août 1923, mission 1522-0411, image 0087, le tracé précédent (rouge, nouveau.jpg) s’écartait au nord-est du faisceau. L’axe de Noyant (jaune) suivant le couloir visible a servi à interpoler la courbe sud-ouest (cyan). Vues complémentaires 0088 de la même mission et 0060 de la mission 1522-0401 du 21 août 1923. Calage du dépôt sur 24, 56, 88 points respectivement. Résidus médians 3,87, 3,62 et 3,42 m. Les URL des originaux figurent dans urls.json.

Le raccord de 1 035,31 m supprime deux intersections avec le Petit Anjou. Distance minimale entre les axes modélisés sur la reprise 5,17 m. La valeur de conception de 5,4 m sur la portion parallèle est indicative. Pas d’intersection avec les polygones de bâtiments du précédent contrôle 1900 et 1925 après retrait intérieur de 80 cm. Il reste à confirmer le plan de pose et les différences antérieures à 1923. La ligne administrative SNCF ne sert pas de référence de précision métrique pour cette emprise ancienne.

## ALC-100 · Saint-Laud

Le repère du Petit Anjou quitte l’emplacement arbitraire au sud des voies. Il suit le départ vers Noyant en 1900, le milieu de la liaison en 1925 et le faisceau marchandises de Pruniers en 1950. Les vues 0021 et 0030 de la mission 1522-0401 montrent le passage sur l’espace du parvis. Pour ce passage de 1925, les traverses apparentes sont remplacées par un revêtement continu et des rails à gorge. Le matériau et le détail des manœuvres ne sont pas établis.

## ALC-147 et 148 · Tram actuel

Angle maximal entre deux segments successifs du rendu dans un rayon de six mètres autour des raccords. Trajet 99, sommet 9, de 2,35° à 1,52°. Trajet 211, sommet 20, de 2,83° à 1,69°. Le lissage est restreint aux petits raccords et garde les embranchements ancrés. Déplacement maximal de chaque sommet de rendu vers le segment source le plus proche 6,99 cm, sur 240 axes avant découpe des ponts. 9 757 sommets contre 9 614 auparavant. Le mouvement des rames et les vitesses de simulation sont préservés. Ces deux changements ne valident pas les rayons de pose.

## ALC-101, 102, 103, 175 et 210

Les références des prises de vue de la place Ney, de la place Lionnaise, des routes de Nantes et de Paris, de Trélazé et d’Érigné figurent dans les fiches correspondantes. Les clichés confirment les repères routiers, restent insuffisants pour modifier les positions des terminus et pour résoudre les divergences de longueurs publiées.

## Contrôles passés

Node 24.22.3. tests/reseaux_temps.mjs, tests/rails_confluences.mjs, tests/tram_confluences.mjs (34 393 courses, 6 393 600 états), tests/tram1925.mjs, tests/couloirs_tram.mjs avec et sans --1925. Aucun contrôle de fréquence d’affichage Android effectué sur ce lot.
