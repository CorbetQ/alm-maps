# Grand-Maine 2.5.0 · Ponts, tunnels et passages couverts

[Ouvrir les 1 762 contrôles et les liens photographiques](ouvrages.csv) · [Inventaire source](../../app/src/main/assets/atlas/data/ouvrages.csv) · [État précédent et détails de six sites](../aquavita/ouvrages.md)

Les contrôles portent sur les extrémités des axes de l’atlas. Un pont à deux chaussées séparées compte plusieurs axes. Deux sections de tunnel qui se prolongent sans ouverture ne créent pas de portail à leur jonction. Le fichier contient 1 698 têtes de 849 axes de pont, 56 entrées ou sorties ouvertes de 30 sections souterraines et les huit extrémités de quatre auvents.

## Approches et marquages

À Beaucouzé, le dessin au sol et le moteur des ouvrages pouvaient tous deux porter des lignes au même endroit. En plan détaillé et en volume, l’emprise routière du raccord reçoit désormais un fond opaque avant la peinture du profil de l’ouvrage. Le masque suit chacune des deux rives, y compris les sections biaises. Il s’arrête aux accès, ce qui conserve la lecture des voies qui passent sous le pont. Le mode de consultation des relevés garde sa peinture propre.

| Contrôle sur la base embarquée | Résultat |
|---|---:|
| Accès examinés, tous usages | 1 438 |
| Accès routiers | 575 |
| Masques actifs après retrait de deux géométries redondantes | 573 |
| Accès se chevauchant deux à deux sur une voie courte | 8 |
| Fins de marquage réservées avant une autre branche | 35 |
| Écart maximal de calcul aux rives en tête de raccord | 0,000043 m |

Pour les quatre paires qui se chevauchaient, les deux chaussées se rencontrent maintenant sur la même section médiane, avec la même cote. Deux raccords entièrement redondants vers les axes 142270708 et 975724392 sont ignorés. Sur les voies rapides, la cadence des tirets se rapproche progressivement de celle du tronçon suivant. La correction est bornée pour éviter de comprimer excessivement un tiret court. Les différences de largeur et de nombre de voies à la sortie restent des approximations lorsque le plan de voies manque.

Le contrôle des rives compare des coordonnées issues des mêmes données. Il ne mesure pas une précision de relevé au millimètre. Certaines bifurcations et le raccord avec les marquages observés au-delà de l’accès restent à vérifier à différentes échelles.

## Accès aux tunnels

En promenade, une galerie possède un plan de roulement et une couverture distincts. La hauteur précédente départage le niveau bas et la rue qui passe au-dessus. Une marge sous la paroi tient compte de la diagonale des triangles du terrain. Le plan différencie les têtes, les accès et les tracés souterrains. Le survol distingue linteau, ombre à l’entrée, murs de retour et bandes de rive. Les couleurs, espacements des luminaires et épaisseurs secondaires sont des interprétations graphiques.

