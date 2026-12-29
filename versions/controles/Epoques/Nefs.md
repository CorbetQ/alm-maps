# Nefs et abords · 4.5.0

Six nouvelles silhouettes sont rendues en survol et en promenade. Les huit états partagent l'emprise de chaque église. Les cinq tours déjà relevées restent indépendantes, avec une date de début distincte. À Saint-Sylvain, la lanterne est limitée à 1925 et aux états suivants. Le clocher de Béhuard fait partie de la nouvelle maquette.

## Origine et lecture des mesures

Les polygones de l'atlas donnent le plan des nefs. Les vues verticales, les liens vers l'inventaire patrimonial et les missions figurent dans [le carnet des bourgs](Bourgs1925.md). Les vues de rue ci-dessous ont été consultées pour les silhouettes. Les images de Clochers.org ne sont pas redistribuées. Les hauteurs, textures, positions des ouvertures masquées et détails décoratifs restent des estimations. Les photos récentes ne démontrent pas la permanence de chaque détail depuis 1900.

Le test `node tests/nefs_relevees.mjs` calcule le rapport entre aire commune et aire réunie des socles projetés et du contour actuel, sur une grille au pas de 25 cm. Un bon score en plan ne mesure ni les élévations ni la précision historique.

| Dossier | Édifice et identifiant | Sources figurées et restitution | Accord en plan |
| --- | --- | --- | --- |
| ALC-153 | Béhuard, 44193022 | Fiche embarquée `behuard`, cliché de la chapelle et notice PA00108973. Deux faîtages, flèche sur le petit pignon, assise de pierre indicative. | 93,3 % |
| ALC-155 | Bouchemaine, 44804215 | [Deux vues de juillet 2012](https://clochers.org/Fichiers_HTML/Accueil/Accueil_clochers/49/accueil_49035_1.htm). Le pignon transversal et le beffroi bardé se distinguent du pan de la nef. | 93,4 % |
| ALC-026 et ALC-173 | Mûrs-Érigné, 44620689 | [Deux vues de mars 2011](https://clochers.org/Fichiers_HTML/Accueil/Accueil_clochers/49/accueil_49223_1.htm). Chevet à pans, deux petits corps latéraux et croisée sous la tour. L'état du presbytère en 1900 reste à documenter. | 93,5 % |
| ALC-177 | Le Plessis-Grammoire, 44589495 | [Deux vues du 31 mai 2011](https://clochers.org/Fichiers_HTML/Accueil/Accueil_clochers/49/accueil_49241.htm). Bras saillants, fenêtres jumelées, rose du pignon et abside cintrée. | 90,9 % |
| ALC-198 | Saint-Sylvain-d'Anjou, 21319967 | [Vue de mai 2006](https://clochers.org/Fichiers_HTML/Accueil/Accueil_clochers/49/accueil_49323_-anc.htm). Transept et collatéral à deux niveaux, couverture de l'abside. | 95,6 % |
| ALC-205 | Soulaines-sur-Aubance, 44317516 | [Deux vues du 1er février 2018](https://clochers.org/Fichiers_HTML/Accueil/Accueil_clochers/49/accueil_49338.htm). Égout de toit continu, baies latérales, porte et fronton sous la tour. | 95,3 % |

## Limites des aménagements

Les mosaïques IGN utilisées sont centrées sur les mêmes témoins que `tests/sites_1925.json`. La comparaison des missions d'après-guerre avec les mosaïques récentes renseigne les emprises. Elle ne permet pas de dresser un inventaire de chaque arbre ou sépulture.

- **ALC-098 et ALC-207**. La clôture de Soulaire suit la limite oblique au sud et revient à l'est. La forme provient principalement du vol de 1965. Son report sur les autres dates à partir de 1925, le passage, l'allée et les rangées de sépultures sont indicatifs.
- **ALC-186**. Les parterres de Sainte-Gemmes ne sont ajoutés qu'aux états 2000 et 2010 à partir des vues de 2002 et 2008. L'âge des soutènements reste à établir.
- **ALC-198**. Le rectangle isolé correspond au petit objet bâti 44930068, de 20 m² et de 1,2 m de hauteur dans la donnée. Son usage et sa date de construction restent inconnus. La vue de 1965 place un rang boisé sur cet axe. La représentation masque le petit toit jusqu'en 1965 inclus. Les deux alignements du parvis figurent de 1950 à 2010.
- **ALC-209**. Le parvis méridional de Trélazé reçoit un sol et deux rangs boisés de 1950 à 2010. Les accès du début du siècle restent à instruire.

Les fiches de l'atlas AquaVita, Espace Anjou, L'Atoll, Valeo Vision, Action Logistics et moulin de Villevêque ont servi à relire les changements de matériaux ou de profil des dossiers ALC-075, 076, 081, 082, 097 et 099. Les bandes orange du mail, relevés des toits industriels et détails de la passerelle sont désormais des volumes de proximité. Les hauteurs du mail et des châssis, le nombre de panneaux, les supports et la section de la passerelle ne sont pas mesurés. Les contrôles de ces objets s'exécutent avec `node tests/edifices_releves.mjs`.
