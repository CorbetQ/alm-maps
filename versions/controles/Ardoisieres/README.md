# Les Ardoisières · Vérifications de la version 2.8.0

[Norme du projet](../../../docs/ardoisieres/README.md) · [Inventaire par commune](../../../docs/ardoisieres/communes.csv) · [Rapport de version](../../../docs/versions/2.8.0-Les-Ardoisieres.pdf) · [36 paires de vues avant et après](https://github.com/CorbetQ/alm-maps/releases/download/v2.8.0/Angers-Loire-Carte-2.8.0-Comparateur.html)

## Du survol à la rue

Le [recueil à hauteur de piéton](Promenades.pdf) regroupe 58 vues, une de jour et une de nuit par commune. Chaque rue dispose d’un lien vers son emplacement dans OpenStreetMap. Les deux rendus utilisent la même caméra à 1,70 m au-dessus du terrain. Le moteur de promenade applique ses propres matériaux et éclairages. Le banc de contrôle place un dégradé derrière les zones transparentes du ciel. Les enseignes, certains numéros et l’éclairage des baies illustrent le style de la carte.

La [rue du Lavoir](Lavoir.md) illustre la reprise d’une toiture dont le raccord laissait voir le ciel. Les quatre vues aériennes complémentaires montrent deux angles de la même église avant et après correction. [Ouvrir cette église dans Blender](Clocher.blend).

![Rue du Lavoir en promenade après reprise des raccords du clocher](Lavoir-2.8.0.jpg)

## Rotation et distance

Le [fichier de mesures](rotations.csv) couvre les 29 mêmes points. À chaque point, le moteur recalcule la sélection des textures pour quatre directions espacées de 90° et deux formats, paysage 1 054 × 622 et portrait 664 × 1 040. L’essai couvre ainsi 232 combinaisons. Les colonnes `turn`, `w` et `h` donnent le nombre de quarts de tour, la largeur et la hauteur en pixels.

- `en_vue` totalise 19 995 demandes de résolution supplémentaire pour les murs retenus dans le champ de vision. Une même surface peut donc être comptée plusieurs fois.
- `proche` compte les demandes qui ne disposent ni d’une texture de base individuelle ni d’une texture complémentaire à moins de 18 m. Aucune dans ces 232 essais.
- `loin` en dénombre 902 entre 18 m et la limite de calcul de 82 m. Ces cas se répartissent entre Angers (743), Les Ponts-de-Cé (67) et Savennières (92). Le moteur utilise alors un modèle partagé ou une teinte simplifiée.

Ces comptes ne mesurent ni la conformité des baies avec les façades réelles, ni la netteté de chaque pixel. Le test vérifie les demandes de texture de la scène, y compris les murs susceptibles d’être masqués par le premier plan. La densité du mobilier et le détail des espaces privés varient selon les données disponibles.

### Reproduire les essais

Depuis la racine du dépôt, après installation des données de l’atlas, avec Python 3, Playwright et Chromium.

```sh
python3 versions/controles/Ardoisieres/promenade.py captures
python3 versions/controles/Ardoisieres/promenade.py captures --rotations
```

L’option `--choix 49007 49298` limite le périmètre à Angers et Saint-Léger-de-Linières. Les coordonnées proviennent des [cadrages de la carte](../../../outils/ardoisieres/cadrages.json). Les [angles initiaux](angles.json) sont enregistrés en radians à partir du nord. Les régénérations utilisent les données cartographiques du dépôt et le moteur embarqué dans Chromium. La restitution des polices et des effets graphiques peut varier selon le système.

## Application Android

Le [contrôle de distribution](https://github.com/CorbetQ/alm-maps/actions/runs/52314885424) reconstruit les fichiers Blender, vérifie les sources du rendu puis contrôle la signature de l’APK. Les essais Android partent de la version 2.7.0 installée sur un émulateur configuré en Pixel 5 sous Android 13. Ils couvrent la mise à jour, les commandes de la carte, l’accès aux rames et aux niveaux d’eau, les rapports de version, le thème sombre et la visite de l’IceParc.

[Captures Android, carte, IceParc et liste des rapports](Android.jpg) · [Temps de dessin et contrôles de retour de caméra](Mesures.md)

Les essais chronométrés tournent séparément dans Chromium. Ils ne mesurent pas la consommation énergétique ni le débit d’images sur un téléphone physique.

Cartographie Angers Loire Métropole, © contributeurs OpenStreetMap, IGN BD TOPO, LiDAR HD et BD ORTHO. Eaux EC JRC/Google.
