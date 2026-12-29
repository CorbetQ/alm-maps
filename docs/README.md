# Angers Loire Carte · Rapports de version

[Application Android](#application-android) · [Atlas](#atlas) · [Méthode et données de l’audit](audit/README.md) · [Guide de l’application](../README.md)

**33 PDF · 547 pages** répartis entre les vingt versions de l’application, dont deux versions de laboratoire, et les treize éditions de l’atlas. Chaque série possède sa propre numérotation. Sélectionnez le titre d’un rapport pour ouvrir son PDF.

En complément des versions publiées, [le rapport expérimental Monplaisir](Monplaisir-alpha02.pdf) compare WebGL et Vulkan sur deux émulateurs Android. [Mesures et protocole](../versions/controles/Monplaisir-2/).

Pour Lac de Maine, voir [le guidage](lac-mobilite.md), [le suivi et les crues](lac-mobilites-eau.md) et [les saisons](lac/saisons.md).

Pour Le Mail, [voir les relevés par commune](mail/README.md) et [comparer les 31 cadrages](https://github.com/CorbetQ/alm-maps/releases/download/v2.9.0/Angers-Loire-Carte-2.9.0-Comparateur.html).

Pour Les Ardoisières, [consulter la norme et les contrôles par commune](ardoisieres/README.md) et [examiner les neuf matières](ardoise/Parements.png).

Pour Loire, [suivre une rame](loire/irigo.md), [lire les mesures de fluidité](loire/performance.md) et [comprendre les zones inondables](loire/crues.md).

Pour Maine, [comparer les deux versions](https://github.com/CorbetQ/alm-maps/releases/download/v2.6.0/Angers-Loire-Carte-2.6.0-Comparateur.html) et [consulter l’audit des routes](maine/README.md).

Pour Grand-Maine, [comparer les 29 communes hors ligne](https://github.com/CorbetQ/alm-maps/releases/download/v2.5.0/Angers-Loire-Carte-2.5.0-Comparateur.html) et [consulter les mesures](rocade/README.md).

Pour AquaVita, [comparer les rendus hors ligne](https://github.com/CorbetQ/alm-maps/releases/download/v2.4.0/Angers-Loire-Carte-2.4.0-Comparateur.html) et [consulter les mesures](aquavita/voirie.md).

Pour Saint-Aubin, le [registre interactif](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Saint-Aubin-2.3.0-registre.zip) réunit les vues avant et après des quatre sites et les mesures des 29 communes. [Les dix interfaces sur une seule image](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Saint-Aubin-2.3.0-galerie.jpg).

Le [carnet de Belle-Beille](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Belle-Beille-2.2.0-carnet.pdf) rassemble les 26 vues avant et après, les orthophotographies IGN et les liens vers les photographies. Cette annexe de 30 pages se télécharge en ligne. Les [mesures sur sept sites remodelés](https://github.com/CorbetQ/alm-maps/tree/main/versions/controles/mesures-2.2.0) comparent les deux versions complètes.

Le [carnet de Maison d’Adam](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Maison-d-Adam-2.1.0-reperes.pdf) est une annexe en ligne de 85 pages distincte des 25 rapports embarqués. Son index permet de comparer 243 captures de la carte aux orthophotos IGN et de consulter les références photographiques.

## Sur le téléphone

À partir de **Saint-Serge 1.2.0**, ouvrez **Réglages → Rapports de version**. Choisissez **Application** ou **Atlas**. La mention *Version installée* permet de repérer le rapport correspondant à votre application.

- **Ouvrir** confie le document au lecteur PDF du téléphone.
- **Télécharger** enregistre une copie dans le dossier de votre choix, par exemple *Téléchargements*. Cette option reste disponible même sans lecteur PDF.

Les 32 rapports de version sont intégrés à l’application. Vous pouvez les lire et les enregistrer hors ligne. Les sites externes cités dans les documents nécessitent une connexion.

## Application Android

| Version et rapport PDF | Pages | Contenu | Notes de version |
| --- | ---: | --- | --- |
| [4.5.0 · Pont de Verdun](versions/4.5.0-Pont-de-Verdun.pdf) | 5 | Tracés ferroviaires, raccords de voirie, paysages des 29 communes et nouveau bilan des restitutions de 1925.
| [4.0.0 · Tapisserie de l’Apocalypse](versions/4.0.0-Tapisserie-de-l-Apocalypse.pdf) | 5 | Sept époques en 3D dans les 29 communes, tramways et gares, comparaison avec le présent et limites des sources. | [Notes](../versions/4.0.0.md) |
| [3.5.0 · Monplaisir](versions/3.5.0-Monplaisir.pdf) | 5 | Moteur C++, affichage Vulkan, caméra 2D et 3D, essais de performance et limites de la migration. | [Notes](../versions/3.5.0.md) |
| [3.1.0-alpha03 · Monplaisir 03](Monplaisir-alpha03.pdf) | 6 | Version de laboratoire. Présentation directe, essais de promenade et calculs de navigation. | Laboratoire |
| [3.1.0-alpha02 · Monplaisir 02](Monplaisir-alpha02.pdf) | 6 | Version de laboratoire. Comparaison initiale entre les moteurs WebGL et Vulkan. | Laboratoire |
| [3.0.1 · Saint-Serge](versions/3.0.1-Saint-Serge.pdf) | 2 | Correction des vues 3D vides, rendu compatible sur le processeur et contrôle visuel des scènes. |
| [3.0.0 · Lac de Maine](versions/3.0.0-Lac-de-Maine.pdf) | 8 | Saisons et visites 3D, vues IGN, Anjou, guidage, suivi Irigo, crues et gestion des packs communaux. |
| [2.9.0 · Le Mail](versions/2.9.0-Le-Mail.pdf) | 34 | Façades et noms de rues en 3D. Vues avant et après dans les 29 communes, sources photographiques et limites des relevés. | [Notes](../versions/2.9.0.md) |
| [2.8.0 · Les Ardoisières](versions/2.8.0-Les-Ardoisieres.pdf) | 38 | Des maquettes de référence aux rues des 29 communes. Règles de modélisation, matériaux Blender et 29 comparaisons avant et après. | [Notes](../versions/2.8.0.md) |
| [2.7.0 · Loire](versions/2.7.0-Loire.pdf) | 8 | Le suivi des rames Irigo, les mesures de fluidité, les lits des cours d’eau et les 23 scénarios de crue. | [Notes](../versions/2.7.0.md) |
| [2.6.0 · Maine](versions/2.6.0-Maine.pdf) | 12 | Les raccords de chaussée et les ponts des 29 communes, le contrôle métrique du réseau, la nouvelle navigation et le thème sombre. |
| [2.5.0 · Grand-Maine](versions/2.5.0-Grand-Maine.pdf) | 12 | Les rues des 29 communes, les raccords de ponts, les entrées de tunnel et la peinture au sol. Comparatifs illustrés. |
| [2.4.0 · AquaVita](versions/2.4.0-AquaVita.pdf) | 12 | Les accès de l’A11, les ponts, le nouveau relief et les bâtiments des 29 communes. Rendus avant et après. |
| [2.3.0 · Saint-Aubin](versions/2.3.0-Saint-Aubin.pdf) | 14 | Relevé des 29 communes, quatre ensembles architecturaux en 3D et dix propositions d’interface. | [Notes 2.3.0](../versions/2.3.0.md) |
| [2.2.0 · Belle-Beille](versions/2.2.0-Belle-Beille.pdf) | 8 | Toitures, façades et installations sportives dans les 29 communes. Mesures de fluidité. | [Notes 2.2.0](../versions/2.2.0.md) |
| [2.1.0 · Maison d’Adam](versions/2.1.0-Maison-d-Adam.pdf) | 10 | Les 50 styles de façades, les repères et les relevés des trois lignes de tramway. | [Notes 2.1.0](../versions/2.1.0.md) |
| [2.0.0 · Confluences](versions/2.0.0-Confluences.pdf) | 6 | Tramways, éclairage, météo et patrimoine. Comparaisons avant et après. | [Notes 2.0.0](../versions/2.0.0.md) |
| [1.2.0 · Saint-Serge](versions/1.2.0-Saint-Serge.pdf) | 2 | Consulter et enregistrer les rapports hors ligne. | [Notes 1.2.0](../versions/1.2.0.md) |
| [1.1.0 · La Doutre](Audit-La-Doutre.pdf) | 11 | Retour du relief, façades, sols et rotation de la carte. Audit des 29 communes. | [Notes 1.1.0](../versions/1.1.0.md) |
| [1.0.0 · Ralliement](versions/1.0.0-Ralliement.pdf) | 2 | Première édition Android, recherche et calcul des trajets hors ligne. | [Notes 1.0.0](../versions/1.0.0.md) |

### Annexe de contrôle en ligne

[Télécharger les 334 vues de jour et de nuit](https://raw.githubusercontent.com/CorbetQ/alm-maps/v2.0.0/versions/controles/Confluences-2.0.0-vues-de-controle.pdf) · 56 pages · 13,2 Mo

L’annexe compare deux éclairages au même angle pour les **42 stations** (pages 1 à 14) et les **125 repères de l’atlas** (pages 15 à 56). Chaque lieu dispose d’un lien vers OpenStreetMap. Les vues proviennent du moteur de carte de [Confluences 2.0.0](https://github.com/CorbetQ/alm-maps/tree/v2.0.0) dans Chromium. Les images vérifient le rendu de chaque secteur. Elles ne certifient pas l’exactitude des édifices ou du mobilier sur le terrain.

Ce complément reste en ligne pour limiter la taille de l’APK. Le rapport de version de six pages est inclus dans l’application.

Le [registre du mobilier de Confluences](mobilier.md) relie les nouveaux supports et lampadaires aux images utilisées. Les [temps de rendu bruts](audit/confluences.csv) proviennent du [test Chromium](../tests/mesure_confluences.py) lancé avec le même lot de données pour chaque version. Les sept temps de stabilisation sont mesurés après le démarrage. Chaque vue comprend vingt appels de dessin pendant un geste.

Le rapport **Ralliement 1.0.0** a été rédigé rétrospectivement pour présenter les fonctions de la première édition Android. Pour **La Doutre 1.1.0**, l’audit illustré est complété par les [résultats par commune](audit/communes.csv) et les [76 contrôles d’accessibilité et de lisibilité](audit/accessibilite.csv).

## Atlas

Les éditions **V10 à V13** disposent de synthèses rétrospectives d’une page. Les éditions **V1 à V9** conservent leurs rapports d’origine. Dans les copies publiques des **V4 à V9**, les anciens liens vers la carte hébergée sur ChatGPT Sites ont été désactivés. Les références aux sources externes restent consultables.

| Édition et rapport PDF | Pages | Contenu |
| --- | ---: | --- |
| [V13 · Finitions du jumeau numérique](atlas/v13.pdf) | 1 | Synthèse des essais sur les rames, les voies et les bâtiments. |
| [V12 · Ponts et viaducs](atlas/v12.pdf) | 1 | Synthèse des corrections apportées aux ouvrages. |
| [V11 · Les 42 stations du tramway d’Angers](atlas/v11.pdf) | 1 | Synthèse de la révision des stations. |
| [V10 · Vues du ciel](atlas/v10.pdf) | 1 | Synthèse des améliorations du survol. |
| [V9 · Angers dans le détail](atlas/rapport-v9.pdf) | 265 | 260 lieux comparés aux photographies et aux références aériennes. |
| [V8 · Angers à hauteur de rue](atlas/rapport-v8.pdf) | 7 | Vue piétonne et comparaison avec les images réelles. |
| [V7 · Rues et places](atlas/rapport-v7.pdf) | 10 | Mobilier urbain, éclairage et revêtements. |
| [V6 · Sols, voies et marquages](atlas/rapport-v6.pdf) | 10 | Tracés documentés et formes estimées de la voirie. |
| [V5 · Ponts, berges et voies rapides](atlas/rapport-v5.pdf) | 12 | Modélisation des ouvrages et des voies sur berges. |
| [V4 · La carte après correction](atlas/audit-v4.pdf) | 18 | Audit comparatif de la V3 et de la V4 sur 50 profils simulés. |
| [V3 · Angers et sa métropole en relief](atlas/rapport.pdf) | 4 | Toitures, façades et tramways des 29 communes. |
| [V2 · Le relief de la métropole](atlas/version-2.pdf) | 4 | Terrain, hauteurs et placement du bâti. |
| [V1 · Le jumeau numérique du territoire](atlas/version-initiale.pdf) | 7 | Premières données et méthodes de modélisation. |

## Ajouter un rapport

1. Placez le PDF dans `docs/versions/` pour l’application ou dans `docs/atlas/` pour la carte. Choisissez un nom de fichier unique, sans espaces ni accents, avec l’extension `.pdf`.
2. Ajoutez une entrée au [catalogue embarqué](rapports.json), en tête de la série concernée. Renseignez `version`, `nom`, `fichier` (chemin relatif à `docs/`), `pages` (nombre entier positif) et `resume`. L’application utilise le préfixe `atlas/` pour classer le document et suit l’ordre du catalogue.
3. Mettez à jour le tableau et les totaux de cette page. Pour une version Android, ajoutez aussi les notes dans [versions/](../versions/) à la racine du dépôt.
4. Suivez le [guide de compilation](../README.md). La [configuration Gradle](../app/build.gradle) intègre le catalogue et les PDF à l’APK. Vérifiez le nombre de pages, les liens, l’ouverture hors ligne et l’enregistrement d’une copie depuis Android.
