import {color} from './formes.js'
import {couronnement,pignon,pignerolle,remparts,galerie,plessis} from './patrimoine.js'
// Angers • décors de proximité ancrés sur les pans de la BD TOPO
const sites=[{"id":"chateau-angers","name":"Château d’Angers","type":"enceinte","bid":44273381,"w":19,"h":23.7,"pos":[-283.9,36.0],"nv":[0.58,0.815]},{"id":"beaux-arts","name":"Musée des Beaux-Arts","type":"musee","bid":44277779,"w":19.1,"h":16.6,"pos":[9.49,93.19],"nv":[-0.7408,0.6717]},{"id":"cathedrale","name":"Cathédrale Saint-Maurice","type":"cathedrale","bid":44278282,"w":25.46,"h":50.0,"pos":[-25.76,-96.11],"nv":[-0.7193,-0.6947]},{"id":"hotel-ville","name":"Hôtel de ville d’Angers","type":"mairie","bid":44278312,"w":40.29,"h":17.1,"pos":[513.27,-121.15],"nv":[0.8007,0.599]},{"id":"pignerolle","name":"Château de Pignerolle","type":"parc","bid":44651248,"w":25.58,"h":14.3,"pos":[6111.56,19.95],"nv":[-0.9232,0.3843]},{"id":"galerie-david","name":"Galerie David d’Angers","type":"abbaye","bid":44277764,"w":11.07,"h":12.0,"pos":[-38.02,109.78],"nv":[0.8471,0.5314]},{"id":"plessis-mace","name":"Château du Plessis-Macé","type":"manoir","bid":44142525,"w":39.15,"h":10.6,"pos":[-9103.72,-8358.75],"nv":[0.8864,0.4628],"tours":[[-9052.7,-8352.8,4.5,12],[-9063.5,-8256.9,5.4,15]]},{"id":"maison-adam","name":"Maison d’Adam","type":"colombages","bid":44276554,"w":8.38,"h":14.6,"pos":[66.72,-35.19],"nv":[-0.5476,0.8368]},{"id":"grand-theatre","name":"Grand Théâtre","type":"opera","bid":44276833,"w":32.24,"h":25.7,"pos":[211.24,-109.42],"nv":[0.6782,-0.7349]},{"id":"saint-jean","name":"Musée Jean-Lurçat","type":"abbaye","bid":44279843,"w":26.8,"h":15.3,"pos":[-176.55,-893.53],"nv":[0.965,0.2622]},{"id":"saint-martin","name":"Collégiale Saint-Martin","type":"eglise","bid":44276671,"w":3.12,"h":15.4,"pos":[239.81,112.57],"nv":[0.7085,-0.7057]},{"id":"quai","name":"Le Quai","type":"theatre","bid":44275581,"w":51.51,"h":15.8,"pos":[-755.34,-320.64],"nv":[-0.4989,-0.8667]},{"id":"verdun","name":"Pont de Verdun","type":"pont","width":5.91,"pos":[-255.52,-359.38],"axis":314.1},{"id":"jean-bouin","name":"Stade Raymond-Kopa","type":"stade","bid":19576128,"w":40.94,"h":22.1,"pos":[1811.4,982.98],"nv":[0.3948,-0.9188]},{"id":"iceparc","name":"Angers IceParc","type":"glace","bid":17961197,"w":72.63,"h":18.3,"pos":[426.41,-1074.76],"nv":[-0.5352,0.8448]},{"id":"prefecture","name":"Préfecture de Maine-et-Loire","type":"mairie","bid":11237943,"w":34.66,"h":16.8,"pos":[129.64,146.64],"nv":[0.5497,-0.8354]},{"id":"palais-justice","name":"Palais de justice","type":"justice","bid":44287195,"w":18.02,"h":13.9,"pos":[842.6,-96.07],"nv":[-0.8939,-0.4482]},{"id":"museum","name":"Muséum des sciences naturelles","type":"musee","bid":44279366,"w":3.1,"h":13.0,"pos":[645.97,-389.09],"nv":[-0.2146,0.9767]},{"id":"pince","name":"Musée Pincé","type":"renaissance","bid":44277444,"w":8.05,"h":15.8,"pos":[228.4,-225.15],"nv":[0.7555,-0.6551]},{"id":"plessis-bourre","name":"Château du Plessis-Bourré","type":"manoir","bid":44395273,"w":40.88,"h":10.7,"pos":[802.9,-14619.8],"nv":[0.0312,-0.9995],"tours":[[773,-14621,5.9,13.3],[831,-14622,5.4,14],[823,-14556,6.8,16],[772,-14559,4.8,13.2]]},{"id":"chateau-pleines","name":"Château des Ponts-de-Cé","type":"manoir","bid":44406889,"w":11.63,"h":13.8,"pos":[2213.06,4982.36],"nv":[0.5663,-0.8242]},{"id":"ardoise","name":"Musée de l’Ardoise","type":"ardoise","bid":44641568,"w":10.61,"h":3.2,"pos":[4950.95,2578.02],"nv":[-0.6764,0.7366]},{"id":"arena","name":"Arena Loire","type":"hall","bid":4169699,"w":23.61,"h":6.6,"pos":[5875.87,3037.8],"nv":[0.0153,-0.9999]},{"id":"behuard","name":"Notre-Dame de Béhuard","type":"eglise","bid":44193022,"w":9.98,"h":9.8,"pos":[-6653.72,10031.25],"nv":[0.6265,-0.7794]},{"id":"savennieres","name":"Église de Savennières","type":"eglise","bid":44192768,"w":9.0,"h":10.7,"pos":[-7668.01,9694.44],"nv":[-0.0203,0.9998]},{"id":"villeveque","name":"Château de Villevêque","type":"manoir","bid":44599366,"w":20.08,"h":12.4,"pos":[9680.78,-10155.73],"nv":[0.9988,-0.0482]},{"id":"chateau-molle","name":"Château de la Thibaudière","type":"manoir","bid":21319457,"w":19.2,"h":16.4,"pos":[-6198.22,-8090.89],"nv":[0.9228,0.3853]},{"id":"musee-genie","name":"Musée du Génie","type":"musee","bid":44268637,"w":12.65,"h":10.0,"pos":[-736.19,1416.64],"nv":[0.8849,0.4658]},{"id":"ronceray","name":"Abbaye du Ronceray","type":"abbaye","bid":44274105,"w":2.97,"h":17.4,"pos":[-494.54,-621.06],"nv":[0.6397,-0.7686]},{"id":"trinite","name":"Église de la Trinité","type":"eglise","bid":44274111,"w":5.22,"h":22.6,"pos":[-451.09,-542.23],"nv":[-0.5581,0.8298]},{"id":"chateau-monceaux","name":"Château de Montriou","type":"manoir","bid":44381994,"w":17.84,"h":11.0,"pos":[-2978.71,-15865.97],"nv":[-0.3749,-0.9271]},{"id":"congres","name":"Centre de congrès Jean-Monnier","type":"congres","bid":44279837,"w":26.53,"h":15.9,"pos":[699.34,-467.94],"nv":[-0.5446,0.8387]},{"id":"expositions","name":"Parc des expositions","type":"hall","bid":44930534,"w":11.72,"h":10.6,"pos":[4370.89,-3112.25],"nv":[-0.6067,0.7949]},{"id":"chateau-ecouflant","name":"Chapelle du château de Beuzon","type":"eglise","bid":44934133,"w":12.85,"h":6.4,"pos":[3333.44,-4013.04],"nv":[-0.3169,0.9485]},{"id":"moulin-garde","name":"Moulin de la Garde","type":"moulin","pos":[-2160.07,-4390.7],"axis":239.3},{"id":"briollay","name":"Salle seigneuriale de Briollay","type":"musee","bid":44385887,"w":8.86,"h":5.6,"pos":[3411.99,-10489.02],"nv":[-0.682,0.7314]},{"id":"mairie-49271","name":"Mairie de Saint-Clément-de-la-Place","type":"mairie","bid":44140263,"w":13.28,"h":10.7,"pos":[-14283.07,-6170.6],"nv":[0.3322,-0.9432]},{"id":"mairie-49055","name":"Mairie de Cantenay-Épinard","type":"mairie","bid":44604294,"w":11.62,"h":5.4,"pos":[-1045.44,-6899.95],"nv":[-0.9151,0.4031]},{"id":"mairie-49326","name":"Mairie de Sarrigné","type":"mairie","bid":44187276,"w":10.46,"h":4.7,"pos":[12926.44,-3559.17],"nv":[0.9929,-0.1189]},{"id":"mairie-49306","name":"Mairie de Saint-Martin-du-Fouilloux","type":"mairie","bid":44498285,"w":26.22,"h":5.2,"pos":[-11205.08,4272.49],"nv":[0.4043,-0.9146]},{"id":"mairie-49294","name":"Mairie de Saint-Lambert-la-Potherie","type":"mairie","bid":44507124,"w":7.18,"h":5.7,"pos":[-9279.86,-1382.61],"nv":[0.4058,0.914]},{"id":"mairie-49338","name":"Mairie de Soulaines-sur-Aubance","type":"mairie","bid":21323915,"w":19.0,"h":7.2,"pos":[2423.28,11778.46],"nv":[-0.9988,0.0497]},{"id":"mairie-49307","name":"Hôtel de ville de Loire-Authion","type":"mairie","bid":44612148,"w":13.51,"h":10.8,"pos":[17787.96,6812.68],"nv":[-0.2634,0.9647]},{"id":"chateau-motte","name":"Château à motte de la Haie-Joulain","type":"motte","pos":[7075.44,-5458.7],"axis":20},{"id":"chateau-bois","name":"Château du Bois","type":"manoir","bid":44387592,"w":34.1,"h":9.2,"pos":[362.2,-12020.45],"nv":[0.0788,-0.9969]},{"id":"berthiere","name":"Château de la Berthière","type":"manoir","bid":44592132,"w":12.47,"h":5.7,"pos":[9688.72,-5053.81],"nv":[-0.1663,0.9861]},{"id":"petit-anjou","name":"Musée du Petit Anjou","type":"museeRail","bid":44502404,"w":12.89,"h":5.0,"pos":[-7694.74,1574.7],"nv":[0.2588,-0.9659]},{"id":"roche-murs","name":"La Roche de Mûrs","type":"monument","pos":[812.9,7400.27],"axis":0},{"id":"moulin-villeveque","name":"L’Engrenage, moulin de Villevêque","type":"eau","bid":44599215,"w":15.86,"h":8.8,"pos":[9946.16,-10326.13],"nv":[0.9988,-0.0495]},{"id":"aquavita","name":"AquaVita","type":"piscine","bid":3786220,"w":89.6,"h":13.8,"pos":[-898.44,-2628.7],"nv":[1.0,-0.0049]},{"id":"confluences","name":"Pont Confluences","type":"arc","pos":[216.27,-1151.16],"axis":111.4},{"id":"ralliement","name":"Place du Ralliement","type":"place","pos":[238,-134],"axis":225},{"id":"dolmen","name":"Dolmen de la Pierre Césée","type":"dolmen","pos":[12102.39,-11032.41],"axis":74},{"id":"saint-mathurin","name":"Église Saint-Mathurin","type":"eglise","bid":44611992,"w":13.08,"h":14.6,"pos":[17669.97,6735.41],"nv":[-0.4131,0.9107]},{"id":"ponts-ce","name":"Église Saint-Aubin","type":"eglise","bid":44408192,"w":8.49,"h":12.2,"pos":[2075.37,4484.49],"nv":[-0.0918,-0.9958]},{"id":"ponts-dumnacus","name":"Pont Dumnacus","type":"pont","width":6.3,"pos":[2365.04,5434.42],"axis":177.3},{"id":"chateau-bouvet","name":"Château de la Romanerie","type":"manoir","bid":44648224,"w":20.1,"h":4.9,"pos":[3566.68,-1541.33],"nv":[0.48,-0.8772]},{"id":"la-baumette","name":"Couvent de la Baumette","type":"abbaye","bid":44256584,"w":14.31,"h":13.9,"pos":[-2445.24,2163.9],"nv":[-0.4856,0.8742]},{"id":"grenier","name":"Greniers Saint-Jean","type":"abbaye","bid":44278626,"w":21.51,"h":12.3,"pos":[-295.21,-883.3],"nv":[0.9055,0.4244]},{"id":"loire-odyssee","name":"Loire Odyssée","type":"musee","bid":44612240,"w":11.39,"h":10.6,"pos":[17550.48,6710.7],"nv":[-0.4281,0.9037]},{"id":"chateau-perriere","name":"Château de la Perrière","type":"manoir","bid":44958427,"w":20.94,"h":8.2,"pos":[-1871.89,-4360.04],"nv":[0.4903,0.8715]},{"id":"ecluse-belfroy","name":"Écluse de Montreuil-Belfroy","type":"ecluse","pos":[-3000.27,-7115.42],"axis":5},{"id":"theatre-dames","name":"Théâtre des Dames","type":"musee","bid":44407211,"w":15.82,"h":9.0,"pos":[2168.07,5162.32],"nv":[0.1268,0.9919]},{"id":"ecuries","name":"Anciennes Écuries des Ardoisières","type":"musee","bid":44649063,"w":19.63,"h":4.8,"pos":[6033.26,2827.73],"nv":[0.9342,-0.3567]},{"id":"saint-blaise","name":"Église Saint-Blaise de Corné","type":"eglise","bid":44184931,"w":5.68,"h":11.3,"pos":[15345.15,-137.99],"nv":[0.4384,-0.8988]},{"id":"mairie-49241","name":"Mairie du Plessis-Grammoire","type":"mairie","bid":44589630,"w":13.75,"h":11.1,"pos":[9228.33,-3449.51],"nv":[0.555,-0.8319]},{"id":"mairie-49329","name":"Mairie de Savennières","type":"mairie","bid":44192948,"w":10.77,"h":9.4,"pos":[-7675.72,9672.32],"nv":[0.0371,0.9993]},{"id":"mairie-49028","name":"Mairie de Béhuard","type":"mairie","bid":44191766,"w":10.86,"h":4.1,"pos":[-6690.08,10105.59],"nv":[0.6709,0.7416]},{"id":"mairie-49339","name":"Mairie de Soulaire-et-Bourg","type":"mairie","bid":44387669,"w":10.91,"h":8.9,"pos":[339.64,-12102.15],"nv":[0.0635,0.998]},{"id":"mairie-49323","name":"Mairie de Verrières-en-Anjou","type":"mairie","bid":44931055,"w":33.69,"h":6.0,"pos":[6327.34,-5571.2],"nv":[0.9257,0.3783]},{"id":"mairie-49267","name":"Mairie de Saint-Barthélemy-d'Anjou","type":"mairie","bid":44646029,"w":11.41,"h":6.7,"pos":[4440.06,157.63],"nv":[0.9239,-0.3827]},{"id":"mairie-49020","name":"Mairie de Beaucouzé","type":"mairie","bid":44503138,"w":34.83,"h":6.9,"pos":[-5756.17,-461.41],"nv":[0.4924,0.8704]},{"id":"mairie-49246","name":"Mairie des Ponts-de-Cé","type":"mairie","bid":44406989,"w":13.18,"h":10.8,"pos":[2272.66,5045.18],"nv":[-0.9007,0.4343]},{"id":"mairie-49129","name":"Mairie d’Écouflant","type":"mairie","bid":44928341,"w":11.1,"h":4.1,"pos":[1870.41,-6493.27],"nv":[0.0628,0.998]},{"id":"mairie-49223","name":"Mairie de Mûrs-Erigné","type":"mairie","bid":44620846,"w":13.97,"h":7.1,"pos":[1353.38,7930.68],"nv":[-0.9889,-0.1488]},{"id":"mairie-49353","name":"Mairie de Trélazé","type":"mairie","bid":44649484,"w":33.02,"h":7.2,"pos":[6622.88,2665.02],"nv":[-0.9998,-0.0198]},{"id":"mairie-49135","name":"Mairie de Feneu","type":"mairie","bid":44376204,"w":7.54,"h":9.5,"pos":[-2933.01,-11238.7],"nv":[0.8133,-0.5819]},{"id":"mairie-49377","name":"Mairie de Rives-du-Loir-en-Anjou","type":"mairie","bid":44598974,"w":7.73,"h":8.0,"pos":[9931.8,-10154.3],"nv":[0.2439,-0.9698]},{"id":"mairie-49048","name":"Mairie de Briollay","type":"mairie","bid":44384268,"w":6.66,"h":8.6,"pos":[3545.88,-10435.61],"nv":[0.7716,-0.6361]},{"id":"mairie-49278","name":"Mairie de Sainte-Gemmes-sur-Loire","type":"mairie","bid":44800316,"w":10.73,"h":4.1,"pos":[-131.07,5220.32],"nv":[-0.1703,0.9854]},{"id":"mairie-49035","name":"Mairie de Bouchemaine","type":"mairie","bid":44804223,"w":14.49,"h":8.2,"pos":[-4096.59,5336.05],"nv":[-0.101,-0.9949]},{"id":"mairie-49200","name":"Mairie de Longuenée-en-Anjou","type":"mairie","bid":44144623,"w":9.27,"h":4.3,"pos":[-8777.34,-10065.59],"nv":[-0.4639,-0.8859]},{"id":"mairie-49214","name":"Mairie de Montreuil-Juigné","type":"mairie","bid":44602098,"w":13.81,"h":8.9,"pos":[-4111.86,-6698.03],"nv":[0.0821,0.9966]},{"id":"mairie-49298","name":"Mairie de Saint-Léger-de-Linières","type":"mairie","bid":44499820,"w":12.56,"h":4.0,"pos":[-11598.53,1207.38],"nv":[0.4285,-0.9036]},{"id":"mairie-49130","name":"Mairie d’Écuillé","type":"mairie","bid":44394040,"w":12.29,"h":6.5,"pos":[-507.37,-16215.19],"nv":[0.2838,-0.9589]},{"id":"mairie-49015","name":"Mairie d’Avrillé","type":"mairie","bid":44959429,"w":12.89,"h":8.7,"pos":[-2677.97,-3936.94],"nv":[-0.7469,-0.6649]},{"id":"administration-n511110148","name":"Mairie déléguée de Corné","type":"mairie","bid":44184597,"w":28.71,"h":6.9,"pos":[15423.4,-55.22],"nv":[-0.9999,-0.0169]},{"id":"sante-n762703217","name":"Clinique Saint-Didier","type":"clinique","bid":21320598,"w":10.69,"h":12.2,"pos":[-2480.17,-1679.95],"nv":[0.4376,-0.8992]},{"id":"campus-n1038274604","name":"Faculté de Tourisme, Culture et Hospitalité","type":"campus","bid":44279820,"w":33.29,"h":16.4,"pos":[364.8,-994.63],"nv":[0.5314,-0.8471]},{"id":"campus-n1339485090","name":"Faculté de droit, économie et gestion","type":"campus","bid":44279820,"w":33.29,"h":16.4,"pos":[364.8,-994.63],"nv":[0.5314,-0.8471]},{"id":"administration-n1739222945","name":"Mairie déléguée de Soucelles","type":"mairie","bid":44239775,"w":16.45,"h":8.7,"pos":[10230.43,-10916.49],"nv":[0.3689,-0.9295]},{"id":"administration-n2263191454","name":"Mairie déléguée - La Daguenière","type":"mairie","bid":44788838,"w":4.19,"h":10.0,"pos":[9016.25,5621.95],"nv":[0.0196,0.9998]},{"id":"administration-n5501558242","name":"Relais Mairie Monplaisir / Deux-Croix / Banchais","type":"mairie","bid":10084616,"w":11.29,"h":4.5,"pos":[2080.52,-1843.21],"nv":[0.0625,0.998]},{"id":"sante-n7798140617","name":"Clinique Saint-Léonard","type":"clinique","bid":44648699,"w":30.9,"h":8.8,"pos":[3141.98,1592.56],"nv":[-0.9516,-0.3072]},{"id":"sante-n7798140618","name":"Clinique Saint-Joseph","type":"clinique","bid":44648699,"w":32.85,"h":8.8,"pos":[3106.91,1573.92],"nv":[0.8135,0.5816]},{"id":"campus-n10789654443","name":"INSPÉ d'Angers","type":"campus","bid":44275077,"w":51.54,"h":11.8,"pos":[-918.61,-997.72],"nv":[0.7198,-0.6941]},{"id":"administration-n11174813901","name":"Mairie déléguée de La Bohalle","type":"mairie","bid":44610416,"w":26.03,"h":10.9,"pos":[12369.97,5500.46],"nv":[0.9985,-0.0543]},{"id":"administration-n12630364759","name":"Relais Mairie Belle-Beille / Lac-de-Maine","type":"mairie","bid":20993203,"w":9.99,"h":8.9,"pos":[-3254.25,-695.17],"nv":[0.9484,0.3172]},{"id":"administration-n13435234213","name":"Relais-mairie La Roseraie / Les Justices","type":"mairie","bid":44262990,"w":27.49,"h":6.7,"pos":[-598.43,2694.51],"nv":[0.5794,-0.815]},{"id":"administration-n13435261768","name":"Relais-Mairie Les Hauts de Saint-Aubin / Doutre / Saint-Jacques / Nazareth","type":"mairie","bid":19827029,"w":11.29,"h":19.7,"pos":[-386.0,-2455.12],"nv":[0.0882,-0.9961]},{"id":"campus-w49602097","name":"UFR Sciences","type":"campus","bid":44293976,"w":32.11,"h":6.0,"pos":[-3397.61,-1236.99],"nv":[0.3159,-0.9488]},{"id":"campus-w49602114","name":"Institut Universitaire de Technologie d'Angers Cholet","type":"campus","bid":44293930,"w":52.72,"h":4.4,"pos":[-3551.52,-1262.81],"nv":[-0.3182,0.948]},{"id":"administration-w99996238","name":"Mairie déléguée de Saint-Mathurin-sur-Loire","type":"mairie","bid":44612061,"w":12.33,"h":13.4,"pos":[17602.15,6719.89],"nv":[0.3836,-0.9235]},{"id":"administration-w149801930","name":"Mairie déléguée de la Meignanne","type":"mairie","bid":44142002,"w":19.96,"h":7.2,"pos":[-8626.87,-5468.46],"nv":[0.0339,-0.9994]},{"id":"administration-w154305819","name":"Mairie déléguée de Saint-Jean-de-Linières","type":"mairie","bid":44502149,"w":9.49,"h":4.4,"pos":[-7798.13,1345.23],"nv":[0.3918,0.9201]},{"id":"administration-w171069280","name":"Mairie déléguée d'Andard","type":"mairie","bid":44181960,"w":5.94,"h":10.8,"pos":[11784.61,1482.95],"nv":[0.2613,0.9653]},{"id":"administration-w192977824","name":"Mairie déléguée de Pruillé","type":"mairie","bid":44145511,"w":21.05,"h":3.7,"pos":[-8164.61,-11915.25],"nv":[-0.2457,-0.9693]},{"id":"administration-w202414292","name":"Mairie déléguée de Brain-sur-l'Authion","type":"mairie","bid":44180240,"w":5.13,"h":10.5,"pos":[10779.79,2723.5],"nv":[0.9681,0.2505]},{"id":"campus-w216168362","name":"UFR de santé - département pharmacie","type":"campus","bid":44278573,"w":12.57,"h":12.8,"pos":[-326.92,-1117.98],"nv":[-0.3647,0.9311]},{"id":"campus-w216172012","name":"UFR Santé - Département Médecine","type":"campus","bid":44297539,"w":15.47,"h":10.9,"pos":[358.34,-2041.77],"nv":[0.9451,-0.3269]},{"id":"administration-w235180324","name":"Mairie déléguée de Bauné","type":"mairie","bid":44187948,"w":9.89,"h":3.7,"pos":[17788.41,-3145.27],"nv":[-0.9976,-0.0695]},{"id":"administration-w237710701","name":"Mairie déléguée de Pellouailles-les-Vignes","type":"mairie","bid":44593406,"w":13.32,"h":7.5,"pos":[8718.09,-5784.48],"nv":[-0.0166,0.9999]},{"id":"campus-w261660562","name":"UFR Lettres, Langues et Sciences Humaines","type":"campus","bid":44259165,"w":17.78,"h":8.8,"pos":[-3624.68,-1114.28],"nv":[0.3177,-0.9482]},{"id":"sante-w388657695","name":"Centre de Santé Mentale Angevin (CESAME)","type":"clinique","bid":44800628,"w":54.81,"h":6.1,"pos":[-700.52,5418.88],"nv":[-0.069,-0.9976]},{"id":"sante-w527953551","name":"Soins de Suite et de Réadaptation Les Claveries","type":"clinique","bid":44648422,"w":29.26,"h":13.9,"pos":[3847.98,-1935.79],"nv":[0.888,0.4598]},{"id":"sante-w553211645","name":"Institut de Cancérologie de l'Ouest","type":"clinique","bid":12258814,"w":40.26,"h":23.8,"pos":[-48.24,-1559.44],"nv":[-0.6234,-0.7819]},{"id":"sante-w564131781","name":"Clinique de l'Anjou","type":"clinique","bid":44265348,"w":20.01,"h":15.4,"pos":[1148.05,2795.54],"nv":[-0.7367,-0.6762]},{"id":"campus-r14630720","name":"Institut de Formation en Éducation Physique et en Sport","type":"campus","bid":44409521,"w":19.43,"h":4.9,"pos":[2302.49,3045.58],"nv":[-0.786,-0.6182]},{"id":"sante-w1414716663","name":"Centre de réadaptation spécialisée Les Capucins","type":"clinique","bid":44297818,"w":36.47,"h":11.6,"pos":[-103.63,-1850.58],"nv":[0.5709,-0.821]},{"id":"campus-w1561096044","name":"Faculté de Lettres, Langues et Sciences Humaines","type":"campus","bid":44259278,"w":11.63,"h":11.3,"pos":[-3577.5,-1043.6],"nv":[0.1966,-0.9805]},{"id":"campus-w129112154","name":"École Supérieure d'Agricultures","type":"campus","bid":44280715,"w":12.95,"h":11.3,"pos":[834.73,1205.41],"nv":[-0.7428,-0.6695]},{"id":"campus-w182148194","name":"ESEO","type":"campus","bid":3742100,"w":57.29,"h":23.6,"pos":[308.75,-2622.05],"nv":[-0.5424,-0.8401]},{"id":"campus-w684256951","name":"ESSCA · École de management","type":"campus","bid":44259337,"w":40.86,"h":7.6,"pos":[-3417.44,-681.23],"nv":[0.9477,0.3192]},{"id":"campus-r13131197","name":"Université Catholique de l'Ouest - Campus d'Angers","type":"campus","bid":44272682,"w":65.01,"h":23.7,"pos":[646.48,827.47],"nv":[0.7606,-0.6492]},{"id":"campus-w989692758","name":"Arts et Métiers - Centre d'Angers","type":"campus","bid":44274227,"w":43.66,"h":7.8,"pos":[-295.56,-623.05],"nv":[0.8637,0.504]}],murs=new Map(sites.filter(q=>q.bid).map(q=>[q.bid,q]))
const sable=0xefdcb8,blanc=0xfff0d4,bronze=0xb88b52,ardoise=0x354558,fonte=0x253f4c,bleu=0x256082
export const lieuModele=id=>murs.has(id)||remparts.has(id)||id===44278569
const mod=q=>['clinique','campus','hall','congres','stade','glace','theatre','piscine'].includes(q.type)||q.name.startsWith('Relais')
const sacre=q=>['eglise','abbaye','cathedrale'].includes(q.type)
const titre=q=>q.bid===44279820?'CAMPUS SAINT-SERGE':({'iceparc':'ANGERS   ICEPARC','jean-bouin':'STADE RAYMOND KOPA',congres:'CENTRE DE CONGRÈS',quai:'LE QUAI',prefecture:'PRÉFECTURE',arena:'ARENA LOIRE',expositions:'PARC DES EXPOSITIONS','hotel-ville':'HÔTEL DE VILLE','palais-justice':'PALAIS DE JUSTICE'}[q.id]||(q.type==='mairie'?(q.name.startsWith('Relais')?'RELAIS MAIRIE':q.name.includes('déléguée')?'MAIRIE DÉLÉGUÉE':'MAIRIE'):q.name.replace('Musée de la ','Musée ').toUpperCase()))
// Les pignons très courts reçoivent le même enduit, sans baies tronquées.
function surface(c,w,h,q,n,et){
 const glass=mod(q),chap=sacre(q),stone=q.type==='manoir'||q.type==='renaissance',bureau=q.type==='mairie'
 const R=(x,y,W,H,t)=>{c.fillStyle=t;c.fillRect(x,y,W,H)}
 const wall=chap?'#d8c6a5':stone?'#e7d4b8':glass?'#c3d0cb':q.id==='ardoise'?'#998a7e':['#e6d3b9','#ecd6b6','#dfccb3','#e5dcce'][q.bid%4]
 const band=glass?'#345365':'#b09a80',trim=glass?'#eeeadd':'#fff0d4'
 R(0,0,w,h,wall)
 if(!glass)for(let y=1;y<h;y+=12){
  R(0,y,w,1,'#65544727')
  for(let x=(y%24);x<w;x+=28)R(x,y,1,12,'#65544723')
 }
 const W=w/n,H=h/et
 for(let j=0;j<et;j++){
  const y=j*H
  R(0,y,w,H*.08,band);R(0,y+1,w,H*.04,trim)
  for(let i=0;i<n;i++){
   const L=glass?.82:chap?.49:stone?.44:.51,x=W*(i+.5),B=W*L,T=y+H*(chap?.15:glass?.13:.18),U=H*(chap?.68:glass?.7:.61),a=x-B/2
   const frame=(m,col)=>{
    c.beginPath();c.moveTo(a-m,T+U+m)
    if(chap){c.lineTo(a-m,T+U*.35);c.quadraticCurveTo(a-m,T+U*.12,x,T-m);c.quadraticCurveTo(x+B/2+m,T+U*.12,x+B/2+m,T+U*.35)}
    else{c.lineTo(a-m,T-m);c.lineTo(a+B+m,T-m)}
    c.lineTo(a+B+m,T+U+m);c.closePath();c.fillStyle=col;c.fill()
   }
   frame(5,band);frame(3,trim);frame(0,glass?'#305369':chap?'#304355':'#405667')
   R(a+1,T+(chap?.36:.04)*U,B*.94,U*(chap?.31:.37),glass?'#709aac':'#587583')
   R(x-1,T+(chap?.04:0)*U,2,U*.97,trim)
   R(a,T+U*.44,B,2,trim)
   if(!glass){R(a-5,T+U+4,B+10,3,band);R(a-6,T+U+2,B+12,3,trim)}
   if(chap){
    c.strokeStyle='#c9b698';c.lineWidth=2;c.beginPath();c.arc(x,T+U*.235,Math.min(B*.22,U*.094),0,Math.PI*2);c.stroke()
    for(let k=1;k<5;k++)R(a,T+U*(.4+k*.114),B,1,'#c59e76')
   }else if(glass){
    R(a+B*.14,T+2,2,U-4,'#537787')
    R(a+B*.68,T+2,1.8,U-4,'#9fb5b8')
    R(i*W,y+H*.08,3,H*.92,q.type==='campus'?'#bf7247':'#f6eddc')
    if(q.type==='clinique')R(i*W,T+U+3,W,4,'#388d94')
   }else if(bureau||stone){R(a,T+U*.67,B,1,'#c4c6bc');R(a,T+U*.22,B,1,'#c4c6bc')}
  }
 }
 if(!glass)for(let j=0;j<14;j++)for(const a of [0,w-9])R(a,j*h/14,9,h/14-1,'#faedd3')
 R(0,h*.94,w,h*.06,glass?'#274c58':'#958978')
}
export function murLieu(z,f,A,B,floor,site){
 const q=murs.get(f.id)
 if(q?.type==='cathedrale'){z.quad([A[0],A[1],floor-.9],[B[0],B[1],floor-.9],B,A,0xdac6a1);return true}
 if(!q||q.type==='enceinte')return false
 if(site){
  // Trois pignons ont déjà leur silhouette texturée dans details().
  if(!['maison-adam','galerie-david','saint-jean'].includes(q.id))return false
  const dx=(A[0]+B[0])*.5-q.pos[0],dy=(A[1]+B[1])*.5-q.pos[1]
  if(Math.abs(dx*q.nv[0]+dy*q.nv[1])<.9&&Math.abs(dx*q.nv[1]-dy*q.nv[0])<=q.w/2+.24){
   z.quad([A[0],A[1],floor-.9],[B[0],B[1],floor-.9],B,A,0xdac6a1)
   return true
  }
  if(q.type==='colombages')return false
 }
 // Les baies ont une base horizontale. On referme indépendamment la
 // fondation dans la pente et le triangle entre les deux rives de toiture.
 const l=Math.hypot(A[0]-B[0],A[1]-B[1])
 const a=[A[0],A[1],Math.min(z.level(...A),floor)-.65]
 const b=[B[0],B[1],Math.min(z.level(...B),floor)-.65]
 const top=Math.min(A[2],B[2]),base=Math.min(floor,top-.12),h=top-base
 const F=[A[0],A[1],base],G=[B[0],B[1],base]
 const L=.92-.083*(B[1]-A[1])/l+.085*(B[0]-A[0])/l
 const k=mod(q)?0xa7babd:sacre(q)?0xd8c6a5:0xe5d3b9
 const C=[A[0],A[1],top],D=[B[0],B[1],top]
 if(top<A[2])z.tri(C,D,A,color(k,L))
 if(top<B[2])z.tri(C,D,B,color(k,L))
 z.quad(a,b,G,F,color(k,.72*L))
 const n=Math.max(1,Math.min(18,Math.round(l/(mod(q)?3.45:sacre(q)?4.9:3.72)))),et=Math.min(9,sacre(q)?1:Math.max(1,Math.round(h/(mod(q)?4.5:3.8))))
 const uv=l>2&&h>2.6?z.page.piece('site'+q.bid+'-'+n+'-'+et,Math.min(536,84*n),sacre(q)?252:Math.min(312,108*et),(c,w,h)=>surface(c,w,h,q,n,et)):null
 z.quad(F,G,D,C,color(uv?0xffffff:k,L),uv)
 if(uv&&l>3&&z.close((A[0]+B[0])*.5,(A[1]+B[1])*.5,66)){
  const ang=Math.atan2(B[1]-A[1],B[0]-A[0]),x=(A[0]+B[0])*.5,y=(A[1]+B[1])*.5
  z.box(x,y,top-.16,l+.04,.39,.14,mod(q)?0x6a8083:0xf4e8d0,ang)
  for(let j=1;j<et;j++)z.box(x,y,base+h*j/et-.084,l,.24,.12,mod(q)?0x819295:0xc9ac87,ang)
 }
 return true
}
function details(z,q){
 const [X,Y]=q.pos,[nx,ny]=q.nv||[Math.cos(q.axis*Math.PI/180),Math.sin(q.axis*Math.PI/180)],ang=Math.atan2(-nx,ny),sol=z.level(X,Y)+(z.aerial&&q.type==='arc'?(z.m.roads.track(X,Y)||0):0)
 // Pointes mesurées du maillage LiDAR de Saint-Maurice, en mètres IGN69.
 // Distinguer les deux flèches du couronnement central pour garder l’asymétrie.
 const foot=q.type==='cathedrale'?(z.m.model.get(X,Y)||44.3):0
 const P=(x,y,h)=>{
  if(foot&&h>30){
   const central=Math.abs(x)<=4.22
   const ref=central?43.56:65.53,height=central?106.3:x<0?122.9:119.9
   h=30+(h-30)*(height-foot-30)/(ref-30)
  }
  return [X+x*ny+y*nx,Y-x*nx+y*ny,h+sol]
 }
 const box=(x,y,h,w,d,e,c)=>z.box(...P(x,y,h),w,d,foot?P(x,y,h+e)[2]-P(x,y,h)[2]:e,c,ang)
 const bar=(x,y,b,h,r,c,t=r,n=12)=>z.bar(P(x,y,b),P(x,y,h),r,c,n,t)
 const line=(x,y,a,u,v,b,r,col,n=7)=>z.bar(P(x,y,a),P(u,v,b),r,col,n)
 const plaque=(x,y,h,w,H,name,ink='#fff2cd',bg='#163f50')=>{
  const uv=z.page.piece('text'+name,336,56,c=>{
   c.fillStyle=bg;c.fillRect(0,0,336,56);c.strokeStyle=ink;c.lineWidth=1.6;c.strokeRect(4,4,328,48);c.fillStyle=ink;c.font='bold 30px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(name,168,29,312)
  })
  if(uv)z.quad(P(x-w/2,y,h),P(x+w/2,y,h),P(x+w/2,y,h+H),P(x-w/2,y,h+H),undefined,uv)
 }
 const T=q.type,H=q.h,W=q.w,A=W/2,el=T==='eglise'||T==='abbaye'
 const arch=(x,y,h,w,r,col)=>{
  for(let i=0;i<16;i++){
   const a=i*Math.PI/16,b=a+Math.PI/16
   line(x+w*Math.cos(a),y,h+w*Math.sin(a),x+w*Math.cos(b),y,h+w*Math.sin(b),r,col)
  }
 }
 const flag=(x,y,b,r=1)=>{
  line(x,y,b,x,y+1.4*r,b+1.45*r,.038,bronze)
  for(let i=0;i<3;i++){
   const F=(k,e)=>P(x+.41*k*r,y+(1.45+.06*Math.sin(k*4))*r,b+(1.42-.08*k-e*.8)*r)
   z.quad(F(i,1),F(i+1,1),F(i+1,0),F(i,0),[0x1e4880,0xfff9ec,0xd6443d][i])
  }
 }
 const col=(x,y,h,r)=>{
  box(x,y,.04,r*3.1,r*3.1,.42,sable);bar(x,y,.43,h-.62,r,blanc,r*.82)
  box(x,y,h-.66,r*2.7,r*2.7,.28,sable);box(x,y,h-.38,r*3.1,r*3.1,.35,blanc)
 }
 const pediment=(x,y,h,a,t)=>{
  z.tri(P(x-a,y,h),P(x+a,y,h),P(x,y,h+t),0xcdb596)
  for(let i of [-1,1])line(x+i*a,y,h,x,y,h+t,.16,blanc)
  box(x,y,h-.32,2*a,.47,.42,blanc)
 }
 if(T==='enceinte')return // Les pans mesurés sont traités dans facades.js.
 if(T==='parc'){pignerolle({box,bar,line,W});return}
 if(T==='colombages'||q.id==='galerie-david'||q.id==='saint-jean'){
  pignon(z,q,{P,box,line,W})
  if(q.id==='saint-jean')galerie(z,{P,box,arch,bar,line,W})
  return
 }
 if(q.id==='sante-w553211645'){
  for(let i=0;i<5;i++){
   const h=4.78+i*3.47
   box(0,.64,h,32,.55,.42,0xecdfc8)
   box(0,.53,h+.42,32,.28,2.67,0x597884)
   for(let j=-10;j<=10;j++)box(j*1.52,.83,h+.21,.13,.28,3.3,0xe9eee7)
  }
 }
 if(T==='cathedrale'){
  const img=z.m.model.materials?.tiles['site-cathedrale']
  const uv=img&&z.page.piece('portail-ouest',320,410,(c,w,h)=>{c.fillStyle='#dbc39e';c.fillRect(0,0,w,h);c.globalAlpha=.87;c.drawImage(img,0,0,w,h)})
  if(uv)z.quad(P(-12.72,.41,-.5),P(12.72,.41,-.5),P(12.72,.41,30.5),P(-12.72,.41,30.5),undefined,uv)
  for(const x of [-9,9]){
   box(x,-3.35,29.3,7.56,7.92,10.31,0xcbbb9d)
   for(let q=-1;q<=1;q++){
    box(x+q*1.95,.66,30.8,1.35,.27,6.53,0x423e37)
    arch(x+q*1.95,.85,37.28,.72,.14,blanc)
    for(let i=0;i<14;i++)box(x+q*1.95,.86,31.1+i*.425,1.32,.19,.075,0x806b4e)
   }
   for(let i of [-1,1])bar(x+3.41*i,.58,39.4,46,.86,sable,.05,8)
   box(x,-3.4,39.22,8.3,8.61,.71,blanc)
   bar(x,-3.3,39.78,63,4.14,0xa18b69,.15,8)
   bar(x,-3.3,63,65.53,.1,bronze);line(x-.65,-3.3,64.6,x+.65,-3.3,64.6,.096,bronze)
  }
  couronnement({box,bar,line,arch})
  for(const i of [-1,1]){
   const x=i*9.3
   for(const a of [-2.7,2.7]){
    box(x+a,.42,-.8,1.02,1.25,28,sable)
    box(x+a,.75,7.6,1.29,1.2,.36,blanc)
    box(x+a,.69,22,1.36,1.34,.38,blanc)
    bar(x+a,.48,27,31,.75,sable,.05,8)
   }
   for(let j=0;j<2;j++)arch(x,1,12+j*8,1.73,.19,blanc)
  }
  for(const x of [-4.6,4.6]){box(x,.66,0,.92,1.55,13,sable);bar(x,.66,13,16,.68,blanc,.01,8)}
  for(let j=0;j<3;j++)arch(0,1.25+j*.2,6,3.8-j*.46,.2,blanc)
  return
 }
 if(T==='justice'){
  for(let i=0;i<6;i++)col(-7.3+i*2.92,1.74,11.38,.54)
  for(let k=0;k<8;k++)box(0,3+k*.49,.04-k*.14,17,.51,.19,sable)
  box(0,1.46,11.35,18.7,3.9,1.62,0xe6d4ad);pediment(0,3.53,13,9.7,3.36)
  plaque(0,3.5,11.74,11,.83,titre(q),'#664d36','#ebd9b2');flag(0,3.59,13.2,1.55)
  return
 }
 if(T==='opera'&&z.m.model.theatre)return // Escalier et colonnes propres au Grand Théâtre.
 if(T==='opera'||q.id==='hotel-ville'){
  const w=Math.min(W*.46,15),h=T==='opera'?6.9:6.25
  for(const i of [-1,1])for(const x of [.21,.4])col(w*i*x,.63,h,.26)
  box(0,.46,h,w,1.24,.34,sable)
  for(let i=0;i<6;i++)box(0,.24+i*.42,-.16,w*1.14, .43,.7-i*.092,0xd6c19f)
  if(q.id==='hotel-ville')flag(0,1.04,h+.12,1.45)
  return
 }
 for(const [x,y,r,h] of q.tours||[]){
   const b=z.level(x,y),H=b+h
   z.bar([x,y,b-1],[x,y,H],r,0xe5d2b5,24)
   z.bar([x,y,H-.64],[x,y,H],r+.28,0xffefd7,24)
   z.bar([x,y,H],[x,y,H+r*1.96],r+.33,0x35455a,24,.12)
   z.bar([x,y,H+r*1.96],[x,y,H+r*1.96+1.12],.086,bronze)
   for(let j=0;j<10;j++){
    const a=2*j*Math.PI/10,dx=(r+.02)*Math.cos(a),dy=(r+.02)*Math.sin(a)
    for(let i=1;i<3;i++)z.box(x+dx,y+dy,b+h*i/3,.16,.71,1.56,0x384553,a)
    z.box(x+dx,y+dy,H-1.3,.52,.33,.72,0xdac6a9,a)
   }
  }
 if(q.id==='plessis-bourre'){plessis(z,{box,line,arch,P},sol);return}
 if(q.bid){
  const hasPhoto=['saint-jean','saint-mathurin','beaux-arts','galerie-david','mairie-49271','petit-anjou'].includes(q.id)
  const modern=mod(q),ma=T==='mairie',man=T==='manoir'||T==='renaissance'
  const h=Math.max(2.1,Math.min(H*.58,el?4.7:modern?3.7:ma?2.85:3.1)),w=Math.min(W*.25,modern?2.92:el?1.67:1.04)
  if(!hasPhoto){
   box(0,.11,-.44,2*w,.34,h+.44,modern?0x275269:el||man?0x664230:0x27495a)
   box(0,.3,.04,.063,.12,h-.03,bronze)
   for(const i of [-1,1]){
    box(i*(w+.07),.19,-.1,.26,.45,h+.2,modern?ardoise:blanc)
    box(i*.14,.38,.94,.037,.09,.38,bronze)
    if(!el&&!man)box(i*w*.51,.31,.8,w*.78,.05,h-.94,0x527b84)
   }
   box(0,.21,h,2*w+.53,.57,.17,modern?ardoise:blanc)
  }
  if(el||man){
   if(!hasPhoto)arch(0,.47,h,w,.14,sable)
   for(const i of [-1,1]){
    box((A-.25)*i,.18,-.21,.43,.48,H*.82,0xd9c4a0)
    if(el){box(i*A*.8,.48,-.1,.6,1.01,H*.52,sable);box(i*A*.8,.54,H*.51,.72,1.1,.24,blanc)}
   }
   if(man)for(let i=-1;i<=1;i++){
    const x=i*W*.31,y=-.58,b=H-.7
    box(x,y,b,1.6,1.55,1.85,sable);box(x,.24,b+.11,1,.13,1.39,fonte)
    pediment(x,.29,b+1.77,.94,.72)
   }
  }else if(modern){
   const h2=T==='glace'?11.33:T==='congres'?9.12:Math.max(4,H*.79),d=Math.min(2.32,W*.085)
   box(0,d*.5,h+.3,Math.min(W,13.8),d+.28,.29,fonte)
   if(T==='glace'||T==='congres'||T==='theatre'||T==='stade'||T==='piscine'){
    if(T==='glace'||T==='congres'){
     box(0,.14,h+.56,W,.32,h2-h-.5,T==='glace'?0x536673:0x426478)
     for(let i=-A;i<A;i+=1.46)box(i,.35,h+.64,.082,.14,h2-h-.61,0xafbdc0)
     box(0,.37,h2-.82,W,.52,.7,0x829193)
    }
    const n=Math.max(2,Math.round(W/(T==='glace'?16:3)))
    for(let i=0;i<n;i++){
     let x=-A+(i+.5)*W/n
     if(T==='glace'){
      for(const j of [-1,1])line(x,1,.46,x+j*W/(2*n),1,h2,.91,0xf4f3ea,6)
     }else{
      const k=T==='congres'?[0xd6c4a2,0xc28361,0x849fa1,0xddd5bb][i%4]:T==='stade'?(i%2?0x272c33:0xfff4e3):0xa0b9ba
      box(x,.34,T==='stade'?0:h+1,T==='stade'?W/n*.85:.22,.93,h2-h-.9,k)
     }
    }
    box(0,.34,h2,W,2.1,1.18,T==='glace'?0xf1eee6:0x324a5b)
   }
   plaque(0,d+.24,h+.4,Math.min(W*.85,10),.98,titre(q))
   if(T==='clinique'){box(w+1,.31,2,.32,.19,1.45,0x179285);box(w+1,.32,2.55,1.43,.2,.34,0x179285)}
   for(let i of [-1,1])bar(i*Math.min(A-.34,5.75),d*.76,-.28,h+.3,.104,fonte)
  }else{
   if(ma){
    flag(-w,.46,h+.28,H<5?.67:.98)
    if(q.id==='prefecture')for(const i of [-1,1]){col(i*3,.68,6.03,.29);box(i*A*.95,.18,.1,.79,.53,H*.86,blanc)}
   }
   const len=Math.min(W*.81,ma?4.32:5.72)
   plaque(0,.54,h+.19,len,.56,titre(q))
   if(W>6.8)for(const i of [-1,1]){
    const x=i*Math.min(A-.9,3.65),y=.74
    box(x,y,-.28,.97,.85,.77,0x856854)
    bar(x,y,.49,.8,.61,0x628058,.45);bar(x,y,.8,.96,.45,0x779356,.21)
    line(i*(w+.46),.29,2.19,i*(w+.46),.82,2.19,.045,fonte)
    box(i*(w+.46),.76,1.87,.21,.23,.39,0xffdb94);box(i*(w+.46),.76,2.26,.31,.33,.13,fonte)
   }
  }
  box(0,.35,-.28,Math.min(W,2*w+1.3),1.04,.43,sable)
  return
 }

 if(T==='place'){
  for(let i=0;i<5;i++)box(0,0,i*.16,15-i*1.6,8-i*.66,.17,i%2?0xa9a090:0xbdb6a4)
  box(0,0,.81,8.4,5.25,.04,0x6bb2b8)
  for(let i=-3;i<=3;i++)for(let j of [-1,1]){
   const h=1.36+(i%2?.08:.34)
   line(i,1.37*j,.83,i,1.37*j,h,.042,0xdaf6ed)
  }
 }
 if(T==='moulin'){
  bar(0,0,-.8,4,2.1,0xa69682,1.47,16);box(0,0,3.8,4.7,4.1,4.3,0x987052)
  for(let i=0;i<18;i++)box(i*.255-2.16,2.06,3.84,.04,.05,4.21,0xd9b591)
  bar(0,0,8,10.36,3.37,ardoise,.15,4)
  for(let j=0;j<4;j++){
   const a=j*Math.PI/2+.63,U=Math.cos(a),V=Math.sin(a)
   line(0,2.54,6.8,U*5.7,2.54,6.8+V*5.7,.095,0x593a2c)
   for(let i=0;i<14;i++){const d=1.95+i*.26;line(U*d,2.54,6.8+d*V,U*d-V*.76,2.54,6.8+d*V+U*.76,.067,0xeacda3)}
  }
  line(0,2.01,6.8,0,2.8,6.8,.26,fonte)
 }
 if(T==='motte'){
  for(let k=0;k<64;k++){const a=k*Math.PI/32;if(k!==15&&k!==16)bar(11*Math.cos(a),9*Math.sin(a),-.49,2,.34,0x886141,.29,6)}
  box(0,0,-.23,5.7,5.7,7.23,0xa37e54);bar(0,0,7,10.4,4.8,0x6d5142,.08,4)
  for(let k=-2;k<=2;k++)box(k,2.92,-.23,.16,.29,7.32,0x67432e)
 }
 if(T==='dolmen'){
  for(const a of [-1.4,1.4])for(const b of [-1.85,0,1.85])bar(a,b,-.53,1.47,.85,0x938977,.58,7)
  box(0,0,1.41,4.7,5.84,.57,0xa39883)
 }
 if(T==='monument'){
  for(let k=0;k<4;k++)box(0,0,k*.46,4.3-k*.73,4.3-k*.73,.47,sable)
  bar(0,0,1.82,6.25,1.21,0xc0ad8e,.66,4);bar(0,0,6.25,7.32,.68,0x59716a,.16,7)
 }
 if(T==='ecluse'){
  for(const k of [-1,1]){
   box(0,3.62*k,-.8,38,.78,1.27,0xa99d85)
   for(const a of [-13,13]){line(a,3.4*k,.36,a+1.6,0,.36,.33,0x574839);bar(a,3.4*k,0,1.2,.17,fonte)}
  }
 }
 if(T==='arc'){
  for(let k=0;k<32;k++){
   const x=k/16-1,u=(k+1)/16-1,B=t=>.4+(1-t*t)*16.8
   line(x*46,0,B(x),u*46,0,B(u),.62,0xeee9ce,12)
   if(!(k%2))line(x*46,0,.36,x*46,0,B(x),.079,0xf5ebda)
  }
 }
 if(T==='pont'){
  for(let i of [-1,1]){
   const d=i*(q.width*.5+.66)
   for(let j=-16;j<=16;j++){
    const x=j*3
    box(x,d,.07,3.01,.26,.23,sable);box(x,d,.97,3.01,.31,.16,blanc)
    box(x,d,.26,.19,.24,.71,sable)
    for(let k=1;k<7;k++)box(x+k*.42,d,.25,.053,.08,.72,fonte)
   }
  }
 }
}
export function edifices(z){
 if(z.F.bati&&z.close(-2160,-4391,140))z.F.bati=z.F.bati.filter(f=>f.id!==44958789)
 const done=new Set()
 for(const q of sites)if(z.close(...q.pos,107)){
   if((q.type==='arc'||q.type==='pont')&&(z.deck||z.aerial))continue
   if(q.bid===44279820&&done.has(q.bid))continue
   if(z.aerial){z.code=z.codes.get(q.bid)||0;if(q.bid&&q.bid===z.m.selected)continue}
   done.add(q.bid);details(z,q)
 }
}
export function abords(c,m){
 if(m.s<.45||m.layers?.photo||m.layers?.groundPhoto||m.layers?.recorded)return
 for(const q of sites){
  if(q.type==='pont'||q.type==='arc'||!q.nv||q.type==='enceinte'||Math.hypot(m.X-q.pos[0],m.Y-q.pos[1])>160+Math.hypot(m.w,m.h)/m.s)continue
  const w=Math.min(q.w*.88,19),d=Math.min(4.5,w*.33)
  c.save();c.translate(...q.pos);c.rotate(Math.atan2(-q.nv[0],q.nv[1]))
  c.fillStyle=mod(q)?'#c2cac7':'#d6cab2';c.fillRect(-w/2,-.12,w,d)
  c.fillStyle='#eee3ce';c.fillRect(-w/2,d-.3,w,.2)
  if(m.s>=3){
   c.fillStyle='#aa977655'
   for(let i=0;i<d;i+=.51)c.fillRect(-w/2,i,w,.026)
   for(let i=0;i<w;i+=.74)c.fillRect(i-w/2,0,.026,d)
  }
  c.restore()
 }
}

