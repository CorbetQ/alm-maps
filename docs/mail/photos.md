# Couleurs de façade par bâtiment

[Le registre des prises](prises.csv) donne les auteurs, dates, liens et licences des images. Les relevés couvrent au moins une façade dans chacune des 29 communes. Cette répartition ne constitue pas un inventaire photographique de toutes les rues. Aucune nouvelle image source n'est intégrée à l'application.

Sur 233 associations entre photos et bâtiments, le registre compte 228 fichiers d’images distincts et 222 identifiants BD TOPO. **181 mesures de mur sont retenues pour 173 bâtiments**, dont 3 avec une teinte de volet. Les 52 autres associations restent consultables pour contrôle.

| Type de vue | Associations | Mesures de mur retenues |
| --- | ---: | ---: |
| Photo de rue de la fiche V9 | 97 | 64 |
| Panorama supplémentaire | 126 | 109 |
| Vue plane supplémentaire | 10 | 8 |

## Deux façons de relier une photographie à une emprise

- **Fiches V9** — Les 97 fiches disposant d’une photo de rue et d’un identifiant de bâtiment sont reprises depuis `atlas/data/visites.json`. Le champ `bid` associe le lieu à l’objet IGN BD TOPO. Les coordonnées de prélèvement se rapportent à l’image de rue de la fiche dans `rapport-v9.pdf`, éventuellement recadrée par rapport à l’original.
- **Autres prises Panoramax** — Les coordonnées de la caméra, le cap et les références d’auteur proviennent des [inventaires par commune](../rocade/photos/). Le champ `repère` est le nom de l’axe où se trouvait la caméra. Il peut différer de l’adresse du bâtiment. Plusieurs bâtiments visibles dans la même image peuvent chacun faire l’objet d’un prélèvement distinct.

Les visées Panoramax sont présélectionnées par intersection d’un rayon horizontal avec les contours extérieurs des emprises de 2,10 m ou plus. La distance nominale recherchée est de 6 à 32 m. L’azimut central est mesuré depuis le nord, dans le sens horaire. Pour les panoramas, le pixel de prélèvement est également contrôlé en utilisant sa longitude dans l’image équirectangulaire. Pour les vues planes sans focale connue, le contrôle porte sur l’axe et sur deux rayons à ±4°. Le test simule un déplacement latéral de la caméra de 3 m dans chaque sens.

Cette projection 2D reste une hypothèse. Elle ne modélise ni arbres, ni véhicules, ni dénivelé. La précision GPS déclarée peut dépasser les décalages simulés. Les visées ne certifient donc ni l’adresse postale ni l’état actuel de la façade. Les coordonnées locales en mètres sont celles de [l’export des emprises](../../outils/architecture/emprises.mjs), orientées vers l’est et le sud.

## Mesure et limites

Les [points de prélèvement](../../outils/mail/prises-reperes.csv) sont choisis visuellement sur les photos disponibles. Les coordonnées en pixels partent du coin supérieur gauche, à partir de zéro. Une ligne « référence seule » ne fournit aucune couleur au modèle. La couleur d’un carré de 7 × 7 pixels est la médiane de chaque canal RVB. Si l’écart interquartile d’un canal dépasse 32 ou si la moyenne des trois canaux sort de l’intervalle 44–241 sur 255, la mesure du mur est écartée. La valeur reste inscrite pour contrôle.

La lumière, les ombres et la balance des blancs influencent ces teintes sRGB. Elles donnent une indication locale de couleur apparente. Elles ne suffisent pas à déterminer la composition du matériau ou à valider le nombre d’ouvertures. Le module `prise(id)` renvoie une teinte de mur, éventuellement une teinte de volet, et le nombre de prises retenues pour ce seul identifiant. En cas de vues multiples, chaque canal est agrégé par médiane. Sans mesure recevable, il renvoie `null`.

## Rejouer le contrôle

Depuis la racine du dépôt, avec Python 3, contrôler le registre et le module hors ligne. Sans `--verifier`, la commande régénère le module à partir du registre.

```sh
python outils/mail/prises.py --verifier
```

Avec Pillow, recalculer également les mesures à partir des images. Le cache externe reçoit les dérivés SD `<uuid>.jpg` manquants. Retirer `--telecharger` pour interdire le réseau. Une différence d’empreinte SHA-256 interrompt le calcul et exige une nouvelle lecture visuelle avant toute mise à jour.

```sh
python outils/mail/prises.py --cache /tmp/alm-photos --telecharger --verifier
```

Pour rejouer le contrôle géométrique des prises supplémentaires, utiliser Node.js 24, NumPy et SciPy.

```sh
node outils/architecture/emprises.mjs | gzip > /tmp/alm-emprises.gz
python -B outils/mail/prises-rayons.py /tmp/alm-emprises.gz
```
