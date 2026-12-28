# Le Mail · Angers Loire Carte 2.9.0

[Rapport PDF](../versions/2.9.0-Le-Mail.pdf) · [Comparer hors ligne](https://github.com/CorbetQ/alm-maps/releases/download/v2.9.0/Angers-Loire-Carte-2.9.0-Comparateur.html) · [Détail des 29 communes](communes.csv)

## Ce que l’on peut vérifier

1. **Angers, rue du Mail** — Le [relevé de dix panoramas](travees.md) donne 19 axes de baies au lieu de 26 pour huit pans sur sept emprises. L’arc au-dessus des ouvertures, la ferronnerie du côté pair et les boiseries du rez-de-chaussée permettent de distinguer les deux côtés de la rue. [Voir le cadrage](../../versions/controles/Mail/Angers-Arcades.jpg).
2. **Saint-Léger-de-Linières** — La rue du Lavoir passe derrière le clocher en projection. Le texte se décale sur une autre partie visible de l’axe. [Premier angle](../../versions/controles/Mail/Lavoir.jpg) · [Second angle](../../versions/controles/Mail/Rochettes.jpg).
3. **Les 29 communes** — Le comparateur présente une rue de chaque commune et deux survols. Son menu de photos renvoie aux sources sur Internet. Les prises de vue proposées pour la commune ne représentent pas nécessairement la rue affichée.

## Portée de la reprise

**1 882 emprises sur 165 383** disposent d’au moins une mesure de couleur liée à un mur ou à un bâtiment. Un relevé peut se limiter à une seule façade. Le reste est modélisé par analogie, conservé dans son modèle particulier ou encore simplifié.

- Les [50 modèles de façade](styles.md) bénéficient de menuiseries, baies, vitrines, appuis et stores retravaillés à partir de 182 vues de référence. Les 88 431 affectations d’origine sont conservées. Pour 3 073 autres bâtiments, la surface, la hauteur, le quartier, l’usage et l’existence d’un pan dégagé guident le choix. Ces affectations supplémentaires ne changent ni la classe cadastrale, ni le toit. [Styles 1 à 25](../../versions/controles/Mail/styles-01.png) · [Styles 26 à 50](../../versions/controles/Mail/styles-26.png)
- Les 61 381 emprises techniques ont des profils propres aux serres, annexes et halles, notamment pour les soubassements, meneaux et rideaux métalliques. Le solde de 12 498 emprises réunit les monuments, les petits volumes et les géométries dont la fonction ou la façade principale reste incertaine. Les nouvelles protections des murs mitoyens s’appliquent aussi aux volumes courants sans modèle de façade.
- Les [prélèvements ciblés](photos.md) couvrent 173 emprises sur 29 communes. En parallèle, 5 133 panoramas SD ont été analysés automatiquement. Les mesures concordantes sur 2 382 pans représentent 1 732 emprises dans 17 communes. Les deux ensembles se recoupent, le total publié déduplique les identifiants. Le registre de mesures ne garantit ni la visibilité de chaque mur dans le moteur ni la fidélité de tous ses détails.
- Les modules de façade et les couleurs sont embarqués. Les images de rue ne sont pas téléchargées au déplacement de la caméra. Les façades spécifiques, les photos déjà ajustées sur les monuments et les teintes explicites ont priorité. Les mesures n’inventent ni enseigne ni adresse.
- Sur les 47 vues 3D de contrôle, 90 noms sur 135 recouvraient du bâti avant correction, 0 sur 66 après. Les noms entièrement dégagés passent de 45 à 66. La carte masque les libellés qui ne trouvent pas de place. 14 vues ne montrent aucun nom de rue à cette échelle. [Protocole des noms de rues](libelles.md) · [Relevé des cadrages](libelles.csv).

## Lecture des fichiers

L’[inventaire par emprise](inventaire.csv.gz) contient 165 383 lignes de données et rejoint les autres registres sur l’identifiant BD TOPO. Les indices de pans commencent à zéro. Le champ « prise_ciblee » est un nombre de relevés. Les champs « panoramas_pans » et « travees_pans » listent respectivement les pans avec deux angles concordants et ceux pour lesquels les baies ont été comptées. Le filtre « releve_couleur = non » identifie les 163 501 emprises sans mesure individuelle dans cette campagne. Une réponse « oui » ne vaut pas validation photographique intégrale.

Dans le [bilan communal](communes.csv), les quatre catégories « kits », « complements », « techniques » et « autres » s’additionnent pour donner le total. La colonne « pans » dénombre les arêtes, « bi_vues » les emprises avec deux vues concordantes pour au moins une arête, « prises » les emprises à prélèvement ciblé et « observes » leur union. L’absence de couleur mesurée ne vaut pas absence d’un modèle 3D.

Les [prises automatiques](angles.csv.gz) identifient chaque panorama par son UUID, sa date, son auteur, son lien SD, sa licence et son empreinte SHA-256. Les [mesures par mur](mesures.csv.gz) relient la teinte médiane de chaque image et leur moyenne à l’emprise BD TOPO et au numéro de pan, compté à partir de zéro sur le premier anneau. Les taux expriment la proportion de pixels admissibles dans chaque zone testée. Les prises sont sous [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/) ou [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Les mesures dérivées des vues CC BY-SA 4.0 sont distribuées avec la même licence. Les crédits et les conditions propres aux photos des fiches sont dans le [registre des prises](prises.csv). Les originaux restent chez leurs diffuseurs.

Les positions proviennent de l’[index Panoramax](../rocade/photos.md). Sur 204 857 positions, le rapprochement a utilisé 92 010 vues à 360° sous Licence Ouverte et 35 473 vues à 360° sous CC BY-SA. Pour chaque mur de 3,20 m ou plus et chaque volume de 2,60 m ou plus, les caméras candidates sont à 5,2–26 m du milieu du mur et à moins de 44° de la normale. Trois rayons doivent être dégagés. La sélection privilégie les prises partagées par plusieurs murs et alterne les communes.

Le calcul suppose une caméra à 2,10 m et échantillonne une grille de 35 par 26 points entre 18 % et 82 % de la largeur. Les deux caméras doivent être séparées d’au moins 2,60 m. La moyenne des deux teintes est retenue si au moins 36 % des points de chaque vue passent les filtres et si l’écart maximal par composante ne dépasse pas 32 sur 255. La lumière est partiellement compensée, les teintes entrent à 47 % dans le mélange pour deux vues concordantes, à 31 % pour un prélèvement ciblé isolé. Arbres, véhicules, reflets, erreurs GPS et différences de date peuvent encore affecter les associations. Deux prises peuvent provenir du même passage.

## Reproduction et extension

Les tests hors ligne utilisent Node 24, Python et les données de l’atlas extraites. Le contrôle visuel s’exécute avec Chromium et Playwright. Le [protocole des libellés](libelles.md) utilise le code de placement de la version précédente.

```sh
node tests/menuiseries.mjs
node tests/mail.mjs
node tests/libelles-voirie.mjs
python versions/controles/Ardoisieres/promenade.py /tmp/vue-apres
python versions/controles/Ardoisieres/promenade.py /tmp/rotations --rotations
python outils/mail/verifier_comparateur.py docs/mail/comparer.html
```

Pour une nouvelle campagne, préparer le dossier des positions et des séquences selon [le protocole de collecte](../rocade/photos.md), puis lancer les commandes ci-dessous avec Pillow, NumPy, Shapely 2, SciPy et Requests. Utiliser un dossier vide pour un nouvel index. Les quantités sont des plafonds de prises, les erreurs HTTP peuvent réduire le nombre de vues effectivement traitées. Le compteur reprend sur les valeurs locales si l’index reste identique. Les résultats peuvent changer avec les sources. Contrôler les licences avant diffusion.

```sh
node outils/architecture/emprises.mjs | gzip -1 > /tmp/alm-emprises.gz
python outils/mail/associer.py "$D" /tmp/alm-emprises.gz /tmp/alm-mail
python outils/mail/associer.py "$D" /tmp/alm-emprises.gz /tmp/alm-mail/osm CC-BY-SA-4.0
python outils/mail/observer.py /tmp/alm-mail 4500
python outils/mail/observer.py /tmp/alm-mail/osm 650
python outils/mail/mesures.py /tmp/alm-mail
node tests/mail.mjs --export
```

Pour comparer deux révisions, placer les 29 fichiers « code INSEE-jour.jpg » du script de promenade et les deux captures « place.png » et « clocher.png » dans deux sous-dossiers « avant » et « apres ». Utiliser ensuite `python outils/mail/comparer.py DOSSIER --sortie docs/mail/comparer.html`. Les prises de contrôle proviennent du moteur, avec un ciel de contrôle pour la promenade.

Les deux vues d’église se produisent par la commande `python tests/ardoisieres.py DOSSIER --lavoir`. Pour le rapport, installer ReportLab et les quatre graisses de la police Open Sans de Debian. Lancer `python outils/mail/rapport.py DOSSIER` depuis la racine du dépôt.

## Chargement des façades

Les [232 contrôles](rotations.csv) font tourner la caméra dans quatre directions, en portrait et en paysage, aux 29 positions de promenade. Sur 19 995 demandes de textures, 911 surfaces éloignées ont conservé la texture de base. Aucune façade à moins de 18 m n’a dû s’en contenter dans cette série. Ces mesures renseignent sur la qualité des textures affichées. Elles ne mesurent ni la fréquence d’images ni la fidélité au bâtiment réel.
