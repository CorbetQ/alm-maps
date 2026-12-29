# Au fil du temps en 3D

La version 4.0.0 **Tapisserie de l’Apocalypse** ouvre la visite place du Ralliement en 1925 depuis **Réglages → Au fil du temps**. Le paquet de laboratoire `fr.angersloire.carte.temps` reste distinct de l’application stable `fr.angersloire.carte`.

[Guide PDF](../../../docs/versions/4.0.0-Tapisserie-de-l-Apocalypse.pdf) · [Repères des sept dates](Bourgs.md) · [Trains et gares](Reseaux.md) · [Raccordements et noms de rues](Routes.md) · [Comparateur autonome](https://github.com/CorbetQ/alm-maps/releases/download/v4.0.0/Angers-Loire-Carte-4.0.0-Comparateur.html)

![Halles en 1900 à gauche, même emplacement aujourd’hui à droite dans la galerie de contrôle](Comparaison.png)

[Le relief au fil du temps · PDF](Relief.pdf) · [Profils et altitudes](Relief.md) · [Photos aériennes et bâti](Indices.md)

## [1925 dans les 29 communes](1925.md)

Les [sites documentés](Bourgs1925.md) sont accessibles depuis **Archives → Les 29 communes**. Le modèle d’entre-deux-guerres dispose de [cinq dessertes de tramway](Tramway1925.md), de ses propres gares, sols, routes et bâtiments. La vue **Plans IGN** distingue les photographies de 1923 et 1926 en sépia du fond complémentaire de 1949 en gris.

## Révision des 29 communes et du tramway

Dans **Archives**, **Les 29 communes** propose 138 points de comparaison. **Trains et tramways** donne accès aux axes voyageurs, au fret et aux chantiers des sept visites. Les notices distinguent les données documentées des interprétations.

- [Bâtiments disparus](Disparus.md) · 68 volumes répartis sur les 29 communes. Huit propositions pour 1900 restent hypothétiques.
- [Routes](Routes.md) · 32 702 tronçons attribués, 21 carrefours redessinés et 29 dessertes de référence.
- [Relief](Plateformes.md) · estimations de pente et résultats par commune et par époque.
- [Trains et tramways](Reseaux.md) · sept dates, y compris les périodes sans tramway en service.
- [Ralliement et courbes du tramway](Itineraires1900.md) · **Tram 1900 → La boucle du Ralliement** ou **Archives → La boucle du Ralliement**. Les deux époques sont désormais disponibles sur les 29 communes.

Les contrôles géométriques et les comparaisons portent sur le modèle. La couverture des 29 communes ne garantit pas la restitution de chaque rue ou bâtiment disparu.

## Visiter la ville

1. Choisissez **1900**, **1925**, **1950**, **1965**, **1980**, **2000**, **2010** ou **Vue récente**. Déplacez la carte, zoomez et pivotez avec deux doigts. La vue démarre en 3D.
2. Ouvrez **Comparer** et choisissez une date de chaque côté. Le déplacement, la rotation et le zoom restent synchronisés. Déplacez la séparation pour voir les changements au même point.
3. Centrez une rue et touchez **Balade**. La visite à hauteur de rue utilise la date de gauche. En revenant à la carte, vous retrouvez l’endroit atteint à pied.
4. En 1900, ouvrez **Tram 1900** pour suivre une des [huit lignes historiques, dont une à deux branches](Tramway.md). Les motrices illustrent le réseau. Leur circulation est simulée.
5. Le livre **Archives** donne accès aux [56 notices](Archives.md), à 18 visites de sites et à cinq comparaisons du relief. **Plans IGN** permet de consulter les [documents cartographiques et photographiques](IGN.md). **Ville 3D** ramène à la maquette.

![Émulateur Android 15. Survol du Ralliement, comparaison avec la vue récente, balade et Halles de la République.](Android.jpg)

## Comparaisons à essayer

| Lieu | Dates | À regarder |
| --- | --- | --- |
| Avrillé, accès est et ouest | 2000 et 2010 | L’ancienne piste et les deux tranchées de [l’A11](Contournement.md) |
| Angers, Haute-Chaîne et Ligny | 1965 et 1980 | Le [quai et ses maisons](Quais.md) avant la voie rapide |
| Mûrs-Érigné | 1965, 1980 et 2010 | [La RN 260 et le remblai sur l’Aubance](Chantier.md) |
| Avrillé | 1965, 1980 et 2000 | [La prairie, la piste revêtue et la fermeture du terrain](Aviation.md) |
| Trélazé | 1965 et 1980 | [Le chevalement du puits 7 de Monthibert](Ardoisieres.md) |
| Angers, Le Mail et Front de Maine | 1900 et 1950 | [Le kiosque](Jardins.md), [les ateliers et les abattoirs](Usines.md) |
| Halles de la République | 1965 et 1980 | Les Halles et les îlots voisins avant la démolition du marché en 1971 |
| Gare Saint-Laud | 1950 et 1965, puis 2000 et 2010 | Le bâtiment des arrivées rescapé du bombardement, la gare de 1956 puis celle de 2001 |
| Place Molière | 1900 et 1965 | Le cirque-théâtre, les quais et la disparition de l’ancien tramway |

Les [quatre premières maquettes](Patrimoine.md) incluent aussi la gare Saint-Serge. Autour des Halles, [147 volumes supplémentaires](Ilots.md) reprennent des alignements observés sur des clichés IGN de 1923 et de 1949. Les hauteurs et le découpage entre maisons sont estimés. Leur utilisation en 1900 est une extrapolation.

![La gare Saint-Laud vue sur Android en 1900, 1950, 1965 et 2000, de gauche à droite.](Saint-Laud.jpg)

## Couverture

La scène utilise le [même atlas](../../../app/src/main/assets/atlas/epoques.js) et le même moteur de promenade que la carte principale. Les époques modifient les bâtiments, les sols, la voirie, les ponts et le tramway avant le rendu. Le comparateur charge une seconde vue à la demande.

Sur **165 409 volumes** de l’atlas, **93 756** disposent d’une année de référence ou de la borne haute d’une période de construction. Le [rapprochement géométrique](Appariement.md) associe les contours actuels au [référentiel de datation](Bati.md). Une date ancienne ne garantit ni la forme du toit ni l’apparence de la façade à cette date. Les **71 653 volumes sans date** sont retenus comme contexte uniquement lorsque le voisinage immédiat indique déjà une occupation à l’époque retenue.

Le [tableau des 29 communes](Couverture.csv) recense les **165 383** volumes en tuiles, dont **93 752** datés. Il exclut les 26 compléments OpenStreetMap et les maquettes historiques. Pour 1900, la sélection initiale porte sur **18 246** volumes datés et **25 949** estimés après application des [indices photographiques](Indices.md). Les remplacements locaux et le niveau de détail à l’écran modifient ensuite cette sélection.

La [voirie](Voirie.md) combine des corrections documentées, notamment en bord de Maine, et des hypothèses basées sur le développement des quartiers. Hors des [zones retravaillées](Relief.md), le relief reste contemporain. Des rues et des toponymes actuels subsistent. Les constructions démolies restent largement absentes hors des secteurs étudiés. Les vues servent à explorer des hypothèses historiques. Elles ne constituent pas un relevé exhaustif de chaque époque.

Les [teintes des sols non bâtis](../../../outils/chrono/terres.py) proviennent de cinq séries photographiques de l’IGN, chacune de 92 tuiles au niveau 13. Le traitement produit 644 tuiles pour les sept dates historiques, au pas d’environ 13 m. Pour 1900, les tons de végétation proviennent de la série 1949. Pour 1925, les clichés de 1923 et 1926 prennent le relais là où ils ont pu être recalés. On ne peut en déduire la culture d’une parcelle en 1900. Les [dates de prise de vue](IGN.md) diffèrent parfois du repère affiché.

## Vérifications reproductibles

Les tests de l’atlas contrôlent la disponibilité des tuiles, les dates, les couches de voirie, la synchronisation des caméras, le partage et le passage en balade. Les 232 rendus de la révision 1925 correspondent à un cadrage par commune et par date. Ce contrôle automatique ne valide pas individuellement chaque bâtiment. La [procédure Android](../../../.github/workflows/epoques.yml) couvre aussi les gestes et commandes de l’application sur un émulateur Android 15.

La version 4.0.0 propose un [cahier par commune](https://github.com/CorbetQ/alm-maps/releases/download/v4.0.0/Angers-Loire-Carte-4.0.0-29-communes.pdf). Le comparateur réunit les 29 centres, 29 sites de référence et deux vues d’Angers. Chaque lieu comporte les sept millésimes et une vue récente, soit 480 images. Les fiches recoupent la photo datée avec le filtre du bâti et le bilan de voirie. Les galeries seules ne mesurent pas la précision historique.

### Contrôle antérieur

Le [parcours sur Android 15](https://github.com/CorbetQ/alm-maps/actions/runs/52394022611) a réussi pour la révision `d238920`. Cette ancienne compilation locale a validé 76 tests unitaires dans 12 suites. Les 203 vues ont chargé leurs tuiles de carte et de sol ainsi que la voirie. Les 273 images de la galerie étendue ont été décodées en mode sombre sur 360 pixels de large et en mode clair sur 1 180 pixels. Les deux galeries de versions comparent en plus 27 cadrages patrimoniaux et 26 cadrages du terrain, avant et après intervention. La nouvelle compilation de test a réutilisé les bibliothèques Android natives existantes. Les contrôles visuels de cette révision portent sur le moteur de carte sous Chromium. Aucun nouvel essai sur émulateur ou téléphone physique n’a été réalisé.

### Reproduire les contrôles de la version 4.0.0

Depuis la racine du dépôt, avec Node.js 22.12 ou ultérieur, Chromium et Python 3 avec Playwright, utiliser des dossiers de sortie vides pour un nouveau contrôle complet. La galerie HTML intègre ses 273 captures et se consulte hors connexion.

```sh
node tests/millesimes.mjs
node tests/patrimoine_temps.mjs
node tests/ardoisieres_temps.mjs
node tests/aviation_temps.mjs
node tests/usines_temps.mjs
node tests/ligny_temps.mjs
node tests/indices_temps.mjs
node tests/relief_temps.mjs
node tests/voirie-temps.mjs
node tests/bourgs_temps.mjs
node tests/routes_croisements.mjs
node tests/inventaire_historique.mjs | cmp - versions/controles/Epoques/Couverture.csv
python3 tests/atlas_historique.py captures --communes
python3 tests/atlas_historique.py communes --serie
python3 tests/atlas_historique.py bourgs --bourgs
python3 outils/chrono/galerie.py captures communes comparaisons.html --bourgs bourgs
python3 tests/galerie_historique.py comparaisons.html --bourgs
# Pour le cahier, installer aussi ReportLab, Pillow et les polices Open Sans
python3 outils/chrono/cahier.py bourgs communes.pdf
```
