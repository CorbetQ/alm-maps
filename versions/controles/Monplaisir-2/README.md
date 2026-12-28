# Monplaisir · 3.1.0-alpha02

[Rapport PDF](../../../docs/Monplaisir-alpha02.pdf) · [Graphiques interactifs hors ligne](Mesures.html) · [Protocole](Protocole.md) · [Compilation et tests ADB](https://github.com/CorbetQ/alm-maps/actions/runs/52356853634) · [Empreinte de l’APK](SHA256SUMS.txt)

Application Android de laboratoire, identifiant `fr.angersloire.carte.vulkan`, code 17, commit [dec20e4](https://github.com/CorbetQ/alm-maps/commit/dec20e4). Compilation de débogage signée pour quatre architectures. L’installation cohabite avec Saint-Serge. Si une ancienne alpha utilise une autre signature, Android refusera sa mise à jour directe. La désinstallation de l’ancienne alpha effacerait ses données.

## Promenade sur les deux émulateurs

Android CLI et ADB, profil Pixel 5, processeur x86-64, rendu logiciel SwiftShader. WebGL a été autorisé dans les WebView des émulateurs jetables. Les deux moteurs utilisent les mêmes textures et les mêmes triangles en 720 × 450, avec anticrénelage ×4. Les médianes et le 95ᵉ centile sont en millisecondes par image. Une valeur faible est préférable.

| Android | Scène | WebGL méd. | Vulkan méd. | WebGL P95 | Vulkan P95 | Écart RVB sur 255 | Pixels identiques |
|---|---|---:|---:|---:|---:|---:|---:|
| [15](android/15.json) | IceParc · jour | 83,8 | 187,9 | 118,6 | 222,3 | 0,482 | 92,136 % |
| [15](android/15.json) | Ralliement · nuit | 136,1 | 341,2 | 182 | 398,3 | 0,508 | 67,692 % |
| [16](android/16.json) | IceParc · jour | 86,1 | 192,5 | 127,5 | 239,1 | 0,481 | 92,133 % |
| [16](android/16.json) | Ralliement · nuit | 139,4 | 335,2 | 159,8 | 391,4 | 0,508 | 67,694 % |

Les deux émulateurs ont retenu WebGL après ce comparatif. Le résultat inclut la relecture des pixels en WebGL et le trajet aller-retour via la WebView pour Vulkan. La comparaison exclut le chargement, l’échauffement et la présentation à l’écran. Les temps ne prédisent ni les performances d’un téléphone physique ni la consommation de sa batterie.

Les [captures Android 15](android/15.png) et [Android 16](android/16-precedent.png) proviennent du test embarqué. La capture Android 16 correspond au passage précédent, car la série finale a fourni les chronos seuls. Les fichiers JSON contiennent 48 durées par scène et moteur et cinq contrôles de couleur par scène. Les [premiers résultats Android 15](android/15-initial.json) et les [essais intermédiaires Android 15](android/15-precedent.json) et [16](android/16-precedent.json) sont conservés à part. La [WebView 113 sous Android 14](android/14-incompatible.json) n’a pas proposé le pont binaire. Aucune durée n’a été imputée.

## Fonctions et limites de la conversion

- **Relief.** Vulkan sélectionne les dalles, puis C++ calcule les interpolations et les raccords. Après transfert des dalles, un changement de caméra tient dans 80 octets. À caméra et données identiques, le cache conserve la grille initiale dans une limite de 8 Mio.
- **Plan.** Le décodeur C++ compilé en WebAssembly calcule les coordonnées et les limites des objets. La carte ne matérialise les sommets en objets JavaScript qu’à la demande. Vulkan reprojette le plan pendant les gestes.
- **Survol.** Le calcul de détail compare JavaScript, Vulkan et un noyau C++ pouvant tourner dans le worker ou via Android. Les masques, la profondeur et la sélection sont contrôlés. Les ombres et la conversion des profondeurs utilisent le SIMD de WebAssembly avec repli classique.
- **Promenade.** Le banc compare les images de l’IceParc et du Ralliement. La préférence enregistrée est locale. La disponibilité du moteur est vérifiée à chaque ouverture.
- **Encore à convertir.** Une partie du fond routier et du bâti, la préparation des scènes, les contours, les arbres, les textes, les couches animées et la composition finale utilisent encore JavaScript ou Canvas. Les prochaines optimisations prioritaires sont la présentation Vulkan sur une surface Android sans copie intégrale des pixels, puis la mesure de la cadence affichée et de l’énergie par appareil.

[Journal de la carte Android 15](android/journal.txt) · [Plan](android/plan.png) · [Survol](android/survol.png) · [Promenade](android/promenade.png)

Le journal confirme l’activation des deux modules dans le worker Android, puis les premières réponses natives des opérations 6 (relief), 3 (survol), 2 (promenade) et 4 (déplacement). À la fin du parcours, la projection des détails du survol est revenue au moteur classique.

## Vérifications distinctes sur ordinateur

[Contrôles automatisés Linux](https://github.com/CorbetQ/alm-maps/actions/runs/52356508720). Les valeurs suivantes sont propres à ces essais. Elles ne s’ajoutent pas aux temps Android.

- [1 109 tuiles](calculs/geometrie.json), 452 646 objets et 3 464 892 sommets vérifiés sans écart. Le [test de chargement](linux/chargement.json) chronomètre 111 tuiles décompressées, en alternant les moteurs et en ne lisant que les objets qui coupent la fenêtre centrale.
- [72 essais de relief](linux/terrain.jsonl) pour 10 468 343 valeurs identiques. Au Ralliement, le temps médian de calcul seul est de 19,99 ms en JavaScript, 4,47 ms avec C++ et Vulkan et 0,74 ms avec réutilisation de la grille. [Mesure du cache en alternance](linux/cache.jsonl).
- [Détails en survol](linux/survol.json). Sur quatre vues, les identifiants de sélection et les silhouettes correspondent à la référence. La projection Vulkan a modifié 0, 50, 10 et 1 pixels selon la scène. Les écarts de profondeur sont consignés. Le [noyau local C++](linux/survol-local.json) restitue à l’identique les plans testés. Les [ombres et profondeurs](linux/finition.txt) sont mesurées avec les copies, sur des grilles d’ombre synthétiques et des profondeurs capturées.
- [Parcours sous Chromium](calculs/atlas.json). Les 29 centres communaux ont été parcourus en plan. Le test vérifie aussi le survol, les deux modules du worker, une promenade et le retour. Ce parcours ne contrôle pas chaque rue.

Les scripts de compilation sont dans [outils/vulkan](../../../outils/vulkan) et les tests dans [tests](../../../tests). Les rendus dérivent de l’atlas embarqué. Les attributions et les licences des données restent celles du dépôt et de la carte.
