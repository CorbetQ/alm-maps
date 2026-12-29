# Relief avant les terrassements des quartiers

Dans **Archives → Les 29 communes**, la visite « Relief avant travaux » compare un site à l’atlas actuel. Le [tableau des contrôles](Plateformes.csv) couvre six dates par commune. Les [29 cadrages](../../../tests/cadrages_plateformes.json) privilégient les endroits où la modification de pente est mesurable.

## Ce que signifient les altitudes

Les [séries de l’IGN](IGN.md) et les [mesures de texture](Indices.md) servent à repérer les surfaces autrefois libres. Les dates des vols diffèrent des dates de visite. Pour 1900, l’état-major est antérieur à la visite et la photographie de 1949 lui est postérieure. Ils fournissent des indices et ne permettent pas d’établir la hauteur du terrain en 1900.

Le traitement part de 165 383 empreintes. Il sélectionne 32 317 emprises de travail à partir de la date des constructions et du contraste des anciennes images. Les petites zones isolées, l’eau, les voies ferrées, les grands axes et les bâtiments environnants protègent le relief existant. Les îles sont distinguées du lit des cours d’eau. Les profils documentés par des coupes pour l’A11, les berges et l’A87 restent prioritaires.

Le calcul prolonge les pentes des bords par interpolation harmonique dans les surfaces retenues. Il réduit les modifications à partir d’un écart de 2,5 m et annule les extrapolations importantes. Le raccord progressif se fait avant découpage des tuiles. Les variantes des six grilles sont chargées uniquement dans le voyage dans le temps. La carte actuelle ne change pas.

| Visite | Communes avec intervention | Points modifiés sur la grille à 5 m | Dont écart ≥ 50 cm |
| --- | ---: | ---: | ---: |
| 1900 | 29 | 646 882 | 198 952 |
| 1950 | 29 | 646 278 | 198 830 |
| 1965 | 29 | 479 760 | 150 351 |
| 1980 | 29 | 339 870 | 111 152 |
| 2000 | 29 | 245 828 | 83 726 |
| 2010 | 28 | 138 972 | 52 075 |

Ces décomptes de la couche générale se recouvrent d’une date à l’autre. Ils précèdent l’application des coupes prioritaires. À Béhuard, le terre-plein apparaît déjà sur le cliché de 2008. Il est donc conservé en 2010. Les hauteurs obtenues sont des estimations. Les secteurs sans indice suffisant conservent le relief de référence.

## Reproduire et vérifier

Après la [collecte des fonds et le calcul des indices](Indices.md), utiliser Python avec SciPy, NumPy et Pillow, puis Node.js.

```sh
mkdir -p collecte/revision
node outils/chrono/eaux.mjs > collecte/eaux.ndjson
node outils/chrono/assises.mjs > collecte/revision/assises.ndjson
python3 outils/chrono/plateformes.py collecte/revision
cp collecte/revision/plateformes.json tests/cadrages_plateformes.json
cp collecte/revision/Plateformes.csv versions/controles/Epoques/
node tests/relief_temps.mjs
```
