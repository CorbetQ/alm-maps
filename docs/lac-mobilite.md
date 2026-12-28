# Lac de Maine · Choisir son trajet et se laisser guider

Dans **Trajet → Profil et préférences**, les choix se mémorisent sur le téléphone pour chaque mode. Le calcul et le recalcul depuis le GPS appliquent les mêmes choix. Les horaires Irigo conservent leurs propres règles pour les correspondances à pied.

## Le guidage dans l’atlas détaillé

La caméra regarde légèrement devant la position. Elle élargit la vue entre deux manœuvres puis zoome à l’approche d’une intersection. Les seuils de transition dépendent du mode, de 245 à 35 m en voiture, de 110 à 20 m en vélo et de 65 à 12 m à pied. Un mouvement inférieur à quatre pixels et un changement de cap inférieur à 2,5° ne suffisent pas à relancer la projection. Sans cap Android, le moteur peut déduire une orientation du tracé si la position a été rattachée de façon fiable.

Un panneau virtuel est projeté au point de manœuvre en 3D. La destination est entourée et le parcours déjà suivi s’assombrit. La fiche de guidage montre les directions, les voies cartographiées et, quand les données le permettent, un conseil repris par la synthèse vocale. Les indications de voie croisent l’angle du trajet et les flèches OSM. Elles ne détectent pas la file réellement occupée. Une sortie peut rester sans numéro. **La signalisation sur place prime.**

L’heure d’arrivée est indicative, calculée au prorata de la distance restante. Le dernier accès du graphe peut être décalé par rapport à la porte du lieu. Un message distingue alors la fin de l’itinéraire sur le réseau de la destination. Le guidage détaillé se suspend en cas de position ancienne ou imprécise. Le plan allégé garde son propre suivi.

## Ce que les profils prennent en compte

| Choix | Effet et limites |
|---|---|
| Fauteuil roulant | Exclusion des escaliers, des refus explicites, des bordures hautes identifiées aux extrémités, des pentes renseignées d’au moins 8 %, du sable et de la boue. Sols réguliers préférés. Rattachement de chaque extrémité limité à 30 m. Les passages et pentes manquants empêchent toute certification d’accessibilité. |
| Seniors | Pas d’escaliers signalés. Environ 3,6 km/h sur sol courant. Pénalité sur les surfaces difficiles. |
| Avec un enfant | Priorité aux itinéraires piétons. Pénalité sur grands axes et sections sans trottoir déclaré. Une traversée peut rester non protégée. |
| Promenade et été | Préférence pour les cheminements piétons en promenade. La proximité d’arbres intervient dans les deux profils. L’ombre dépend de la canopée, de la saison et du soleil. |
| Nuit | Priorité à l’éclairage déclaré, puis aux lampadaires proches. Une indication explicite d’absence d’éclairage prime sur la proximité d’une lampe. L’allumage réel est inconnu. |
| Vélo | Préférence renforcée pour les aménagements cyclables déclarés. Le profil de nuit est également proposé. |
| Exclusions | Escaliers à pied, péages et voies rapides signalés en voiture. Si l’évitement des travaux est activé, chaque point de fermeture fourni au calcul exclut les tronçons à 10 m ou moins dans les deux sens en voiture et à vélo. Un niveau de pont ou une voie parallèle peut aussi tomber dans ce rayon. |

Les préférences ajoutent un coût aux voies moins adaptées. Elles ne lèvent aucune interdiction du graphe. Les pénalités de préférence ne gonflent pas l’heure estimée.

## Données

Le [graphe local](../ROUTES.md) et son complément `mobilite.bin` utilisent le même extrait régional du 25 décembre 2026, © [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Le complément est une base dérivée sous la même licence. Un contrôle CRC32 vérifie sa correspondance avec le graphe.

- 153 549 tronçons dans le même ordre que le graphe. 117 comportent une indication positive explicite pour le fauteuil roulant. Une donnée absente reste inconnue.
- 24 404 arbres et 9 241 lampadaires recensés dans le cadre d’extraction. Chaque segment est échantillonné à intervalles de 9 m maximum. Un tronçon est dit proche d’arbres si au moins 33 % des échantillons sont à moins de 7 m d’un arbre. Le seuil pour les lampadaires est de 50 % à moins de 18 m.
- 8 815 tronçons proches d’arbres, 17 737 avec éclairage déclaré, 28 997 avec lampadaires proches hors déclaration contraire. Ces groupes se recouvrent.
- 460 sens de tronçon avec flèches de voies, 436 avec direction et 35 avec numéro de sortie. Plusieurs tronçons peuvent désigner une même sortie.

Pour reproduire le complément avec Python, osmium, Shapely, NumPy et SciPy, reprendre les données de construction du graphe dans le dossier `.data`.

```sh
D=.data
python outils/routes_build.py "$D/routes.raw.gz" "$D/territoire.json" "$D/copie.bin" --index-osm "$D/osm.bin"
cmp "$D/copie.bin" app/src/main/assets/routes.bin
python outils/mobilite.py "$D/routes.raw.gz" "$D/osm.bin" "$D/copie.bin" "$D/reperes.bin" "$D/mobilite.bin" --pbf "$D/pays-de-la-loire-latest.osm.pbf"
cmp "$D/mobilite.bin" app/src/main/assets/mobilite.bin
```

## Essais

Les 105 parcours historiques passent. Le lot complémentaire couvre 13 combinaisons par centre communal depuis la gare Saint-Laud. **375 solutions sur 377 calculs**, dont 261 tracés différents du mode habituel. Les centres conventionnels des Ponts-de-Cé et de Trélazé ne donnent pas de solution en fauteuil avec ces restrictions. Cela ne permet pas de conclure à l’inaccessibilité de ces communes.

Les calculs de ce lot ont donné 113 étapes avec flèches, 90 avec direction et 11 avec sortie numérotée, répétitions comprises. Les tests vérifient également un détour après fermeture simulée, les indications vocales, la perte GPS et 324 combinaisons de zoom et de cap. Ce sont des contrôles logiciels hors conduite réelle.

```sh
bash tests/RoutesRun.sh
bash tests/LacMobilite.sh
node tests/guidage.mjs
```
