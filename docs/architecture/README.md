# Maison d’Adam · Les bâtiments des 29 communes

Le [comparateur](comparateur.html) s’ouvre localement dans un navigateur. Les maquettes s’affichent hors connexion. Sélectionnez une vue pour charger la photographie auprès de Panoramax. Le fichier [styles.json](../../outils/architecture/styles.json) indique les lieux de prise de vue et les choix de modélisation.

La [révision Belle-Beille](../bellebeille/README.md) fournit le nouveau bilan, les toits révisés et les façades complémentaires. Les effectifs de cette page correspondent à l’édition Maison d’Adam.

## Ouvrir les scènes

Téléchargez les [fichiers Blender de la version 2.1.0](https://github.com/CorbetQ/alm-maps/releases/download/v2.1.0/Angers-Loire-Carte-2.1.0-Blender.zip). Utilisez Blender 4.3 ou ultérieur et activez les couleurs de matériau en affichage solide. Pour supprimer l’écrêtage au niveau d’une rue, réduisez la distance de fin de la vue et zoomez sur la sélection.

| Fichier | Contenu et utilisation |
|---|---|
| Angers-bati-01.blend à Angers-bati-06.blend | Enveloppes urbaines et toits répartis par tuiles. Chaque objet regroupe plusieurs constructions. L’attribut entier de face `bdtopo` permet d’isoler une construction. |
| dimensions.json | Identifiant numérique de l’atlas associé à la hauteur de gouttière estimée, à l’écart vers le faîtage et au numéro du fichier Blender. |
| Angers-50-styles.blend | Une collection par prototype de façade. Chaque corps porte le nom de la référence et les liens vers les prises de vue. Les éléments identiques sont des instances liées. |
| reperes.blend | Détails particuliers et abords, à consulter avec l’[inventaire des lieux](../reperes/inventaire.md). |
| bilan.json | Nombre d’objets couverts et taille de chaque secteur dans l’archive. Le [bilan du dépôt](bilan.json) précise aussi les affectations par style. |

Les six scènes de base partagent une origine à 47,47° N, 0,555° O. Le Mercator local est ramené à l’échelle de cette latitude. Dans Blender, X pointe vers l’est, Y vers le nord et Z vers le haut, en mètres. Le moteur Android utilise Y vers le sud. Les altitudes de référence sont en IGN69. Les enveloppes sont ouvertes sous le terrain et ne contiennent ni intérieur ni voirie. Les prototypes sont une bibliothèque à part. L’application assemble les détails visibles à la demande.

## Ce qui a été reconstruit

Les 290 tuiles contiennent 165 383 objets BD TOPO en service. Les 6 724 maillages LiDAR fins et les 150 904 maillages du modèle numérique de surface sont associés à leur identifiant, indépendamment du découpage des tuiles. Blender crée les versants et descend les arêtes libres jusqu’au soubassement. Sur les 7 755 objets sans maillage, la hauteur du contour IGN donne une enveloppe de remplacement à sommet plat. Une même propriété peut comporter plusieurs objets. Certains contours regroupent plusieurs logements.

Le contrôle local retrouve les 165 383 identifiants, 6 357 577 sommets et 8 244 862 faces après réouverture des six scènes. Les 99 triangles de surface horizontale nulle sont ignorés. Une altitude incohérente avec l’emprise ou la hauteur déclarée ne doit pas servir de référence pour une mesure de terrain.

Le moteur réutilise les toits du lot de données immuable et les paramètres extraits dans Blender. Les modèles lourds restent en téléchargement séparé. Les détails de baie, balcon, lucarne, volet et vitrine sont lus sur les maillages des prototypes. Les deux vues utilisent les mêmes motifs. Une lucarne requiert un versant suffisamment incliné dans le bon sens. Les objets identifiables déjà dotés de maquettes particulières ont la priorité.

## Comment lire les façades

Les [182 références photographiques](styles.md) couvrent dix communes. Le comparateur documente la diversité observée. Un style appliqué ailleurs est une analogie. Les paramètres tiennent compte de l’usage, de la largeur du pan, de l’emprise, du nombre de niveaux, de l’altitude du bord de toiture et de la proximité des prises de vue. Les 50 styles sont employés sur 88 431 emprises. Les 61 381 cas de parois techniques comprennent des annexes, de très petites emprises, des serres et des halles. Les autres objets conservent leurs traitements spécialisés ou simplifiés.

Les photographies de rue donnent 18 rapprochements probables avec des emprises par recoupement de plusieurs visées. Quinze orientent directement la sélection du style. Trois sont déjà des lieux à traitement dédié. Quatre angles supplémentaires ont été relus grâce au [panorama Beaurepaire](https://panoramax.ign.fr/api/pictures/3e874930-9568-4105-9498-908255ad14dd/sd.jpg) de mw014 du 8 mai 2026. La maçonnerie claire, les enseignes et les balcons y remplacent notamment des colombages attribués par proximité.

Les tests d’espace libre utilisent trois positions à deux profondeurs sur les pans de plus de 1,38 m. Sur 220 555 pans au moins une sonde rencontre un volume. La production évite alors les saillies ordinaires. Ce filtre peut omettre des fenêtres partiellement libres. La recherche d’une entrée privilégie les points de façade localisés, puis les rues proches. Une porte reconstituée ne constitue pas un accès certifié. Seuls des relevés d’élévation et des photographies supplémentaires pourraient établir les détails de chaque façade des 29 communes.

## Reproduire et vérifier

Depuis la racine du dépôt, après installation des données avec `bash outils/installer_atlas.sh`, utilisez Node.js 24, Python 3.12 avec NumPy et Shapely 2, Blender 4.3 et les fichiers sources fournis. Le calcul du registre photographique est séparé du rendu. Il est inutile de redemander les 182 photographies pour compiler l’application.

```sh
set -euo pipefail
mkdir -p .donnees/architecture
D=.donnees/architecture
node outils/architecture/emprises.mjs | gzip -1 > "$D/tuiles.gz"
blender -b -t 2 --factory-startup --python-exit-code 1 -P outils/architecture/metropole.py -- "$D"
blender -b -t 2 --factory-startup --python-exit-code 1 -P outils/architecture/verifier.py -- "$D"
python3 outils/architecture/mitoyens.py "$D/tuiles.gz" "$D/limites.json"
python3 outils/architecture/orientation.py "$D"
blender -b --factory-startup --python-exit-code 1 -P outils/architecture/atelier.py
blender -b docs/architecture/Angers-50-styles.blend --python-exit-code 1 -P outils/architecture/vues.py
python3 outils/architecture/repartir.py "$D"
node tests/architecture.mjs
node tests/reperes.mjs
python3 outils/architecture/emballer.py "$D" "$D/Angers-Blender.zip"
```

© IGN BD TOPO, LiDAR HD et BD ORTHO sous Licence Ouverte 2.0. © contributeurs OpenStreetMap sous ODbL 1.0. Les auteurs et licences de chaque série photographique sont précisés dans les [références des styles](https://github.com/CorbetQ/alm-maps/blob/v2.1.0/docs/architecture/styles.md). Les photos sources ne sont pas redistribuées dans la bibliothèque des styles.
