# Grand-Maine 2.5.0 · les voies vues depuis la rue

**291 photos Panoramax distinctes examinées dans 27 communes** et [14 références municipales](photos/municipales.csv) lues pour les deux autres communes. L’index automatique couvre les **33 383 axes motorisés** du jumeau. Pour **26,15 % de leur longueur**, on trouve une position de prise de vue à moins de 15 m ou à cette distance. La visibilité du sol reste à vérifier individuellement hors échantillon.

## Retrouver la preuve

- [Lectures visuelles](photos/lecture.csv) donne pour chaque observation le cliché SD, la visionneuse, le crédit, la licence, la date et la fiche source. Les coordonnées sont celles de la caméra et de la cible dans le repère du projet en mètres, x vers l’est et y vers le sud. Le cap vise la cible en degrés depuis le nord. Une image classique peut pointer ailleurs. Pour les panoramas la lecture utilise une perspective orientée vers la cible quand les métadonnées le permettent.
- [Axes](photos/axes.csv.gz) se joint à [l’inventaire aérien](axes.csv.gz) par `uid`. [Carrefours](photos/carrefours.csv.gz) donne les branches, les voies et leurs identifiants. Le lien pointe toujours vers la caméra la plus proche. Contrôler `photo_15m` ou `photo_20m` avant tout usage, car la distance peut atteindre plusieurs kilomètres. Les CSV emploient le séparateur point-virgule et l’encodage UTF-8. Décompresser les fichiers gzip avant ouverture.
- Dans les lectures, `ref` identifie le nœud pour les raccords et échangeurs, la voie OSM pour les ouvrages, le code communal pour les centres et compléments. L’axe géométriquement le plus proche de la caméra peut différer de la cible.
- [Séquences, auteurs et licences](photos/sequences.csv) recense 945 séquences et 36 comptes publics. Les registres communaux donnent une ligne par cliché et un lien de consultation, même pour les clichés non ouverts.

## Observations à confronter au modèle

Les 291 vues comprennent 128 cibles de carrefour, 63 d’échangeur, 46 de tunnel, 33 de tranchée, 2 de passage couvert, 12 de centre et 7 compléments. Ces nombres comptent des angles de vue. Les vues hors cible, floues ou prises sur le niveau supérieur restent signalées pour documenter les limites de l’exercice.

