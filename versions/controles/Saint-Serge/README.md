# Saint-Serge 3.0.1 · contrôles de publication

[Comparaisons avant/après et bilan par commune en PDF](Controles-3.0.1.pdf) · [Détail des 29 packs en CSV](Packs.csv) · [Télécharger l’application](https://github.com/CorbetQ/alm-maps/releases/tag/v3.0.1)

Les captures proviennent des deux exécutions Android 13 sur Pixel 5 émulé, [Lac de Maine 3.0.0](https://github.com/CorbetQ/alm-maps/actions/runs/52333726161) et [Saint-Serge 3.0.1](https://github.com/CorbetQ/alm-maps/actions/runs/52337674495). Les commandes répondaient dans la 3.0.0 alors que la maquette restait invisible. Le mode compatible de la 3.0.1 utilise le processeur sur cet émulateur.

## Lecture des captures

Le [test de rendu](../../../tests/lac_android.py) isole la vue 3D de 1 080 × 889 pixels et échantillonne une grille de 128 × 96 points sans les marges. La proportion de points distincts du fond médian doit dépasser ou égaler 3 %, et les différences entre points voisins 0,3 % dans les deux directions.

| Vue | Contenu en 3.0.0 | Contenu en 3.0.1 | Contraste horizontal en 3.0.1 | Contraste vertical en 3.0.1 |
|---|---:|---:|---:|---:|
| IceParc, piste olympique | 0 % | 27,94 % | 8,81 % | 11,06 % |
| Beaux-Arts, premier étage | 0 % | 28,97 % | 9,79 % | 10,12 % |

Ces chiffres servent à déceler un écran vide. La fidélité architecturale et la fluidité sur téléphone physique restent à évaluer. Les sept scènes proposent une découverte schématique de trois sites. [Périmètre et sources](../../../docs/lac/README.md).

## Installation et données

- Les 59 tests unitaires ont réussi. L’essai Android a couvert la mise à jour de la 3.0.0 vers la 3.0.1 complète puis le passage à l’édition légère.
- Le contrôle de distribution retrouve les 4 960 ressources sources dans le paquet complet sans différence. Les 28 rapports téléchargés depuis la référence v3.0.1 sont identiques aux originaux. Le PDF du correctif exporté sur Android correspond aux 137 133 octets du document source.
- Les 707 fichiers distincts du catalogue communal ont été récupérés par HTTPS et comparés par longueur et empreinte SHA-256. Ils représentent 75 332 314 octets avant conditionnement. Chaque ligne du CSV inclut les fichiers de la commune, y compris les tuiles partagées. Il ne faut donc pas additionner les lignes pour estimer l’espace total.
- Le contrôle des transferts porte sur les fichiers référencés. La présence d’une photographie sur une tuile ne garantit pas la couverture de toutes les rues. Les informations Irigo et Vigicrues dépendent de la disponibilité des flux lors de la consultation.

## Empreintes SHA-256 des APK signées

| Édition | Octets | SHA-256 |
|---|---:|---|
| Complète | 416 967 574 | `e5a37536d3dceb0bb5ac1111dd7d1aa61fee2a9393fb187061a1aa2de7366a53` |
| Légère | 341 585 331 | `0573b0c1bfa01d6ee40975688a39903cc774ff435b52079d3740cb22f55b968b` |
