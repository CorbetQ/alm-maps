# Loire · contrôles de la version 2.7.0

[Installer Loire](https://github.com/CorbetQ/alm-maps/releases/download/v2.7.0/Angers-Loire-Carte-2.7.0.apk) · [Rapport embarqué](../../../docs/versions/2.7.0-Loire.pdf) · [Atlas des 23 scénarios de crue](Atlas-des-crues.pdf)

[Captures des contrôles sur Android 13](Controle-Android.jpg) · Le téléphone de test est un émulateur configuré comme un Pixel 5. Les valeurs d’eau et les positions affichées correspondent à la disponibilité des flux pendant cet essai.

## Lire l’atlas

Le sommaire cliquable regroupe neuf paliers de la Maine, six de Loire amont et huit de Loire aval. Chaque page montre le palier précédent, le nouveau palier et une vue de détail. Les vues du premier palier de chaque secteur se comparent au fond sans couche de crue. Les surfaces sont celles des emprises modélisées à l’intérieur des limites métropolitaines. Les stations de référence peuvent se situer en dehors de ce territoire.

Les 52 vues du plan ont été obtenues dans Chromium avec le moteur embarqué. Les épingles et rames ont été désactivées pour lire les limites. Chaque scénario a été chargé à deux échelles et comparé à la vue sans calque. Les six fonds témoins comprennent la vue générale et le détail des trois secteurs. Les emprises violettes sont des simulations.

Un test séparé en survol a alterné le fond sans emprise, trois scénarios obtenus en injectant des paliers de test, la suppression des zones, une simulation manuelle et le rétablissement des trois scénarios initiaux. Les captures après suppression ont retrouvé exactement l’empreinte du témoin. Les deux captures du mode automatique étaient également identiques. Ce contrôle ne constitue pas un relevé de crue réelle.

Les hauteurs aux stations sont relatives à des zéros distincts. Les contours dépendent d’un modèle et des mesures disponibles. Le rendu ne renseigne ni sur la profondeur du lit, ni sur l’état actuel de chaque rue. Pour les consignes de sécurité, consultez [Vigicrues](https://www.vigicrues.gouv.fr/) et les autorités locales.

## Vérifications techniques

- [Exécution Android](https://github.com/CorbetQ/alm-maps/actions/runs/52303702449) · contrôle du code, compilation, signature et mise à jour par-dessus la version 2.6.0.
- [Mesures du moteur](../../../docs/loire/performance.md) · le gain sur les médianes de rendu n’exclut pas les saccades. La première vue en relief reste plus coûteuse à charger.
- [Suivi Irigo](../../../docs/loire/irigo.md) · contrôles avec le flux publié, relecture avec horloge contrôlée et cas synthétiques aux limites de 90 et 150 secondes.
- [Hydrographie et droits de réutilisation](../../../docs/loire/crues.md) · 23 scénarios, 244 polygones, 104 271 sommets et 62 textures.
- Le scénario graphique Confluences avec promenade a nécessité un délai de test plus long sur le serveur partagé. Il a abouti en 1 min 56 s avec les assertions fonctionnelles de jour, nuit, pluie, sélection, glissement, reprise et vue piétonne. La limite initiale de 65 s avait été dépassée.

Cartographie ALM, © contributeurs OpenStreetMap, IGN. Source: EC JRC/Google. © VIGICRUES, VIGInond. Les modèles ont été actualisés le 2 octobre 2025 pour la Maine et les 15 juin 2023 et 12 février 2025 pour la Loire.

## Vue piétonne

À la Basse-Chaîne, le contrôle d’une simulation extrême en promenade confirme l’actualisation de la mini-carte. Les revêtements modélisés en relief peuvent masquer la teinte au sol. Utiliser le plan ou le survol pour lire les contours. Le rendu ne place aucune lame d’eau à une hauteur arbitraire sur les chaussées et les ponts.

## Contrôle des deux services de mesure

Un essai local du client Kotlin sur la version `1d0be66` a interrogé les dix séries de Vigicrues le 28 décembre 2026 à 14 h 27, heure de Paris. Les dix stations présentaient des mesures récentes. L’analyse séparée d’une réponse Hub’Eau de 1 800 observations a retrouvé ces dix identifiants. Exemples de validation des unités ci-dessous. Ces deux requêtes n’ont pas été simultanées et le service Vigicrues arrondit les valeurs au centimètre.

| Échelle | Vigicrues en mètres | Hub’Eau en millimètres | Hub’Eau en mètres |
| --- | ---: | ---: | ---: |
| Basse-Chaîne | 0,83 | 827 | 0,827 |
| Haute-Chaîne | 0,83 | 833 | 0,833 |
| Les Ponts-de-Cé | 0,88 | 877 | 0,877 |
| Soulaines-sur-Aubance | 0,69 | 693 | 0,693 |
| Cheffes | 1,37 | 1 372 | 1,372 |
| Seiches-sur-le-Loir | 3,56 | 3 562 | 3,562 |
| Chambellay | 0,14 | 136 | 0,136 |
| Saumur | 0,76 | 756 | 0,756 |
| Montjean-sur-Loire | 0,27 | 271 | 0,271 |
| Ancenis | −0,65 | −646 | −0,646 |

Sources des relevés du 28 décembre 2026 · © VIGICRUES et Hub’Eau Hydrométrie. Le test vérifie la récupération et les unités. Ces exemples ne décrivent pas une crue en cours.

L’APK signée sur Android 13 affichait « 10 stations récentes sur 10 » lors du contrôle de 14 h 29, heure de Paris. L’export du PDF a produit les 1 817 723 octets attendus.
