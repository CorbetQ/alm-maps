# Refaire les contrôles du mobilier du tram

Le [registre](../../docs/troncons) accompagne les modules déjà compilés. Aucun accès aux photographies ou aux services de l’IGN n’est nécessaire à l’application pour ces modules. Les commandes suivantes s’exécutent à la racine du dépôt. Elles utilisent Python 3.12, un dossier de travail vide hors du dépôt, plusieurs gigaoctets de transfert et les cellules de voirie de l’atlas.

## Revoir les propositions sur l’orthophoto

```bash
export RELEVES="$(mktemp -d)"
python -m pip install -r outils/troncons/requirements.txt
python outils/troncons/relecture.py
python outils/troncons/orthos.py
python outils/troncons/planches.py B13 B14 C10
```

Dans le dossier `RELEVES`, chaque fichier `*-controle.png` déroule une interstation de gauche à droite. Les carrés turquoise indiquent les mâts, les cercles roses les lampes, les formes pleines les ajouts et les segments jaunes le déplacement d’un pied. Le bas de l’image correspond au côté droit du parcours. Les graduations sont en mètres. Les clichés de rue se retrouvent par le nom de fichier et le lien du [registre des vues](../../docs/troncons/photos.csv).

La relecture s’arrête si un fichier source est absent ou si l’empreinte a changé. Pour une nouvelle campagne, utiliser un autre dossier de travail et exécuter `photos.py` puis `photos_retenues.py` à la place de `relecture.py`. Le premier recherche de nouvelles vues disponibles auprès des deux hôtes Panoramax. Le second contient la sélection complémentaire de la campagne initiale. Vérifier la pertinence des nouvelles images et leurs licences avant de mettre à jour les repères d’`ouvertures.py`. Un nouveau millésime ne reproduira pas nécessairement les mêmes résultats.

## Recalculer les placements

```bash
python outils/troncons/lidar.py
python outils/troncons/relief.py
python outils/troncons/profils.py
python outils/troncons/detection.py
python outils/troncons/voirie.py
python outils/troncons/appliquer.py
python outils/index_lumieres.py
python outils/troncons/registre.py
python outils/troncons/comparateur.py
node tests/mobilier.mjs
node tests/rails_confluences.mjs
```

Les 25 dalles LiDAR HD sont traitées par nœuds COPC dans une bande d’environ 60 m. Les 42 profils sont ensuite calculés à moins de 24 m de l’axe, en conservant les points de 0,5 à 14 m au-dessus du sol. Le rapprochement automatique des pieds existants est limité à 19 m du tracé. Des repères latéraux explicites peuvent dépasser cette limite. Les seuils de filtrage sont documentés dans `detection.py` et `appliquer.py`.

Les deux dernières étapes Python de cartographie et la génération du registre remplacent des fichiers suivis par Git. Vérifier les modifications avant leur publication. Les UID des cellules sont conservés par la couche `tram-implantations.js`. Les ajouts utilisent des identifiants négatifs réservés à cette couche. Les tests comparent les attaches aux fils actifs et les positions de nuit aux têtes projetées.
