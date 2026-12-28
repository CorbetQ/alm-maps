# Anjou · Recherche locale en français

Dans **Explorer → Demander à Anjou**, saisissez une question ou choisissez un exemple. Le point de départ est la dernière position reçue depuis 15 secondes au plus avec une précision annoncée de 80 m au plus. À défaut, Anjou prend le centre de la carte. Le repère et l’heure de Paris apparaissent au-dessus de la réponse.

Les questions sont interprétées sur le téléphone. La dernière reste en mémoire pendant la session pour retrouver la recherche après consultation d’une fiche. Le moteur reconnaît des formulations françaises, des lieux et des durées. Il ignore la casse, les accents et les variantes d’apostrophes. Une demande qu’il ne reconnaît pas est transmise à l’annuaire local. Les réponses proviennent des données embarquées. Les écrans de suivi, de crues et d’agenda peuvent utiliser Internet quand on les ouvre.

## Exemples vérifiés

Le [test](../tests/AnjouTest.kt) fixe le départ à la gare d’Angers Saint-Laud le lundi 11 janvier 2027 à 12 h 10. Les temps sont des estimations pour le profil habituel à pied.

| Question | Réponse du moteur |
|---|---|
| Restaurant ouvert à 10 min à pied | La Croissanterie et Bouillon Saint-Laud figurent parmi les résultats dont les horaires annoncés couvrent le départ et l’arrivée. |
| Quel tram vers l’IceParc ? | Tram A à l’arrêt Les Gares vers Avrillé-Ardenne. Descente à Berges de Maine après six arrêts, puis environ deux minutes à pied. Horaire GTFS théorique. |
| Parking près de la gare | Parking Saint-Laud 1, 146 m sur le réseau piéton. Les places libres sont inconnues. |
| Circuit patrimoine de 2 h | Sept étapes et retour en 1 h 56, dont environ 46 min de marche et d’accès et 70 min de pauses. Parmi les étapes figurent la collégiale Saint-Martin, la maison d’Adam et la cathédrale Saint-Maurice. |
| Angers en 1975, travaux, crue | Ouverture proposée du comparateur historique, de l’agenda ou de l’écran des crues. Aucune disponibilité d’image à une année précise n’est présumée. |

## Règles et limites

- **Horaires**. Anjou retient les plages hebdomadaires simples, les services fractionnés, le passage de minuit et les ouvertures permanentes. En cas de jour férié national, d’exception saisonnière non interprétable ou d’horaire ambigu, la fiche est écartée des résultats demandés ouverts. Les fermetures non déclarées et la disponibilité des cuisines restent à confirmer.
- **Marche**. La sélection examine jusqu’à 22 candidats proches et en classe jusqu’à cinq par durée réelle de parcours calculée. Les accès entre le lieu et son point de rattachement sont estimés à part. Un écart supérieur à 60 m à une extrémité exclut cette proposition. Les [préférences de marche](lac-mobilite.md) s’appliquent aux suggestions.
- **Tram**. Le calcul filtre les courses aux lignes de tramway. La station la plus proche est indiquée séparément de la solution voyageur. Les horaires hors période restent explicitement marqués comme exemples. Les marches de correspondance suivent les hypothèses du calculateur Irigo. L’accessibilité des véhicules et des quais n’est pas garantie.
- **Circuit**. Le budget accepté va de 15 minutes à six heures. L’algorithme propose au plus huit étapes, contrôle le chemin piéton et le retour après chaque ajout, puis réserve cinq minutes par pause pour une boucle de moins de 45 minutes ou dix minutes au-delà. Il s’agit d’une découverte extérieure. Le tracé complet sert d’aperçu. Chaque étape peut faire l’objet d’un guidage séparé.

Exécuter `bash tests/Anjou.sh` depuis la racine pour contrôler les intentions, les horaires, le classement, le tram et la fermeture de la boucle sur les données de l’application.
