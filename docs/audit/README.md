# Audit de La Doutre

[Ouvrir le rapport illustré](../Audit-La-Doutre.pdf) · [Données par commune](communes.csv) · [76 contrôles de lecture](accessibilite.csv)

## Reproduire les mesures

Installer le lot de la version comme indiqué dans le [guide Android](../../README.md). Depuis la racine du dépôt, utiliser Node.js 24 et Python avec Playwright et Chromium.

```sh
TOUTES=1 node docs/audit/facades.mjs docs/audit/reperes.csv
node docs/audit/sols.mjs
python3 docs/audit/visites.py
python3 docs/audit/gestes.py
python3 docs/audit/hauteur.py
python3 docs/audit/survol.py
```

Le contrôle géométrique lit les 290 tuiles de bâtiments. Il reconstruit les murs avec un terrain à altitude constante, sans bibliothèque photographique ni commerce, pour isoler les variations des hauteurs de textures. Les édifices dédiés, les bâtiments sans maillage et ceux sous 2,8 m sont exclus. Les chiffres « avant » viennent du moteur V13 récupéré avant la correction, pas du plan vectoriel 1.0.0. Le script rejoue le contrôle sur la version corrigée. Les 9 420 petits pans restent des candidats à examiner.

Pour le sol, le décompte porte sur les identifiants distincts des 322 cellules et exclut les axes souterrains, les ponts et les surfaces remplacées par un polygone. Les 67,67 km mesurent la longueur cumulée des axes qui reçoivent un matériau spécifique. Un contrôle de contact entre les extrémités de refuge et de traversée ne vaut pas constat de conformité aux règles d’accessibilité.

La table communale assemble les colonnes d’origine de `atlas/data/mns/stats.csv`, `sols/couverture.csv` et `regards/communes-couverture.csv` par code INSEE. Le total de Beaucouzé inclut les deux maillages supplémentaires de V13, identifiants IGN 20718164 et 20718450. Les pourcentages de largeur du rapport utilisent le nombre de tronçons dont la largeur est documentée divisé par le nombre de tronçons inventoriés.

Le banc de commandes décrit dans le guide enregistre [les mesures de rotation](rotation.txt). La première valeur est la largeur CSS, le booléen désigne le relief actif, puis viennent les degrés de rotation et la dérive au milieu des doigts en mètres. Le test des pages de comparaison et de leurs liens utilise la politique de sécurité des ressources de l’atlas dans Chromium. Les 23 captures de l’interface Compose utilisent Robolectric et un fond de carte fixe. Le passage de l’état de chargement à l’état prêt y est simulé. Le contrôle distinct sur émulateur installe la distribution Android signée.

Les [10 772 repères de vérification](reperes.csv) sont séparés par des points-virgules. Pour les importer dans un SIG, choisir la longitude comme abscisse et la latitude comme ordonnée en WGS 84, EPSG 4326. Chaque ligne indique le premier sommet du bâtiment et son identifiant IGN. Le motif `toit_simplifie` signale un objet sans toiture maillée. Le motif `hauteur_graphique` correspond aux 3 017 objets dont au moins un pan utilise un dessin d’étage inférieur à 2 m. Le fichier sert au repérage, sans conclusion sur l’état des bâtiments réels.

Les [quatre gestes combinés](gestes.txt) démarrent à +165° ou −165° sur une vue de 390 × 748 pixels CSS. Deux contacts tournent de 50° en traversant le sud, tout en agrandissant la carte de 50 % et en déplaçant le milieu de 30 pixels vers la droite et de 21 vers le bas. La mesure compare la position de référence sur le plan avant le geste et la position après, sur la projection du sol. La tolérance est de 0,5 m. Le chiffre ne représente pas une précision GPS.

Le [contrôle de hauteur](hauteur.txt) simule une fenêtre CSS qui déclare une hauteur nulle. Il fournit séparément la taille native de la WebView, change les dimensions, ouvre la vue classique et vérifie la promenade. Il a été rejoué sans accélération graphique sous Chromium 109 et 156. Le sélecteur d’exécutable est la variable CHROMIUM.

Le [contrôle des centres](survols.csv) charge chaque point du fichier des communes dans le moteur avec les données de l’APK. Le champ `inclinee` décrit la caméra. Le nombre de couleurs porte sur un échantillon de 150 × 100 pixels du canevas sans interface. La colonne `ecart` indique le plus grand écart angulaire en degrés entre les coordonnées demandées et celles déclarées après le déplacement. Une valeur proche de zéro vérifie le centrage au sein du moteur.

L’[essai de distribution](https://github.com/CorbetQ/alm-maps/actions/runs/52180349839) remplace l’ancienne version sur un Pixel 5 émulé, Android 13. Il vérifie la présence des commandes du moteur détaillé et compare les captures avant et après deux actions. L’écart moyen par canal de couleur dans la zone centrale est de 51,23 lors de la rotation et de 52,38 au retour au nord. L’écran reste au premier plan et le journal ne signale aucun plantage ou blocage de l’application durant cet essai. Les chiffres mesurent un changement visible. La précision des angles et la stabilité du pivot sont vérifiées séparément par les scripts Chromium.
