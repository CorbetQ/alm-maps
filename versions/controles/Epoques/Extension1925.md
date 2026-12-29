# Angers Loire Carte · Les lacunes de 1925

**23,03 km² supplémentaires** sont renseignés par des négatifs d’août 1923 et de juin 1926. Les photographies recalées couvrent **214,30 km² sur 678,64 km²**. Les secteurs gris totalisent encore **464,34 km²**, soit **68,42 %**. Ces vols ne donnent pas une photographie exacte de 1925.

## Où les images changent la carte

La couverture passe de 28,18 % à 31,58 %. Le gain représente 4,73 % de la surface manquante dans la version 4.0.0. Seize communes progressent. Dix ne possèdent toujours aucun cliché recalé de ces trois missions. On peut néanmoins restituer un édifice isolé dans ces dix communes à partir d’autres archives. Le calcul de surface exclut ces documents ponctuels.

Les négatifs alimentent le plan en sépia et les nuances du terrain dans la scène 3D. Le gris du plan reste le fond historique de juin 1949. Dans **Archives**, la fiche de chaque commune indique sa part de couverture. **Sources et mode d’emploi** identifie le négatif utilisé au centre de la mosaïque de détail, ou signale le recours à 1949. Le fond réduit à petite échelle peut mélanger plusieurs négatifs dans un pixel.

## Ce qui a changé en 3D

- [Au nord](Nord1925.md), seize éléments sur neuf sites. La cour et le logis de la Thibaudière, le donjon ouvert du Plessis-Macé et le pont du Plessis-Bourré en font partie. Les photos de la base Mémoire datées de 1900 à 1920 constituent les repères les plus proches pour les deux premiers domaines.
- [À l’ouest](Ouest1925.md), cinq églises et la mairie de Savennières ont été reprises. Les cartes envoyées en 1909 et en 1912 renseignent respectivement Saint-Clément et Savennières. Les cartes contradictoires de Saint-Lambert-la-Potherie ont été écartées comme preuves directes.
- [À l’est](Est1925.md), onze maquettes. La Daguenière et Briançon étaient absents. La façade de l’hôtel de la Boule d’Or à Bauné s’appuie sur une carte ancienne, mais son emplacement reste incertain.
- Dans six secteurs d’Angers, de Saint-Barthélemy-d’Anjou et de Verrières-en-Anjou, **87 emprises sans date** sont masquées pour 1925. Les [références des deux négatifs par parcelle](Parcelles1925.csv) permettent de contrôler chaque décision. Les objets datés ont été conservés, même lorsqu’une photographie semble contredire leur date.

Ces changements sont limités au millésime 1925. Au total, 20 communes ont bénéficié de corrections locales de la géométrie ou de la présence des bâtiments. Les autres ont été incluses dans les contrôles de territoire. Les hauteurs, textures, faces cachées et petits équipements ne sont pas un relevé de 1925.

## Comment les clichés ont été sélectionnés

Les trois missions IGN 1522-0401, 1522-0411 et 1522-0391 étaient connues. La reprise exploite davantage de tirages de ces vols. Sur les 364 notices du rectangle de recherche, 315 originaux ont été traités, dont 139 ajoutés aux 176 précédents. Les identifiants complets distinguent notamment les numéros répétés avec un suffixe « bis ». Les séries repérées en 1919, 1929, 1930 et 1943–1945 ne sont pas comptées dans ce taux.

1. Les 120 calages de la 4.0.0 sont conservés. Une recherche de points communs par descripteurs SIFT et similitude contrainte par l’échelle et l’orientation a permis d’ajouter 109 calages sur le fond de juin 1949. Ces 229 calages directs réunissent 5 291 correspondances.
2. Pour les lacunes restantes, 63 calages par recouvrement ont été acceptés avec au moins 40 correspondances chacun, soit 7 883 au total. Ces clichés ne remplacent jamais une zone déjà fournie par un calage direct. Leurs erreurs peuvent cumuler celles des deux étapes.
3. Sur les 292 négatifs calés, 249 fournissent effectivement des pixels après suppression des bords et résolution des chevauchements. Les 23 négatifs non calés ne sont pas utilisés. La médiane des résidus par cliché est de 4,72 m. Elle mesure l’accord interne sur les points ayant servi au calage. La précision géographique réelle peut être moins bonne, en particulier sur les toits et les bords obliques.
4. Le masque est découpé par l’union des limites communales actuelles sur la même grille d’environ 13 m que la version 4.0.0. Les surfaces sont indicatives. Les deux états ont été comparés cellule par cellule. Aucune perte mesurable n’a été observée sur cette grille.

## Interprétation des parcelles

Parmi les volumes retenus par le moteur, 18 101 emprises ont pu être examinées sur au moins deux tirages directement calés. Un faible contraste autour d’une emprise peut signaler une parcelle ouverte, un mauvais tirage ou un décalage. Le tri a servi à choisir des secteurs, puis les emprises projetées ont été examinées sur deux vues de chaque secteur. Les six zones ouvertes retenues sont volontairement plus petites que les champs apparents. Seules les empreintes non datées de dimension limitée ont été écartées. Une construction entre août 1923 et 1925 reste possible. L’examen ne date ni les routes ni les limites de propriété.

## Vérification et limites

L’édition Android de test se nomme **ALC · Époques** et conserve un identifiant distinct de la version stable. Elle comporte 111 points de visite en 1925, soit 28 de plus. La compilation et les 79 tests unitaires Android ont réussi. L’APK a été vérifiée avec apksigner et les 503 fichiers contrôlés dans l’archive concordent avec les ressources du projet. Les quatre architectures habituelles sont présentes. Aucun essai de cette édition sur un téléphone physique n’a été réalisé.

Le comparateur contient 48 paires de captures du moteur de l’atlas sur Chromium. Les deux côtés correspondent à 1925. Le point, le cap, le zoom et la caméra sont vérifiés pour chaque paire. Les 96 images sont lisibles hors ligne aux largeurs testées de 360 et 1 180 pixels. Les contrôles de visibilité incluent 29 témoins sur sept dates. Les contrôles sur les bâtiments, les croisements, le relief, les voies et les tramways ne constituent pas une validation historique exhaustive.

## Reproduire et prolonger

Consulter les [instructions générales](1925.md), la [sélection](Selection1925.json), les [transformations](Calage1925.json) et les [calages par recouvrement](Indirect1925.json). Le script de mosaïque recharge ces transformations par défaut. Pour contrôler le gain, passer le cache précédent en second argument à `plan1925.py`. Le catalogue et les archives de travail restent nécessaires pour recalculer les fonds depuis les tirages.

Pour la galerie, utiliser `python3 outils/chrono/galerie1925.py DOSSIER --cameras`. Exécuter `tests/atlas_historique.py` sur les deux versions avec `--sites DOSSIER/cameras.json`, vers `DOSSIER/avant` et `DOSSIER/apres`. Relancer le générateur sans `--cameras` puis `python3 tests/galerie_historique.py DOSSIER/Avant-apres-1925.html 48`.

La priorité documentaire reste la recherche de plans de voirie, dossiers de travaux et photographies communales datés pour les dix communes sans couverture. Les documents à l’échelle d’un édifice doivent rester distingués des photographies couvrant toute une parcelle.

© IGN · Photothèque nationale, BD ORTHO historique, BD TOPO et LiDAR HD · Licence Ouverte 2.0. © contributeurs OpenStreetMap · ODbL. CSTB / BDNB, Angers Loire Métropole. Les photographies et cartes de collection sont citées dans les notices locales. Seuls les rendus et sources redistribuables figurent dans les fichiers fournis.
