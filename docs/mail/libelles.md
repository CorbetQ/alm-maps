# Noms de rues en survol

Les noms suivent la rue à l’écran, même après rotation. Les grands axes passent en premier. Quand une toiture cache un nom, la carte cherche une autre portion dégagée de la même voie, sans réduire la taille des caractères. Elle masque le nom si le tracé disponible est trop court, trop courbe ou occupé. Sur la vue rapprochée de la rue du Mail, cette règle retire les deux noms qui recouvraient les toitures.

## Mesure avant et après

Chaque ligne du [relevé](libelles.csv) correspond à un cadrage précis. Le tableau compte des affichages de noms, y compris les rues présentes dans plusieurs vues.

| Cadrages 3D | Noms avant | Sur le bâti avant | Noms après | Sur le bâti après |
|---|---:|---:|---:|---:|
| 18 vues témoins | 41 | 21 | 23 | 0 |
| Une vue par commune | 94 | 69 | 43 | 0 |
| Ensemble | 135 | 90 | 66 | 0 |

Les noms dégagés passent de 45 à 66, soit une hausse de 47 % sur cet échantillon. En contrepartie, 14 vues ne montrent aucun nom de rue, contre une auparavant. Sur les deux plans témoins, tous les textes ont conservé leur contenu, position, style et ordre.

La comparaison exécute le placement de la version 2.8.0 puis celui du Mail sur le même fond 3D stabilisé pour chaque cadrage. Le second passage sur les 47 cadrages après intégration des reliefs de façade donne les mêmes totaux. Les résultats décrivent les vues testées, sans garantie sur toutes les inclinaisons ou tous les appareils.

Chaque nom de voie est redessiné séparément avec son contour de jour de 3,5 px. Un seul pixel d’opacité au moins égale à 16 sur 255 en commun avec la silhouette d’un bâtiment suffit à compter le nom comme superposé. Le test porte sur les noms de voies, sans les indications de quartiers, de cours d’eau ou de transport. Les deux plans servent à contrôler la stabilité des textes, sans mesurer de recouvrement en 2D.

Les 18 vues en paysage de 726 × 448 px comprennent le Mail, la Doutre, Saint-Laud, les environs de l’IceParc, d’Arborescence et de Métamorphose. Les 29 vues en portrait de 420 × 720 px reprennent les [centres de cadrage communaux](../../outils/ardoisieres/cadrages.json) avec huit orientations et une échelle de 3,2 px/m. Les angles du relevé sont en radians et les tailles en pixels CSS. Le rendu utilise Chromium en mode mobile avec une densité de 1,45 et les tramways désactivés. Ce contrôle par échantillon ne couvre pas toutes les rues, conditions d’éclairage ou tailles d’écran.

## Règles de placement

- Le contrôle utilise les pixels de bâtiments visibles après projection, auxquels s’ajoute un masque d’un bit par pixel pour les détails architecturaux sans identifiant de sélection, vitrages compris. Il ne modifie pas les zones cliquables.
- Le moteur vérifie l’emprise orientée du texte et du contour sur la chaussée projetée. Il explore les portions visibles par pas de 10 px, ainsi que leurs limites et le point le plus proche du centre. La corde doit mesurer au moins 97 % du parcours et l’écart transversal rester inférieur ou égal à 40 % du corps de texte.
- Les épingles, les passages protégés et les ponts qui coupent l’axe restent réservés. La carte attend la projection définitive pour mémoriser les positions.

## Reproduire le contrôle

À la racine du dépôt, avec Node 24, Python, Playwright et Chromium installés. Le paramètre `--serie communes` ou `--serie temoins` limite la mesure à un lot.

```sh
node tests/libelles-voirie.mjs
git show 130d208:app/src/main/assets/atlas/atlas.js > /tmp/atlas-2.8.0.js
python tests/noms-rues.py /tmp/atlas-2.8.0.js /tmp/libelles.csv
```
