# Aquavita • 67 variantes implantées

Les 41 variantes BD TOPO se substituent au modèle courant sur les mêmes identifiants. Elles couvrent 22 serres, 6 halles à versants, 6 halles à lanterneaux et 7 toits à capteurs présumés. Les 26 contours OpenStreetMap supplémentaires couvrent 4 pavillons de l’Atoll, 3 halles, 5 volumes circulaires techniques et 14 châteaux d’eau. L’ensemble couvre 17 communes.

Le [tableau des mesures](variantes.csv) donne l’identifiant, le centre local du modèle en mètres, les cotes, le lien vers chaque orthophoto IGN et le nombre de prises de vue de rue candidates de la recherche spatiale. Le [journal des vues de rue](variantes-rue.csv) en donne les auteurs, dates, licences et liens. Les 67 contours ont été superposés aux orthophotos. La recherche Panoramax a ramené 103 correspondances pour 36 sites. Après dédoublonnage et ajout d’un cliché signalé dans OpenStreetMap, 83 vues distinctes ont été examinées. Beaucoup montrent des haies, des bâtiments voisins ou même un tunnel. Une correspondance géographique ne valide donc pas une façade. Pour 31 sites, aucune vue de rue exploitable n’est ressortie de cette recherche. Les photos ne sont pas distribuées avec les modèles.

## Ce que les photographies changent

- Les [pavillons de l’Atoll](https://panoramax.xyz/#pic=fbf79467-f861-458c-9691-3036d0b7831a) présentent une coque blanche jusque près du sol côté parking, avec des joints fins. Les vitrines côté galerie restent une hypothèse.
- La [vue des réservoirs](https://panoramax.xyz/#pic=cb6e3c31-fbef-4fa6-bae4-9b5f39704849) précise les épaulements, les petites ouvertures et les antennes du groupe o102 à o105. Les antennes sont schématiques et exclues de la cote du toit.
- Le [château d’eau de Sainte-Gemmes](https://panoramax.xyz/#pic=d65eb42e-e056-4c82-8e5c-117a0bf5a13e) a un fût étroit et des ouvertures étagées. Celui du [boulevard Henri Dunant](https://panoramax.xyz/#pic=b2c768ce-cc23-414d-a985-64e29ebae570) s’évase progressivement. Le rayon du pied d’environ 6,5 m est distinct de la couverture d’environ 14 m. Sur six tours près de la rue Chèvre, la coupe radiale du modèle de surface et les vues du ciel suggèrent une couronne de 11,2 m de rayon sur un fût de 6,6 m.
- Le hall [g4](https://panoramax.xyz/#pic=08978d62-e3dd-4170-a223-b7fe6fa5a16a) reprend le rythme de panneaux orangés et [g6](https://panoramax.xyz/#pic=4743652b-bbd3-4a36-84ec-28d3efe72ba6) un bandeau sombre sur base claire. La division des baies, les nervures, les matériaux et les petits équipements restent interprétés.

## Contrôle des cotes

Les mesures portent sur 64 972 cellules du modèle numérique de surface LiDAR HD IGN à 1 m. Les percentiles P10, P50 et P90 sont calculés dans le contour érodé de 1,25 m. Le sol de référence correspond au 20ᵉ percentile à 1,5–5 m du bord. Pour les six tours o427, o433, o434, o435, o439 et o446, la couronne plus éloignée de 5,5–21 m évite de mesurer le surplomb des cuves comme sol. Les hauteurs des modèles OSM reposent sur le P90 relatif. Les 41 volumes BD TOPO conservent leur hauteur de rive. Plusieurs prises de vue aériennes montrent un édifice dont le modèle de surface restitue surtout le sol, notamment g14 et des serres de Loire-Authion. Les millésimes différents et les couvertures translucides peuvent expliquer certains écarts. La géométrie des toits est une hypothèse, sans garantie de précision cadastrale.

## Affichage et reproduction

En mode détaillé avec les toits activés, les deux caméras 3D partagent les mêmes triangles. La sélection passe par le tampon de la vue aérienne. En promenade, les collisions reposent sur les pieds des tours. Le plan dessine les faces hautes au-dessus des emprises à partir de 0,48 pixel par mètre. Les modes allégés ou thématiques conservent les formes simplifiées. Le cache décode au plus vingt modèles simultanément. Sous 2,1 pixels par mètre, le survol omet les petits accessoires, ramenant le total théorique de 127 576 à 39 929 triangles. Seules les maquettes dans la fenêtre sont dessinées.

Depuis la racine du dépôt, ces commandes relisent les deux scènes de Saint-Aubin, appliquent les corrections, produisent la scène implantée et régénèrent le module de données. Le test vérifie les 67 identifiants sur les tuiles réelles, les hauteurs, la sélection, la projection du plan et le remplacement des anciens volumes.

```sh
blender -b --factory-startup --python-exit-code 1 --python outils/aquavita/variantes/export.py -- /tmp/variantes
node tests/variantes.mjs
```

Sources des géométries et des cotes © IGN, BD TOPO®, BD ORTHO® et LiDAR HD sous [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Contours complémentaires © [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL 1.0.
