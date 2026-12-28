# Maine · voirie et apparence

[Installer la version Android](https://github.com/CorbetQ/alm-maps/releases/download/v2.6.0/Angers-Loire-Carte-2.6.0.apk) · [Rapport de version](../../../docs/versions/2.6.0-Maine.pdf) · [Comparer et rechercher une rue hors ligne](https://github.com/CorbetQ/alm-maps/releases/download/v2.6.0/Angers-Loire-Carte-2.6.0-Comparateur.html)

## Examiner les raccordements

| Document | Contenu |
|---|---|
| [Sur les berges de la Maine](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Maine/Berges.pdf) | Cinq scènes en cadrage mobile, avant, après, de nuit et en vue aérienne. Les trois cadrages intermédiaires sont des reconstitutions proches des captures. |
| [Les 29 communes en images](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Maine/Communes.pdf) | Une page par commune. Touchez le sommaire pour rejoindre un secteur. Certains sites sont inchangés et servent à vérifier la stabilité du rendu. |
| [38 secteurs à la loupe](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Maine/Reperes.pdf) | Les 142 repères de l’audit regroupés par proximité. Chaque point orange indique une mesure initiale. Un repère peut correspondre à un refuge, une cour ou un profil voisin. |
| [Photos de rue](rue.tsv) | Disponibilité, distance, auteur, licence, date, lien Panoramax et observation par secteur. |

Le comparateur HTML rassemble les 43 premières paires de vues et leur référence IGN, avec un curseur et un registre consultable par rue. Les 38 cadrages de contrôle supplémentaires figurent dans le troisième cahier. Les plans et les survols proviennent du moteur de l’atlas dans Chromium. Les vues des deux versions ont le même centre, le même zoom et la même orientation. La BD ORTHO a le nord en haut. Le comparateur et les premiers survols précèdent la dernière passe sur les limites du territoire. Les cahiers des communes et des 38 secteurs reprennent le moteur du paquet distribué.

Le [registre de vérification des images](comparaisons.csv) rassemble 86 paires de captures de contrôle, dont cinq recadrages mobiles. Les empreintes SHA-256 concernent les captures avant compression dans les PDF. Le pourcentage indique la part des pixels dont le niveau de gris change de plus de 12 unités sur 255 avec le même cadrage. Le déplacement des libellés, des véhicules ou le chargement des arbres peuvent le faire varier. Cette mesure sert à repérer les vues à relire et ne constitue pas un score de fidélité.

## Où les changements se voient le mieux

- [Giratoire Jean-Moulin](01-jean-moulin.jpg), [quai Gambetta](02-gambetta.jpg) et [Basse-Chaîne](03-basse-chaine.jpg) pour observer les ouvertures de garde-corps, le profil des files et le débouché du pont.
- [Rue des Bleuets à Écouflant](05-bleuets.jpg) pour la placette et l’emplacement de l’arbre.
- Dans **38 secteurs à la loupe**, les fiches **A01**, **A04**, **A05**, **A07** et **A12** montrent les coupures de chaussée retrouvées en examinant les abords des points de mesure. Voir **A31** pour le revêtement d’un carrefour à niveau, **A33** pour la réunion de trois files, **A34** pour les passages de la place Rivière.

Les [résultats du contrôle géométrique](../../../docs/maine/audit.md) portent sur 33 383 axes, soit 3 906,262 km comptés par chaussée. Le contrôle automatique échantillonne trois traces avec un pas maximal de 98 cm. Il ne voit pas un tronçon absent de l’extrait. La lecture des vues aériennes a ainsi révélé des ruptures voisines de points pourtant continus.

Les 320 compléments de surface suivent 248 voies OpenStreetMap et un tronçon IGN. Les tests de continuité supplémentaires portent sur 2 146 points de douze tracés. Les voies de sortie sont prolongées localement. Les itinéraires et l’emprise administrative restent inchangés. Le dessin des îlots, les dimensions des ouvrages et les marques restent par endroits approximatifs. Des exemples sont signalés en **A24**, **A26**, **A28** et **A37**.

## Vérification des photos

L’équipe a consulté 22 photos de rue pour ce complément et retenu une référence pour chacun des 16 secteurs disposant d’une vue à 50 m ou moins dans l’inventaire. Les distances sont comptées depuis le centre du cadrage. La position de la caméra n’assure pas une vue dégagée. En **A33**, le talus cache l’insertion. La photo aérienne sert alors de référence. Les 22 autres secteurs sont documentés par la BD ORTHO, avec certaines zones masquées par les arbres. Les photographies de rue sont consultables chez leurs auteurs.

## Contrôles Android

[Captures Android sur Pixel 5 émulé](06-android.jpg) · [Planche de conception Compose](04-interface.jpg) · [Mesures des 42 états d’écran](mesures-interface.csv) · [Exécution GitHub Actions](https://github.com/CorbetQ/alm-maps/actions/runs/52293635871)

Dans **Réglages → Apparence**, le choix Système, Clair ou Sombre est mémorisé. La vue détaillée suit l’ambiance nocturne en thème sombre automatique. Pour afficher le terrain de jour avec une interface sombre, choisissez **Jour** dans les couches.

Sur un Pixel 5 émulé sous Android 13, le test installe 2.5.0 puis applique la mise à jour 2.6.0 signée. Il vérifie la rotation, le retour au nord, le suivi des rames, les onglets et le changement de thème. Le PDF de version exporté depuis Android est identique au fichier du dépôt, sur les 2 857 639 octets.

Le contrôle Compose a compté 449 occurrences de commandes visibles et actives. Chacune atteignait 48 dp dans les deux dimensions et aucun débordement de texte n’a été signalé dans ces états. Les 60 paires de couleurs testées donnent un contraste minimal de 5,62 en clair et 6,61 en sombre. Ces mesures n’évaluent pas tous les fonds de carte ni l’usage de TalkBack sur un téléphone physique.

Cartographie © Angers Loire Métropole, © contributeurs OpenStreetMap sous ODbL. IGN BD ORTHO® et BD TOPO® sous Licence ouverte 2.0. Les observations et les sources sont détaillées dans [le dossier de l’audit](../../../docs/maine/README.md).
