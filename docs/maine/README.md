# Maine · Contrôle des voies des 29 communes

[Installer l’application](https://github.com/CorbetQ/alm-maps/releases/download/v2.6.0/Angers-Loire-Carte-2.6.0.apk) · [Rapport illustré](../versions/2.6.0-Maine.pdf) · [Comparateur et registre consultable](https://github.com/CorbetQ/alm-maps/releases/download/v2.6.0/Angers-Loire-Carte-2.6.0-Comparateur.html)

[Cahiers des 29 communes, des berges et des 38 secteurs avec leurs vues de rue](../../versions/controles/Maine/README.md) · [Captures Android](../../versions/controles/Maine/06-android.jpg)

## Examiner une rue

Télécharger le fichier HTML et l’ouvrir dans un navigateur. Sous les vues comparatives, saisir le nom de la commune, de la rue ou un identifiant OpenStreetMap. Les noms des voies sont ceux du modèle. La recherche fonctionne hors connexion, y compris pour les tronçons sans nom via le filtre communal. Lorsque le tronçon possède une référence OpenStreetMap, son lien ouvre la voie avec une connexion.

Le registre interroge **33 383 axes**. La case de filtrage regroupe les axes ayant une alerte latérale, des bouts proches ou des arêtes répétées dans les données initiales. Le [tableau des cas examinés](audit-reperes.csv) permet de retrouver la seconde lecture par numéro local.

## Mesures et sources

- [Mesures sur 3 906,262 km](audit.md) avec [tableau communal](audit-communes.csv), [données par axe](audit-axes.csv.gz) et [sondes hors masque](audit-ecarts.csv.gz).
- [Profils des voies rapides, raccordements et marquages](voies.md).
- [Ponts, carrefours dénivelés et garde-corps](ouvrages.md).
- [Cadrages du comparateur](cadrages.csv) et [provenance des photos de rue indexées dans Grand-Maine](../rocade/photos.md).
- [Premier rendu Jean-Moulin](../../versions/controles/Maine/01-jean-moulin.jpg) · [Quai Gambetta](../../versions/controles/Maine/02-gambetta.jpg) · [Pont de la Basse-Chaîne](../../versions/controles/Maine/03-basse-chaine.jpg).

Les 43 cadrages incluent un point de contrôle dans chacune des 29 communes et 14 vues de détail. Les vues des communes reprennent les points de contrôle de la précédente livraison. Les images IGN sont orientées au nord. L’inclinaison et la rotation de la caméra en 3D peuvent différer de la photo aérienne. Les vues de rue proches restent des liens vers les auteurs. Leur présence dans l’index ne constitue pas une relecture visuelle de tous les tronçons.

Le relevé couvre le réseau motorisé embarqué. Il ne valide pas les rues absentes des sources, les chantiers ultérieurs, la position exacte de chaque trait ou toutes les occlusions possibles. Les calculs de largeur et de coïncidence s’entendent dans le modèle.

## Après la revue des 29 cadrages

Rue des Bleuets à Écouflant, la surface revêtue de la cellule se prolonge sur la placette photographiée et entoure la fosse circulaire. À Écouflant, aux Ponts-de-Cé, à Saint-Clément-de-la-Place, à Sainte-Gemmes-sur-Loire et à Loire-Authion, huit traversées ont été confrontées aux vues IGN. Le dessin reprend 51 bandes mesurées et restitue également cinq bandes déjà connues rue de la Poste. Les zones d’ombre masquent certains détails.

À l’échelle de l’agglomération, la carte évalue le rectangle orienté du nom de la rue contre les passages et marques proches. Si une zone est déjà occupée, elle cherche une position sur la même portion rectiligne. Les noms peuvent être omis quand il reste trop peu de place. Le calcul est réutilisé sur le plan en cache. Les contrôles sont dans `tests/maine-bleuets.mjs`, `tests/passages-maine.mjs` et `tests/libelles-voirie.mjs`.

## Apparence

Le sélecteur **Système · Clair · Sombre** est enregistré sur le téléphone. La palette sombre concerne les écrans Compose, les commandes de l’atlas et le plan allégé. Pour la carte détaillée en mode automatique, une interface sombre demande une ambiance nocturne. Dans le thème clair, l’automatisme reste calé sur la position du soleil. Les réglages explicites Jour et Nuit de la carte restent prioritaires.

Les tests [de contraste](../../tests/apparence.py) vérifient 60 associations de texte et de fond en clair, en sombre et avec l’option Fort contraste. Sur les 42 états du test Compose, 449 occurrences de commandes visibles actives atteignent 48 dp dans les deux dimensions, sans débordement de texte signalé. La palette du survol nocturne renforce les tons clairs de la signalisation. Ces calculs ne mesurent pas la lisibilité de l’ensemble du contenu photographique, du relief ou des cartes. Les [tests du téléphone](../../tests/theme_android.py) vérifient les trois choix et les écrans de navigation dans l’application signée.

Cartographie © contributeurs OpenStreetMap sous ODbL · © Angers Loire Métropole · IGN BD ORTHO® et BD TOPO® sous Licence ouverte 2.0.

## Sur les berges et aux limites du territoire

[Les cinq scènes des berges, avant, après et de nuit](../../versions/controles/Maine/Berges.pdf) · [La placette des Bleuets](../../versions/controles/Maine/05-bleuets.jpg)

Un second examen porte sur les abords des 142 repères de l’audit dans 38 nouvelles vues aériennes. Il couvre notamment les coupures aux limites du territoire et des traversées de giratoires dont les bandes extérieures restaient incomplètes. Le [détail des contrôles](audit.md) explique pourquoi une interruption voisine d’un point de mesure peut échapper aux tests statistiques.