| Site et photo de référence | Détail repris |
|---|---|
| A11, tunnel d’Avrillé, [entrée est](https://panoramax.xyz/#pic=98d7fdba-cb2a-4579-8206-d7beb4814e8d) et [entrée opposée](https://panoramax.xyz/#pic=aec6645e-b107-4de4-9bc4-57ece05399b3) | Béton clair, joints de panneaux, deux files de luminaires |
| D323, [trémie du château](https://panoramax.xyz/#pic=b574971a-7c22-4650-b0f6-9ecf03da3a93) | Parement plus sombre et garde-corps à barreaux |
| D323, [quai René-Bazin](https://panoramax.xyz/#pic=7c18d805-7e3b-493e-ab9e-d5de58f7634f) | Ouverture sur la voie opposée, appuis centraux et ligne lumineuse |
| D347, [double franchissement](https://panoramax.xyz/#pic=4873910f-3861-482b-9985-a0cd15151f86) | Deux parties couvertes séparées par une tranchée, terre-plein bas commun |
| [Boulevard d’Estienne d’Orves](https://panoramax.xyz/#pic=035a45db-3dae-4c28-8b93-d3bedb8701cf) | Murs latéraux clairs, éclairage filant et séparateur bas |
| [Route de l’Hermitage](https://panoramax.xyz/#pic=8561d60a-1e03-4d29-be3c-1a72282f3f37) et [passage voisin](https://panoramax.xyz/#pic=42d70f1f-4677-41c3-b612-ae9e7c2b9c1e) | Deux entrées en voûte avec claveaux |
| [Saint-Léonard](https://panoramax.xyz/#pic=58542f52-fe21-4caa-b7a1-124167288e55) | Voûte claire et portique de gabarit blanc et rouge |
| D106, [passage inférieur](https://panoramax.xyz/#pic=bbe75146-5d5b-440d-8898-18d72a71f85f) | Poutres en sous-face |

Les hauteurs OSM disponibles sont distinguées dans le CSV. Le gabarit structurel dessiné inclut un jeu ou une hauteur estimée selon la famille. Cette maquette ne doit pas servir à vérifier le passage d’un véhicule, à programmer des travaux ou à guider un piéton sur une chaussée interdite.

## Couverture et traçabilité

Les 1 762 points ont un lien vers une image IGN, une empreinte SHA-256 et la couleur médiane du carré de sept pixels centré sur la tête. Les 618 emprises des ponts reprennent les orthophotographies du relevé antérieur. Les 64 autres cadrages ont été demandés au [service IGN](https://data.geopf.fr/wms-r) dans la couche ORTHOIMAGERY.ORTHOPHOTOS. Le service peut renvoyer un autre millésime ultérieurement. Un échantillon de couleur peut tomber sur un arbre ou la chaussée supérieure. Cet indicateur ne valide ni une hauteur ni l’intérieur du souterrain.

Les 1 305 entrées assorties d’une référence de rue correspondent à 715 identifiants Panoramax distincts. Plusieurs chaussées peuvent partager un point de vue. La colonne « Portée de la photo » distingue cinq situations.

| Mention | Entrées | Interprétation |
|---|---:|---|
| Structure ou accès visible | 35 | Cadrage examiné où le passage ou son approche est identifiable |
| Contexte uniquement | 20 | Photo examinée montrant les abords ou la surface supérieure |
| Panorama archivé | 613 | Rapprochement spatial avec les photos conservées lors des contrôles antérieurs |
| Candidat géolocalisé | 637 | Sélection par position et orientation dans l’index Panoramax. Visibilité du détail à confirmer |
| Sans vue retenue | 457 | Aucune image retenue à proximité, champ de lien laissé vide |

Pour les candidats, la sélection tient compte de la distance à la tête, du déport par rapport à l’axe et de la direction de prise de vue sur les images non panoramiques. Le rayon courant est de 82 m. Quelques recherches complémentaires de contexte portent jusqu’à 108 m. Ces photographies restent hébergées par leurs fournisseurs. Les métadonnées de production et de licence sont reportées lorsqu’elles étaient disponibles dans les fiches consultées.

Sources cartographiques © contributeurs [OpenStreetMap](https://www.openstreetmap.org/copyright), IGN BD ORTHO® et profils existants de l’atlas. Photographies [Panoramax](https://panoramax.xyz/), dont atchisson, mw014, Sébastien Chopin, cquest, StephaneP, Ltrlg, geovelo et al-ign, selon les licences des fiches individuelles.

## Vérification

Depuis la racine du dépôt, exécuter `node tests/ouvrages.mjs` puis `node tests/rocade-ouvrages.mjs`. La variable facultative `AUDIT_OUVRAGES` accepte le chemin d’un fichier JSON pour exporter les mesures de géométrie seules. Les contrôles portent sur les raccords, les doublons, les quatre sections communes, la validité numérique des surfaces et la sélection du niveau haut ou bas à chaque entrée de tunnel. La seconde série utilise un terrain synthétique pour isoler les défauts de géométrie. Sur le maillage de promenade interpolé, aucun des 17 748 échantillons à 3 cm des deux parois n’a montré de terrain traversant la chaussée de la galerie. Le terrain de cet essai culmine 12 m au-dessus de la cote de chaque extrémité testée. Les observations dans l’application portent sur des cadrages ciblés et ne couvrent pas les 1 762 vues à l’écran.
