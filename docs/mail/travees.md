# Rue du Mail à Angers · relevé de façades

Depuis le [point de promenade 49007](../../outils/ardoisieres/cadrages.json), avec un cap de −0,5738 radian, le côté impair se trouve à droite et le côté pair à gauche. Le [module de la rue du Mail](../../app/src/main/assets/atlas/travees-mail.js) corrige huit pans sur sept emprises. Les autres rues gardent leur propre traitement.

## Lecture des photographies

Dix panoramas du 8 mai 2026 donnent vingt vues latérales. Les numéros de voirie, les enseignes, les interruptions de corniche et l’angle du carrefour permettent de suivre les façades d’une vue à la suivante. Les positions GPS des prises de vue présentent un décalage latéral apparent de plusieurs mètres. Les indications sur les portes et les changements de volume ont donc servi de repères complémentaires.

Les arcs surbaissés passent au-dessus des baies du premier étage, parfois par paires. Côté pair, une ligne de ferronnerie et de consoles court au-dessus de cette rangée. À droite, la partie basse du n° 29 se termine sur une corniche. La construction haute voisine porte des garde-corps isolés dans l’embrasure de ses fenêtres. Ces observations ont conduit à supprimer sur ces pans les répétitions de balcons génériques à tous les étages.

| Repère | Identifiant et pan BD TOPO dans l’atlas | Largeur du pan | Travées avant → après | Pas moyen retenu | Arcs |
|---|---|---:|---:|---:|---:|
| 29 | 44279340 · 0 | 19,2 m | 6 → 7 | 2,7 m | 4 |
| 27, côté 29 | 44279345 · 4 | 5,7 m | 2 → 1 | 5,7 m | 1 |
| 27, partie centrale | 44279355 · 5 | 11,2 m | 4 → 2 | 5,6 m | 2 |
| 27, vers l’angle | 44279355 · 6 | 5,7 m | 2 → 1 | 5,7 m | 1 |
| 26–28 | 44279603 · 0 | 13,5 m | 4 → 3 | 4,5 m | 3 |
| 30 | 44279601 · 0 | 8,9 m | 3 → 2 | 4,4 m | 2 |
| 32 | 44279620 · 1 | 9,0 m | 3 → 2 | 4,5 m | 2 |
| Vers le 34 | 44279606 · 3 | 5,3 m | 2 → 1 | 5,3 m | 1 |

La largeur provient des contours de l’atlas. Le pas est la largeur divisée par le nombre d’axes estimés sur les photos. Pour une seule travée, cette valeur indique la largeur du module entier. Le n° 29 est le cas le plus irrégulier. Les quatre arcs couvrent deux, deux, une puis deux baies depuis l’extrémité côté 31. L’espacement réel varie au sein des paires et la simulation conserve une trame régulière. Certaines ouvertures étaient occultées ou en travaux.

## Couleurs et géométrie

Les teintes décrivent les surfaces visibles le jour de la prise de vue. Les reflets, l’ombre et la balance des blancs limitent leur précision. Les échantillons proviennent de rectangles pris sur les menuiseries, en évitant autant que possible le verre et les lettres. La couleur graphique retient une valeur représentative des médianes sRGB.

| Devanture ou porte | Échantillons | Couleur retenue |
|---|---|---|
| 26–28, vert grisé | Vues 9 et 10, `#A3A58D`, `#9BA08B`, `#9C9F8C`, `#929786` | `#9CA08B` |
| 30, bleu | Vues 7 et 8, `#4D65AE`, `#4E67B5`, `#516BB6` | `#5069B5` |
| 32, anthracite | Vue 6, `#5B5A56`, `#494745` | `#54514D` |
| Vers le 34, gris brun | Vue 5, `#6A6760` | `#6A6760` |
| 29, petite porte grise | Vue 3, environ `#A6A7AA` | `#A7A7AA` |

Le bleu du n° 30 se retrouve sur le montant à gauche de la vitrine et sur les panneaux de la porte. Pour contrôler le relevé, redresser les vues 7 et 8 vers la gauche du panorama, à −90° du centre, avec une focale de 326,4 pixels. Dans un cadrage de 695 × 205 pixels, point principal à (347,5, 105,8), les rectangles de la vue 7 vont de (387, 107) à (414, 153), ceux de la vue 8 de (112, 95) à (156, 120) et de (456, 82) à (483, 156). Les coordonnées partent du coin supérieur gauche.

Les arcs, leurs appuis, les consoles et les cadres de ferronnerie sont dessinés en relief. La hauteur des arcs s’adapte aux niveaux et la ferronnerie nécessite un étage disponible au-dessus de la corniche. Le moteur conserve les hauteurs existantes, qui peuvent différer de la photo, notamment près du 30. Le tracé parabolique des arcs, les épaisseurs, les croisillons et les espacements des consoles sont des interprétations graphiques. Les détails les plus fins apparaissent en vue proche. L’intervention ne modifie ni les données cadastrales ni les adresses. L’identifiant, l’indice du pan et une vérification de longueur limitent la reprise aux pans relevés.

## Sources

Les originaux SD sont consultables sur Panoramax IGN. © mw014, 8 mai 2026, [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Ils restent hébergés sur la plateforme. L’ordre suit la progression vers le carrefour.

[Vue 1](https://panoramax.ign.fr/api/pictures/52a0793b-7a7b-4062-89be-68fea6141732/sd.jpg) · [Vue 2](https://panoramax.ign.fr/api/pictures/2832af0d-b959-43c3-a14d-98fe4ab5c54a/sd.jpg) · [Vue 3](https://panoramax.ign.fr/api/pictures/9eb1eac6-b988-41c0-8185-724e3037c6d0/sd.jpg) · [Vue 4](https://panoramax.ign.fr/api/pictures/cf8a5765-bccd-4ff7-b699-281a7962aa30/sd.jpg) · [Vue 5](https://panoramax.ign.fr/api/pictures/d19f5fdb-d927-4b03-8db8-128d10344f35/sd.jpg) · [Vue 6](https://panoramax.ign.fr/api/pictures/553500f8-1875-4b64-9aef-4083564901e8/sd.jpg) · [Vue 7](https://panoramax.ign.fr/api/pictures/3a397bb7-e6bf-46d0-a744-5dbb48557dac/sd.jpg) · [Vue 8](https://panoramax.ign.fr/api/pictures/7b719c35-d735-4702-8eef-2bc552e7a04a/sd.jpg) · [Vue 9](https://panoramax.ign.fr/api/pictures/a3bb37c8-6c0f-4ea4-bd65-c16c0aa1850b/sd.jpg) · [Vue 10](https://panoramax.ign.fr/api/pictures/305debc3-2652-4ada-b292-035427c5fedf/sd.jpg)