| Vue | Indice observé | Conséquence pour le contrôle |
|---|---|---|
| [O000 · D 323](https://panoramax.xyz/#pic=b574971a-7c22-4650-b0f6-9ecf03da3a93) | Parement sombre et végétation entre chaussées | Distinguer le séparateur de la paroi |
| [O006 · A11](https://panoramax.xyz/#pic=98d7fdba-cb2a-4579-8206-d7beb4814e8d) | Portail rectangulaire clair | Suivre les joints des écrans et le départ de l’éclairage |
| [O010 · quai René Bazin](https://panoramax.xyz/#pic=2cbff23f-f252-4fd6-8f2f-2fce4b2184dc) | Appuis et lumière en rive | Conserver les percées entre les appuis |
| [O014 · route de l’Hermitage](https://panoramax.xyz/#pic=8d5b077d-b09c-4544-aedc-1db799410494) | Voûte, priorité signalée | Vérifier le profil cintré |
| [O018 · Angers](https://panoramax.xyz/#pic=58542f52-fe21-4caa-b7a1-124167288e55) | Portique rouge et blanc, hachures | Vérifier la séparation des flux |
| [O036 · D 347](https://panoramax.xyz/#pic=41fecfc1-2843-4584-812e-d038f13e05fe) | Dalles espacées | Préserver le jour entre les ouvrages |
| [R027 · Bouchemaine](https://panoramax.xyz/#pic=2ca7431d-6651-4023-af40-b6878e8183a3) | Pavés et panneau 30 | Vérifier la transition de revêtement |
| [R053 · Montreuil-Juigné](https://panoramax.xyz/#pic=0c64d93d-662f-4585-ba95-9cfef60d5431) | Traversée, refuge et cédez-le-passage | Interrompre les bandes au refuge |
| [R131 · Angers](https://panoramax.xyz/#pic=9b14b293-7a96-4cc2-a6bc-af96b9d0a02a) | Flèches, zébra, deux files | Vérifier l’ordre des marques avant le giratoire |
| [R153 · Écouflant](https://panoramax.xyz/#pic=e748d745-4972-46a6-be67-b1df36519b41) | Hachures et balises blanches | Distinguer les délinéateurs du marquage |

**Saint-Clément-de-la-Place** présente une [flèche et une traversée côté stade](https://www.saint-clement-de-la-place.fr/wp-content/uploads/2022/10/Vue-aerienne-sur-le-village-et-le-terrain-de-football.jpg), ainsi qu’une rampe et des potelets devant la mairie. **Sarrigné** montre un [passage devant l’église](https://files.appli-intramuros.com/points_of_interest/Sarrign%C3%A9/1e12cac977f3b36153675cee5b88a85d_Eglise_Not.jpg) et un trottoir teinté. Les 14 ressources incluent deux cadrages du même parc et des vues où le sol est masqué. Faute de coordonnées de caméra vérifiées, elles restent hors des distances calculées. Dates, crédits individuels et licences de ces vues communales restent à établir. Aucun cliché n’est redistribué.

## Disponibilité par commune

Chaque nombre de kilomètres est une estimation de la longueur d’axes proche d’une caméra. Le [tableau complet](photos/communes.csv) indique aussi la longueur totale. Douze nœuds en limite ne sont attribués à aucune commune.

| Commune | Positions | Axes à 15 m / total | Km proches | Nœuds à 20 m / total | Registres gzip |
|---|---:|---:|---:|---:|---|
| Angers | 53617 | 6012/9957 | 332,12 | 4149/7879 | [1](photos/49007-1.csv.gz) · [2](photos/49007-2.csv.gz) · [3](photos/49007-3.csv.gz) · [4](photos/49007-4.csv.gz) · [5](photos/49007-5.csv.gz) |
| Avrillé | 7789 | 625/1699 | 39,77 | 420/1471 | [1](photos/49015-1.csv.gz) |
| Beaucouzé | 7371 | 708/1829 | 49,27 | 490/1630 | [1](photos/49020-1.csv.gz) |
| Béhuard | 63 | 39/72 | 1,1 | 16/50 | [1](photos/49028-1.csv.gz) |
| Bouchemaine | 1186 | 139/1037 | 9,79 | 69/862 | [1](photos/49035-1.csv.gz) |
| Briollay | 7 | 3/501 | 0,09 | 0/385 | [1](photos/49048-1.csv.gz) |
| Cantenay-Épinard | 58 | 4/350 | 0,65 | 0/290 | [1](photos/49055-1.csv.gz) |
| Écouflant | 5864 | 322/834 | 29,35 | 227/690 | [1](photos/49129-1.csv.gz) |
| Écuillé | 717 | 22/234 | 3,54 | 8/194 | [1](photos/49130-1.csv.gz) |
| Feneu | 5447 | 114/327 | 20,56 | 89/255 | [1](photos/49135-1.csv.gz) |
| Longuenée-en-Anjou | 3783 | 212/984 | 28,79 | 121/800 | [1](photos/49200-1.csv.gz) |
| Montreuil-Juigné | 4830 | 135/830 | 8,77 | 93/825 | [1](photos/49214-1.csv.gz) |
| Mûrs-Erigné | 5035 | 333/781 | 24,75 | 213/642 | [1](photos/49223-1.csv.gz) |
| Le Plessis-Grammoire | 44 | 7/327 | 0,11 | 7/307 | [1](photos/49241-1.csv.gz) |
| Les Ponts-de-Cé | 20485 | 926/1490 | 72,48 | 631/1196 | [1](photos/49246-1.csv.gz) · [2](photos/49246-2.csv.gz) |
| Saint-Barthélemy-d'Anjou | 19051 | 1337/1893 | 98,45 | 1030/1577 | [1](photos/49267-1.csv.gz) · [2](photos/49267-2.csv.gz) |
| Saint-Clément-de-la-Place | 0 | 0/306 | 0,0 | 0/224 | — |
| Sainte-Gemmes-sur-Loire | 3348 | 367/665 | 26,85 | 260/609 | [1](photos/49278-1.csv.gz) |
| Saint-Lambert-la-Potherie | 2336 | 54/374 | 12,33 | 32/333 | [1](photos/49294-1.csv.gz) |
| Saint-Léger-de-Linières | 7525 | 300/956 | 25,03 | 158/665 | [1](photos/49298-1.csv.gz) |
| Saint-Martin-du-Fouilloux | 1192 | 50/249 | 6,88 | 33/213 | [1](photos/49306-1.csv.gz) |
| Loire-Authion | 10796 | 695/2723 | 77,46 | 499/2374 | [1](photos/49307-1.csv.gz) |
| Verrières-en-Anjou | 7943 | 527/1545 | 39,07 | 349/1359 | [1](photos/49323-1.csv.gz) |
| Sarrigné | 0 | 0/60 | 0,0 | 0/55 | — |
| Savennières | 1292 | 124/298 | 12,48 | 64/217 | [1](photos/49329-1.csv.gz) |
| Soulaines-sur-Aubance | 593 | 35/222 | 4,53 | 21/130 | [1](photos/49338-1.csv.gz) |
| Soulaire-et-Bourg | 350 | 59/489 | 4,93 | 50/446 | [1](photos/49339-1.csv.gz) |
| Trélazé | 20579 | 1132/1381 | 81,55 | 911/1175 | [1](photos/49353-1.csv.gz) · [2](photos/49353-2.csv.gz) |
| Rives-du-Loir-en-Anjou | 2999 | 82/970 | 10,92 | 37/873 | [1](photos/49377-1.csv.gz) |

## Méthode et limites

L’agrégateur [Panoramax](https://panoramax.xyz/) a renvoyé 1 136 tuiles vectorielles au zoom 15 sur les contours communaux simplifiés de l’application avec 65 m de marge, dont 549 non vides. Sur 204 857 identifiants distincts, 194 300 se trouvent dans ces contours, dont 123 605 images sphériques et 70 695 classiques. Les identifiants des inventaires antérieurs V7 (24), V8 (740) et V9 (87) figurent tous dans ce jeu. Les dates déclarées vont de 2007 à 2026 et peuvent inclure des erreurs d’horloge.

- 189 262 positions sont affectées à leur unique axe le plus proche dans un rayon de 15 m, soit 8 930 axes distincts. Inversement, en cherchant la photo la plus proche de **chaque** tracé, 14 363 axes sur 33 383 en ont une à 15 m ou moins. Une caméra peut alors desservir plusieurs axes. On en trouve près de 442 bretelles sur 488, 282 axes de pont sur 356, 24 axes de tunnel sur 30, 22 tranchées sur 22 et 1 passage couvert sur 4.
- 9 980 nœuds sur 27 738 disposent d’une caméra à 20 m ou moins. Le calcul demande un sommet partagé au centimètre par au moins deux axes et trois branches distinctes. Plusieurs nœuds peuvent appartenir à un même giratoire. Le calcul ignore les altitudes, les restrictions de circulation et les croisements sans sommet partagé.
- Chaque axe a été découpé en intervalles égaux de 5 m au maximum. Sur 797 932 milieux d’intervalles, 209 354 sont à 15 m ou moins d’une caméra. En pondérant par la longueur réelle des intervalles, on obtient 1 021,63 km sur 3 906,26 km. Les deux sens séparés comptent individuellement. Les fichiers donnent aussi un seuil strict à 5 m.
- Une caméra voisine peut se situer sur une contre-allée, un tablier supérieur ou une rive opposée. Des clichés peuvent précéder les travaux, être occultés ou décalés par le GPS et la quantification des tuiles. Ces distances ne mesurent ni l’exactitude du modèle ni la qualité des marquages. Le choix visuel privilégie les voies complexes et ne constitue pas un tirage représentatif.

Les fiches de séquence indiquent 104 306 positions sous [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) et 89 994 sous [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Vérifier la fiche de chaque image avant réutilisation. Les tracés routiers proviennent des [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright) sous ODbL.

## Reproduire le rapprochement

Depuis le dépôt avec les données atlas extraites et l’inventaire aérien en place, utiliser Node 22 et Python 3 avec NumPy, Shapely 2.1 ou plus récent, SciPy, Pillow et requests. La sélection évolue avec les publications sur Panoramax. Les observations dans `lecture.csv` restent attachées aux identifiants des photos visionnées et nécessitent une nouvelle lecture si les cibles changent.

```bash
D=$(mktemp -d)
P=outils/rocade/photos
python "$P/collecter.py" "$D"
node "$P/decoder.mjs" "$D"
python "$P/voir.py" "$D" auteurs
python "$P/sequences.py" "$D"
python "$P/rattacher.py" "$D"
python "$P/publier.py" "$D"
python "$P/voir.py" "$D" ouvrages
python "$P/echantillon.py" "$D"
python "$P/planches.py" "$D" ouvrages 0
python "$P/planches.py" "$D" raccords 0
```

Les deux dernières commandes produisent les planches de lecture locales. Incrémenter le dernier argument de 20 pour les planches suivantes. Conserver les images et les caches de calcul hors du dépôt.
