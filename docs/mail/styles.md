# Façades du Mail

La bibliothèque conserve les [50 prototypes Blender](../architecture/Angers-50-styles.blend) et leurs ouvertures. La révision porte sur le dessin des menuiseries, les vitrines, les reliefs proches et la pose des lucarnes. Les bâtiments qui possèdent une maquette spécifique gardent leur géométrie.

## Des photographies aux styles

Les [182 panoramas Panoramax du catalogue](../architecture/styles.md) proviennent de dix communes. Chaque style dispose de trois à huit vues. Plusieurs prises peuvent montrer le même édifice. Les sélections ont été revues dans leur perspective d’origine, puis un rectangle par image a été tracé sur la façade. Les 182 fichiers SD analysés correspondent aux empreintes SHA-256 du [registre des cadrages](../../outils/architecture/cadrages.json).

Les couleurs de fond, toits et affectations de la bibliothèque de base restent disponibles. Les mesures de ce chapitre portent sur des familles de façades. Quand la même famille s'applique dans une autre rue ou commune, les détails représentent une interprétation. L’état d’ouverture des volets, l’intérieur des commerces et les reflets ne sont pas observés en temps réel.

| Famille | Indices visibles et traduction dans le dessin |
|---|---|
| 01–04 · maisons de ville | Persiennes claires rue Dupetit Thouars, contrevents contrastés dans les faubourgs, linteaux et portes à panneaux. |
| 05–13 · pavillons et rangées | Garages avec petits vitrages, fenêtres jumelées, huisseries sobres, stores à différentes hauteurs. |
| 14–19 · levées et bourgs | Encadrements en pierre claire. Le contraste reste particulièrement marqué entre la maçonnerie de schiste et le pourtour des ouvertures du type 17. |
| 20 et 39 · pans de bois | Les montants, décharges et traverses Blender restent visibles autour des nouveaux vitrages. |
| 21–27, 29–31, 33–35 et 38 · immeubles | Baies, allèges, ferronneries et balcons selon la famille. Les alternances de stores suivent le rang de la travée et l’étage. |
| 28, 32, 36, 37 et 42 · grandes baies | Meneaux supplémentaires dans la trame vitrée. Les reflets restent inscrits dans chaque carreau. |
| 40, 41 et 43–45 · commerces urbains | Encadrements colorés, impostes et présentoirs stylisés en pied d’immeuble, sous les logements. Les devantures déjà localisées gardent leur propre traitement. |
| 46–50 · périphérie commerciale | Vitrages resserrés autour de l’accès et panneaux de bardage sur les côtés. Les niveaux supérieurs gardent une enveloppe technique. |

Les [zones de lecture](../../outils/mail/styles-zones.json) suivent l’ordre des prototypes puis des liens de la [liste des photos](../../outils/architecture/styles.json). Chaque rectangle est exprimé sur une miniature de 156 × 116 pixels, dans l’ordre gauche, haut, droite, bas. La perspective calculée pour les mesures fait 320 × 240 pixels. Les pixels très verts ou bleu clair sont filtrés pour atténuer la présence des feuillages et du ciel.

Le script relève le 15ᵉ et le 85ᵉ centile de la luminance pondérée sur les canaux sRGB, ainsi que l’écart médian entre rouge et bleu dans les tons compris entre les 60ᵉ et 85ᵉ centiles. La médiane de chaque indice sur les photographies d’une famille donne les [trois valeurs utilisées par le moteur](../../app/src/main/assets/atlas/photo-styles.js). Ces valeurs règlent le contraste des zones d’ombre et la chaleur des reflets et des encadrements, dans des bornes fixes. L’orientation de la caméra, l’exposition et la météo rendent incertaine la couleur absolue de l’enduit.

## Du module aux deux vues

Les [menuiseries](../../app/src/main/assets/atlas/menuiseries.js) reprennent les cotes en centimètres du verre exporté par Blender. Chaque motif de 128 × 128 pixels est construit une fois et conservé en mémoire. Les deux vues relisent les mêmes pixels. Quarante styles disposent aussi d’une variante à store partiellement baissé. Le choix reste fixe quand la caméra tourne.

En promenade, à moins de 18 m du milieu d’un pan, le pourtour de la baie peut recevoir 16 triangles supplémentaires. La saillie vaut 8,5 cm pour un modèle moderne et 12,4 cm pour un modèle traditionnel. La vue aérienne utilise ce détail à partir de 7,5 pixels par mètre. Les pans trop étroits, trop chargés ou mitoyens restent exclus. Une lucarne exige une pente compatible au centre et sous ses deux joues, à 66 cm de part et d’autre de l’axe. Les pans étroits, les arêtiers et les versants incomplets peuvent donc en recevoir moins.

## Reproduire les contrôles

Depuis la racine du dépôt, ces commandes relisent le registre et vérifient les projections des menuiseries. Le premier test demande les données d’atlas installées.

```sh
node tests/architecture.mjs
node tests/menuiseries.mjs
```

Le test dédié compare 63 000 échantillons de travées entre la promenade et la vue en survol sur une configuration synthétique. Il vérifie aussi la position du relief, les murs sans baies et une lucarne sur un versant complet puis tronqué. Cette comparaison porte sur les textures des ouvertures avant l’éclairage, le filtrage à distance et la composition des autres éléments de façade.

Pour relire les 50 styles hors connexion, avec Python et Playwright, la commande suivante produit deux planches PNG. Les quatre travées et les deux niveaux identiques facilitent la comparaison. Les proportions seront adaptées à l’emprise dans la carte.

```sh
python3 outils/mail/styles-apercu.py /tmp/styles-mail
```

Pour retrouver les paramètres photographiques, placer les vues SD d’origine sous leur identifiant suivi de `.jpg` dans un ou plusieurs dossiers locaux. Le script demande Python 3.10 ou plus récent, NumPy et Pillow. Aucune photographie n’est intégrée au module généré. Les [crédits et licences](../architecture/styles.md#crédits) des contributeurs Panoramax restent attachés aux sources.

```sh
python3 outils/mail/styles.py /chemin/panoramas > /tmp/photo-styles.js
diff -u app/src/main/assets/atlas/photo-styles.js /tmp/photo-styles.js
```
