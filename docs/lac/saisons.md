# Lac de Maine · Végétation et ambiance

## Choisir une saison

La commande WebView `carte("saison", mode)` accepte `auto`, `printemps`, `ete`, `automne` ou `hiver`. Le moteur choisit par défaut la saison météorologique d’Angers. Les changements ont lieu le 1er mars, le 1er juin, le 1er septembre et le 1er décembre à l’heure de Paris. L’affichage se met à jour lors du prochain contrôle météo, toutes les minutes au premier plan. Une sélection manuelle reste indépendante de la température, de la pluie et de l’heure.

Le plan, le survol et la promenade réutilisent les coordonnées des arbres. Un même emplacement retrouve ses teintes lorsqu’on change le niveau de détail. Les parcs conservent leurs couronnes Blender détaillées en promenade et en survol rapproché. Les arbres caducs laissent place à des branches en hiver. Les prairies et les masques végétaux issus de la BD ORTHO changent de palette avec les saisons. Les photographies de référence ne sont pas retouchées.

La floraison et la persistance du feuillage sont des choix d’illustration stables. Sur les 5 847 arbres du fichier LiDAR local, le moteur simule 1 237 floraisons printanières et 5 035 arbres caducs. Ce fichier couvre une partie de l’agglomération. Le même procédé s’applique aux arbres OSM et aux aménagements modélisés ailleurs. Ces chiffres ne constituent pas un inventaire botanique.

## Pluie et vent

La chaussée détaillée fonce sous la pluie. Les flaques sont des reflets illustrés ancrés au sol, limités aux polygones d’enrobé, sous les marquages. Après la dernière pluie observée pendant la session, l’effet baisse d’un palier toutes les six minutes, pour un maximum de dix-huit minutes. La neige ne déclenche pas ce mouillage. Les emprises de crue gardent leur propre source et leur propre calcul.

En promenade WebGL, le vent anime le sommet des arbres et le bord libre des drapeaux. Le mât et le pied restent fixes. Le moteur réutilise les coordonnées de texture libres des triangles unis et déplace les sommets sur le GPU. Il réutilise le rafraîchissement des rames et espace les appels si le pilote tarde à accepter la commande. Réduire les animations dans l’application ou le système coupe le vent. Le plan, le survol et la promenade de secours sur processeur conservent une végétation statique.

## Chargement et contrôles

- Les déplacements animés vers un lieu connu anticipent les deux tuiles centrales de destination, plan puis bâti, dans la limite de deux requêtes simultanées pour cette anticipation. Une requête prédictive déjà engagée est reprise si le champ la rejoint. Un échec hors champ reste silencieux et permet une nouvelle tentative normale.
- Une grille de 128 m élimine les arbres hors champ avant la projection. Elle conserve l’ordre et les références des objets, sans dupliquer les maillages. Le parcours linéaire reste disponible pour les vues très étendues.
- En édition allégée, une réponse HTTP 204 sur un fichier régional de toiture ou de chaussée signale un paquet absent. Le bâti retrouve son enveloppe et la rue réutilise le tracé vectoriel de base. Si une cellule de chaussée manque, le moteur choisit ce tracé sur toute la fenêtre pour éviter une rupture à la frontière. Les autres erreurs conservent leur traitement normal. Les caches doivent être renouvelés lors de l’installation de paquets.

Lancer `node tests/saisons.mjs` depuis la racine du dépôt. Le contrôle compare les objets et leur ordre sur 96 positions, des cas limites et 32 vues tournées. Dans un premier essai Node 24 sur la machine de développement, la médiane de cinq passages sur ces 96 positions donnait **24,59 ms cumulées** avec la grille, contre **109,34 ms** en filtrant tous les points. Il s’agit du seul coût de sélection, sans mesure de fréquence d’images sur Android. Le script teste aussi les changements d’heure, la persistance de la pluie, le préchargement et l’absence de paquets.

Les quatre saisons ont été affichées dans Chromium sur le boulevard Bessonneau à Angers, en survol et en promenade. À caméra fixe, deux images avec un vent simulé de 32 km/h ont varié en WebGL et sont restées identiques avec la réduction des animations. Une seconde vérification en édition allégée a permis de parcourir le secteur du code INSEE 49267 avec huit réponses 204 sur les toitures et deux sur les sols. Les contrôles portent sur le moteur de l’atlas sous Chromium, sans validation sur une gamme de téléphones.

**Point à revoir.** Face à la place de la Mairie, le petit bâtiment n° 44278243 présente une pointe anormalement haute dans la tuile de surface `mns/z/9_7`. Son enveloppe au sol mesure environ 8,7 × 9,3 m, pour une altitude du sol de 40,9 m et un sommet à 56,9 m dans les données livrées. Vérifier la séparation entre toiture et houppier voisin sur un relevé avant toute correction. Sa géométrie a été conservée.
