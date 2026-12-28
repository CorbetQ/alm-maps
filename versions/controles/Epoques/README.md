# Au fil du temps en 3D

Cette édition de test d’Angers Loire Carte s’ouvre place du Ralliement en 1900. L’application Android porte l’identifiant `fr.angersloire.carte.temps`. Elle s’installe à côté de Monplaisir 3.5.0. Pour retrouver la visite depuis la carte principale, choisissez **Au fil du temps** dans les réglages.

![Halles en 1900 à gauche, même emplacement aujourd’hui à droite dans la galerie de contrôle](Comparaison.png)

## Visiter la ville

1. Choisissez **1900**, **1950**, **1965**, **1980**, **2000**, **2010** ou **Vue récente**. Déplacez la carte, zoomez et pivotez avec deux doigts. La vue démarre en 3D.
2. Ouvrez **Comparer** et choisissez une date de chaque côté. Le déplacement, la rotation et le zoom restent synchronisés. Déplacez la séparation pour voir les changements au même point.
3. Centrez une rue et touchez **Balade**. La visite à hauteur de rue utilise la date de gauche. En revenant à la carte, vous retrouvez l’endroit atteint à pied.
4. En 1900, ouvrez **Tram 1900** pour suivre une des [huit lignes historiques, dont une à deux branches](Tramway.md). Les motrices illustrent le réseau. Leur circulation est simulée.
5. Le livre **Archives** donne accès aux [37 notices](Archives.md) et aux sites restitués. **Plans IGN** permet de consulter les [documents cartographiques et photographiques](IGN.md). **Ville 3D** ramène à la maquette.

![Émulateur Android 15. Survol du Ralliement, comparaison avec la vue récente, balade et Halles de la République.](Android.jpg)

## Trois comparaisons à essayer

| Lieu | Dates | À regarder |
| --- | --- | --- |
| Halles de la République | 1965 et 1980 | Les Halles et les îlots voisins avant la démolition du marché en 1971 |
| Gare Saint-Laud | 1950 et 1965, puis 2000 et 2010 | Le bâtiment des arrivées rescapé du bombardement, la gare de 1956 puis celle de 2001 |
| Place Molière | 1900 et 1965 | Le cirque-théâtre, les quais et la disparition de l’ancien tramway |

Les [maquettes de quatre sites](Patrimoine.md) incluent aussi la gare Saint-Serge. Autour des Halles, [147 volumes supplémentaires](Ilots.md) reprennent des alignements observés sur des clichés IGN de 1923 et de 1949. Les hauteurs et le découpage entre maisons sont estimés. Leur utilisation en 1900 est une extrapolation.

![La gare Saint-Laud vue sur Android en 1900, 1950, 1965 et 2000, de gauche à droite.](Saint-Laud.jpg)

## Couverture

La scène utilise le [même atlas](../../../app/src/main/assets/atlas/epoques.js) et le même moteur de promenade que la carte principale. Les époques modifient les bâtiments, les sols, la voirie, les ponts et le tramway avant le rendu. Le comparateur charge une seconde vue à la demande.

Sur **165 409 volumes** de l’atlas, **93 756** disposent d’une année de référence ou de la borne haute d’une période de construction. Le [rapprochement géométrique](Appariement.md) associe les contours actuels au [référentiel de datation](Bati.md). Une date ancienne ne garantit ni la forme du toit ni l’apparence de la façade à cette date. Les **71 653 volumes sans date** sont retenus comme contexte uniquement lorsque le voisinage immédiat indique déjà une occupation à l’époque retenue.

Le [tableau des 29 communes](Couverture.csv) recense les **165 383** volumes en tuiles, dont **93 752** datés. Il exclut les 26 compléments OpenStreetMap et les maquettes historiques. Pour 1900, la sélection initiale porte sur **18 246** volumes datés et **26 080** estimés. Les remplacements locaux et le niveau de détail à l’écran modifient ensuite cette sélection.

La [voirie](Voirie.md) combine des corrections documentées, notamment en bord de Maine, et des hypothèses basées sur le développement des quartiers. Le relief, une partie des rues et les toponymes sont contemporains. Les constructions démolies restent largement absentes hors des secteurs étudiés. Les vues servent à explorer des hypothèses historiques. Elles ne constituent pas un relevé exhaustif de chaque époque.

Les [teintes des sols non bâtis](../../../outils/chrono/terres.py) proviennent de cinq séries photographiques de l’IGN, chacune de 92 tuiles au niveau 13. Le traitement produit 552 tuiles pour les six dates historiques, au pas d’environ 13 m. Pour 1900, les tons de végétation proviennent de la série 1949, la plus ancienne utilisée ici. On ne peut en déduire la culture d’une parcelle en 1900. Les [dates de prise de vue](IGN.md) diffèrent parfois du repère affiché.

## Vérifications reproductibles

Les tests de l’atlas contrôlent la disponibilité des tuiles, les dates, les couches de voirie, la synchronisation des caméras, le partage et le passage en balade. Les 203 rendus des centres communaux correspondent à un cadrage par commune et par date. Ce contrôle automatique ne valide pas individuellement chaque bâtiment. La [procédure Android](../../../.github/workflows/epoques.yml) couvre aussi les gestes et commandes de l’application sur un émulateur Android 15.

Le [parcours sur Android 15](https://github.com/CorbetQ/alm-maps/actions/runs/52394022611) a réussi pour la révision `d238920`. La compilation locale a validé 76 tests unitaires dans 12 suites. Les 203 vues ont chargé leurs tuiles de carte et de sol ainsi que la voirie. Les 217 images de la galerie ont été décodées en mode sombre sur 360 pixels de large et en mode clair sur 1 180 pixels. Ces résultats ne mesurent pas la fluidité sur téléphone physique.

Depuis la racine du dépôt, avec Node.js 22.12 ou ultérieur, Chromium et Python 3 avec Playwright, utiliser des dossiers de sortie vides pour un nouveau contrôle complet. La galerie HTML intègre ses 217 captures et se consulte hors connexion.

```sh
node tests/millesimes.mjs
node tests/patrimoine_temps.mjs
node tests/voirie-temps.mjs
node tests/inventaire_historique.mjs > couverture.csv
python3 tests/atlas_historique.py captures --communes
python3 tests/atlas_historique.py communes --serie
python3 outils/chrono/galerie.py captures communes comparaisons.html
python3 tests/galerie_historique.py comparaisons.html
```
