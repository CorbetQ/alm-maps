# Grand-Maine · contrôles de la voirie

[Ouvrir les 29 communes en images](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Grand-Maine/Communes.pdf) · [Télécharger le registre par rue](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Grand-Maine/Registre.zip) · [Installer la version Android](https://github.com/CorbetQ/alm-maps/releases/tag/v2.5.0)

## Comparer les rendus

Le [rapport de version](../../../docs/versions/2.5.0-Grand-Maine.pdf) reprend les principales corrections. Le cahier **Communes** permet de choisir une commune au sommaire, puis de consulter un cadrage en plan avant et après correction et la vue IGN. Chaque page propose aussi un retour au sommaire. Pour déplacer un curseur entre deux versions, ouvrir le [comparateur de 44 scènes](https://github.com/CorbetQ/alm-maps/releases/download/v2.5.0/Angers-Loire-Carte-2.5.0-Comparateur.html) dans un navigateur.

| Lieu | Détail à regarder |
|---|---|
| [Beaucouzé](01-bretelles.jpg) | Jonction au giratoire et chevrons |
| [A11 à Avrillé](02-avrille.jpg) | Choix du niveau inférieur en mode Promenade |
| [Mûrs-Erigné](03-insertion.jpg) | Insertion et séparateur sur l’A87 |
| [Trélazé](04-trelaze.jpg) | Disque du mini-giratoire rue Louis-Pasteur |
| [Quai de Ligny et route de l’Hermitage](05-promenade.jpg) | Murs des rampes et ouverture sous la voûte |

## Rechercher un autre point

Extraire **Registre.zip**, puis ouvrir **registre.html** dans un navigateur récent. Choisir la commune ou saisir une partie du nom de la rue. Les filtres permettent notamment de retrouver les voies rapides, bretelles, giratoires, entrées de tunnel et corrections de largeur.

Le plan local est un schéma du réseau routable. Il contient les tracés de **33 383 axes**, les **27 738 carrefours** et les **1 762 extrémités d’ouvrages**, avec recherche et sélection de la voie voisine. L’affichage de la vue IGN et les liens vers Panoramax nécessitent Internet. Les vues des services en ligne peuvent évoluer. Les scènes en 3D sont dans le comparateur et l’application.

- [Lecture aérienne des carrefours](carrefours/LISEZ-MOI.md) et [résultats par nœud](carrefours/carrefours-ign.csv.gz). Le filtre « Contrôles signalés » rassemble les 945 vues partielles, sombres, riches en végétation ou à plusieurs niveaux. C’est une liste à examiner, chaque cas ne correspond pas nécessairement à un défaut.
- [Rejeu des marquages](peinture/annexe.md) et [détail des 685 axes rapides simulés](peinture/axes.csv). Les contacts mesurés comparent le dessin calculé avec et sans réservation, à géométrie identique. Ce test ne certifie pas l’absence de tout chevauchement sur le terrain.
- [Sources et relevés](../../../docs/rocade/README.md). Pour reconstruire le registre depuis la racine du dépôt, après extraction des données de l’atlas, lancer `python3 versions/controles/Grand-Maine/registre.py`. Le script utilise la bibliothèque standard de Python.

Cartographie © Angers Loire Métropole, IGN BD TOPO® et BD ORTHO® sous Licence ouverte 2.0. Données dérivées © contributeurs OpenStreetMap sous ODbL. Photographies Panoramax accessibles sur leurs pages d’origine, avec attribution dans les fiches.

## Vérification Android

[Captures de la version installée](06-android.jpg) · [Exécution de la chaîne de distribution](https://github.com/CorbetQ/alm-maps/actions/runs/52282780630)

Le test utilise un Pixel 5 émulé sous Android 13. Il installe l’APK 2.4.0, applique la mise à jour signée, ouvre le catalogue et enregistre le rapport de 12 pages. L’export a le même contenu que le fichier du dépôt, soit 3 582 171 octets. Le cahier de 30 pages et le registre de recherche sont des annexes en ligne, séparées du rapport intégré.
