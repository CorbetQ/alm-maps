# Saint-Aubin · 2.3.0

[Rapport illustré](../versions/2.3.0-Saint-Aubin.pdf) · [Version et téléchargements](../../versions/2.3.0.md)

[Registre interactif et vues avant/après, ZIP de 14 Mo](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Saint-Aubin-2.3.0-registre.zip). Décompressez l’archive puis ouvrez **Registre-Saint-Aubin.html** dans un navigateur récent. Utilisez le curseur pour comparer les quatre sites en survol ou depuis la rue. Dans le registre, choisissez une commune ou un type de correction, puis touchez une emprise pour lire ses mesures. Le plan et les comparaisons fonctionnent hors ligne. Les liens externes donnent accès aux vues IGN et aux dossiers photographiques.

[Survol des quatre sites](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Saint-Aubin-2.3.0-survol.jpg) · [Les dix interfaces sur une seule image](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Saint-Aubin-2.3.0-galerie.jpg)

[Captures Android](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Saint-Aubin-2.3.0-android.jpg) · [Détail des 120 contrôles d’accessibilité, CSV](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Saint-Aubin-2.3.0-accessibilite.csv)

Le test sur un Pixel 5 émulé sous Android 13 couvre la mise à jour depuis Belle-Beille, la rotation, l’export du PDF et l’ouverture de l’IceParc en 3D. Les 120 contrôles automatisés portent sur l’interface intégrée. Des essais avec des personnes utilisant TalkBack restent à mener.

Les quatre maquettes extérieures partagent leur géométrie entre le survol incliné, la promenade et l’[export Blender](monuments.blend). Le plan vertical conserve les emprises cartographiques. Dans l’application, ouvrir **Explorer → Architecture en 3D**. **Voir depuis la rue** place la caméra sur un point extérieur dédié. Les contours des rez-de-chaussée servent au déplacement et à la mini-carte. Une sélection sur la carte garde le volume détaillé et le teinte pour l’identifier.

- [IceParc et les neuf immeubles des Kalouguine](glace.md)
- [Arborescence et Métamorphose](tours.md)
- [Contrôle de 165 383 emprises et résultats par commune](controle/README.md)
- [Registre par identifiant, CSV compressé](controle/inventaire.csv.gz)

## Étude d’interface

La [galerie hors ligne](interfaces.html) contient dix propositions et permet de les agrandir ou de les comparer par deux. Télécharger le fichier, puis l’ouvrir dans un navigateur. Les horaires et les distances dans les maquettes sont des exemples.

| Interface | Première action |
|---|---|
| Rives, intégrée | Chercher un lieu d’une main |
| Verrière | Observer un bâtiment sous plusieurs angles |
| Corail | Lire le prochain départ |
| Lanterne | Suivre un trajet à pied de nuit |
| Herbier | Choisir une promenade selon sa durée |
| Grand angle | Partir avec des commandes agrandies |
| Balise | Lire le prochain changement de direction |
| Quartiers | Relier la carte à une liste de proximité |
| Escales | Retrouver un lieu enregistré |
| Boussole | Parcourir librement la carte |

Dans l’application, les réglages de contraste, de taille de texte et de mouvement se trouvent sous la carte en portrait. Les quatre onglets Carte, Explorer, Trajet et Favoris restent accessibles depuis les écrans principaux.

## Complément Blender à examiner séparément

[Contrôles photographiques et 67 variantes 3D, ZIP de 11 Mo](https://raw.githubusercontent.com/CorbetQ/alm-maps/main/versions/controles/Saint-Aubin-2.3.0-complements.zip). L’archive réunit 545 extraits aériens de l’IGN et deux scènes Blender. Après extraction, ouvrez **Verifications.html**, puis choisissez **Dans le complément Blender → Comparer en 3D**. Vous pouvez faire tourner les variantes, dont les quatre îlots commerciaux de L’Atoll. Ces 41 études de toitures et 26 ouvrages supplémentaires restent à valider avant intégration à l’application.

[Voir la méthode et les réserves](https://github.com/CorbetQ/alm-maps/blob/main/docs/saint-aubin/controle/verification.md)
