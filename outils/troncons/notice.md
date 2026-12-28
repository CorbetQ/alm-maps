# Tramway angevin • registres de contrôle

**42 interstations physiques, 59 parcours des lignes A, B et C, 21,41 km.** Les sections communes ne sont comptées qu’une fois. L’inventaire porte sur les deux sens de circulation à proximité du tracé commercial, hors dépôt, bretelles de service et mobilier éloigné. Un « mât » désigne ici un support de ligne aérienne de contact (LAC).

[Téléchargez le comparateur des trois lignes](https://github.com/CorbetQ/alm-maps/releases/download/v2.1.0/Angers-Loire-Carte-2.1.0-Tramway.html) puis ouvrez le fichier HTML dans un navigateur. Choisissez une ligne et deux arrêts consécutifs pour comparer les positions du modèle aux vues aériennes redressées. Vous pouvez masquer les points et consulter les images de rue hébergées par Panoramax.

## Ce qui change dans l’atlas

| Intervention | Mâts | Lampes | Ensemble |
|---|---:|---:|---:|
| Ajout estimé | 111 | 133 | 244 |
| Déplacement du pied existant | 113 | 7 | 120 |
| Réglage de hauteur ou de console sans déplacement du pied | 75 | 53 | 128 |
| Changement de silhouette seul | 204 | 473 | 677 |
| **Total** | **503** | **666** | **1 169** |

Les 24 traverses entre deux mâts latéraux partagent un point milieu et portent chacune deux pendules. Six luminaires partagent un pied avec un mât ajouté. Les deux vues utilisent les mêmes implantations et le même dessin des lanternes, disques et luminaires plats. L’index nocturne vise la tête de chaque lampe.

**Niveau de confiance.** La localisation de chaque pied et sa forme exacte restent à vérifier sur place. Les données ne constituent ni un plan d’exécution ni un inventaire de l’exploitant. Les silhouettes, finitions et longueurs de bras sont des familles graphiques inspirées des vues disponibles. Les attaches sont calculées sur les fils existants du modèle. La précision numérique de cette jointure ne mesure pas l’écart à la réalité. Aucune nouvelle section de fil n’a été créée.

## Comparer les tronçons

Les deux dernières colonnes donnent le nombre de prises de vue. Les liens ouvrent une image de référence proche du milieu du tronçon. Les autres vues et leurs crédits figurent dans [photos.csv](photos.csv). L’orthophoto IGN est un service actualisable. Le cadrage peut rester identique alors que le millésime a changé.

« Ajouts » donne les mâts puis les lampes. « Pieds » compte les déplacements. « Réglages » compte les ajustements sans déplacement, hors changements de silhouette seuls. Les colonnes mâts et lampes comprennent les ajouts.

| Parcours | Interstation | m | Mâts | Lampes | Ajouts | Pieds | Réglages | Air | Rue |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
<!-- TABLE -->

## Lecture des relevés

- [interstations.csv](interstations.csv) détaille les 24 parcours A, 17 B et 18 C. Pour les totaux, dédupliquer sur la colonne `segment`.
- [implantations.csv](implantations.csv) permet de retrouver chaque intervention par `uid`, coordonnées WGS 84, hauteur, déplacement et indice utilisé. L’abscisse part de l’arrêt de départ. Le décalage est positif vers la droite. Les deux références photographiques les plus proches sont des repères géographiques. La direction de la caméra, des murs ou des arbres peuvent masquer l’objet.
- [photos.csv](photos.csv) référence 149 extraits IGN et 139 photographies de rue distinctes de Panoramax. Les caméras sont à moins de 28 m du tracé pour 137 photos. Deux vues complémentaires d’A03 se trouvent à 34 et 49 m. Certaines vues d’accès aux quais et de rues adjacentes documentent seulement le contexte. Les dates s’échelonnent de 2021 à 2026 selon les métadonnées. Une vue antérieure aux travaux ne valide pas l’état actuel.
- [lidar.csv](lidar.csv) identifie les 25 dalles de nuages de points LiDAR HD par leur URL et leur empreinte SHA-256. Sur 592 974 427 points source, 26 702 901 sont conservés dans la bande de travail avant filtrage vertical.

## Méthode et limites locales

Les stations et les tracés de l’atlas servent à découper le parcours par projection sur l’axe. Les vues aériennes couvrent des carrés de 230 m de côté. Elles sont redressées en bandes de 42 m de large. Les vues de rue disponibles sont rapprochées par position, date et champ angulaire. Les planches et les profils permettent de comparer les silhouettes, les alignements, le côté de rue et les discontinuités. Il n’y a pas de triangulation photographique de chaque point.

Le nuage IGN est ramené à la hauteur au-dessus du sol classé, sur une grille de 40 cm. La détection cherche des sommets isolés, des retours verticaux, des consoles transversales et des séries de têtes à hauteur comparable. Un sommet de lampadaire n’est pas assimilé à son pied. La mise à jour conserve le pied existant quand les échos du fût manquent. Un même profil peut correspondre à un panneau ou à un feu. Les indices restent à contrôler. Les propositions d’ajout ou de déplacement sont rejetées sur les polygones d’asphalte et à moins de 1,38 m des axes de voies de l’atlas.

- Sur A01–A08, les supports déjà présents sont rapprochés des sommets et des consoles. A03 comprend aussi des lanternes de 5 m sans bras.
- Sur A13 et B10, les franchissements sont conservés sans déplacement automatique. Aucun nouveau mât n’est déduit d’un parapet ou d’une superstructure de pont.
- A22–A23 et les secteurs centraux C09–C10 demandent une vérification complémentaire de l’éclairage mural et des ancrages sur les façades. Sur A23, six luminaires bas sont proposés d’après une série de profils, sans créer de LAC.
- Sur B03–B07 et B12, les nouvelles consoles centrales ou latérales reprennent les ouvertures visibles et la position des deux fils. B13–B15 concentrent les traverses latérales estimées. Les pieds y sont écartés de la chaussée quand la bordure le permet. Les angles, les percements en façade et la forme des massifs de fondation ne sont pas connus.
- Les sections sans ajout ou déplacement n’ont pas fourni suffisamment d’indices concordants pour modifier les positions. Elles ne sont pas certifiées exhaustives.

## Réutilisation

Données de l’atlas © [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright) sous ODbL 1.0, et © IGN, BD ORTHO et LiDAR HD sous [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Panoramax donne accès aux clichés des auteurs mentionnés dans le registre sous Licence Ouverte 2.0 ou [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Les photographies et les nuages bruts ne sont pas embarqués. Les modules et les commandes de reproduction sont dans [outils/troncons](../../outils/troncons).
