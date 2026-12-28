# Les Ardoisières · Matières et échelles

[Planche des neuf matières](Parements.png) · [Plaques de relief éditables dans Blender](Parements.blend) · [Textures PNG](../../outils/ardoise/textures)

![Les textures et trois exemples de façades dessinées par le moteur de la carte](Parements.png)

## Principes de dessin

Le soubassement d’[Arborescence](../saint-aubin/tours.md) distingue les lames de bois des allèges minérales. À [Métamorphose](../saint-aubin/tours.md), les châssis vitrés et les rives soulignent les changements de niveau. Sur l’[IceParc](../saint-aubin/glace.md), le rythme des joints de bardage accompagne les courbes. Trois choix en découlent pour les constructions courantes.

- Garder le relief du mur lisible sous les encadrements, sans couvrir les baies, les portes ni les enseignes. Réserver les vitrages, les structures et les couleurs particulières aux modèles documentés.
- Fixer les motifs au bâtiment en mètres. Le cap, la position de la caméra et le nombre de fenêtres ne doivent pas déplacer les joints. La résolution peut varier avec le zoom.
- Conserver la silhouette, les hauteurs et les teintes qui distinguent les quartiers. Le relief de surface module la couleur. Il ne modifie ni les données IGN ni les points utilisés pour sélectionner un bâtiment.

## Plaques et contrôle

Le [générateur Blender](../../outils/ardoise/parements.py) crée neuf surfaces périodiques et leurs reliefs géométriques. Les hauteurs des éléments, les variations de matière et le sens des joints sont définis séparément. Le calcul des normales sur une bordure supplémentaire permet de reproduire le raccord entre plaques. La bordure est retirée à l’enregistrement. La variation de lumière est conservée sur les sommets dans l’attribut `variation` et dans des images à huit bits par pixel.

| Usage | Matières | Période de répétition | Image |
|---|---|---:|---:|
| Couverture | Ardoise, tuile, zinc à joints debout | 3,20 m | 128 × 128 |
| Mur | Tuffeau, schiste, enduit, bois, bardage métallique | 3,20 m | 128 × 128 |
| Sol | Enrobé | 12 m | 256 × 256 |

Les valeurs de gris sont centrées sur 128. L’écart de la moyenne au neutre reste inférieur à 0,15 pour chaque texture. Le contraste local est limité à ±30, et à ±25 pour l’enrobé. Les silhouettes personnalisées et les photographies redressées de lieux précis restent prioritaires. Le choix du matériau courant repose sur l’usage, le style architectural et la teinte déjà attribuée d’après l’orthophoto. La finition exacte de chaque bien reste une interprétation graphique.

Les [modules du moteur](../../app/src/main/assets/atlas/parements.js) utilisent le même jeu de valeurs que les PNG. Les traitements de couleur suivent les conventions de chaque moteur. Blender module un pigment en lumière linéaire et ajoute un relief d’ombrage. La carte module les composantes sRGB du style illustré. Les couvertures Blender et les grandes surfaces utilisent une projection horizontale continue. En survol, les versants réguliers ajustés utilisent la longueur développée de la pente. La taille minimale d’affichage, la distance et la capacité de l’atlas graphique limitent la restitution des détails à l’écran.

## Budget et reproduction

Le calcul des niveaux de détail s’effectue à la première utilisation. Avec les neuf textures et les quatre résolutions, les tableaux de gris occupent au total 261 120 octets par contexte JavaScript. Le cache des versions teintées est limité à 24 canevas. Ce budget exclut la mémoire graphique et les scripts. Les plaques Blender restent hors de l’application Android.

Depuis la racine du dépôt avec Blender 4.3 et NumPy, Node 24, Python et Playwright avec Chromium dans `/usr/bin`.

```sh
blender -b -t 2 -noaudio --factory-startup --python-exit-code 1 -P outils/ardoise/parements.py
blender -b -t 1 -noaudio --factory-startup --python-exit-code 1 -P tests/plaques_blender.py
node tests/parements.mjs
node tests/architecture.mjs
python outils/ardoise/echantillons.py
```

Le [contrôle Blender](../../tests/plaques_blender.py) relit les 196 608 faces des neuf plaques et vérifie l’égalité exacte des hauteurs et des variations de lumière entre les deux bords de chaque axe. Le [contrôle automatisé](../../tests/parements.mjs) compare les pixels des PNG et de la carte, le centrage des neuf niveaux de gris moyens, les limites de contraste, les classifications des 50 styles et la répétition de chaque niveau de détail sur les deux axes en coordonnées positives et négatives. La [planche](Parements.png) montre les couleurs d’exemple et trois assemblages de travées du moteur embarqué. Les longueurs affichées donnent la période de répétition, indépendamment de la largeur du recadrage.
