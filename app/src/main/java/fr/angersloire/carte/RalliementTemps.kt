package fr.angersloire.carte

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.*
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Slider
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.*
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.dp

/** Étude locale. Ne pas enregistrer 1925 comme un millésime couvrant l'agglomération. */
@Composable internal fun RalliementTemps(m:CarteModel,anime:Boolean,fermer:()->Unit){
    val cible=Geo(47.471213,-.551840)
    val d=LocalDensity.current.density.toDouble()
    var choix by rememberSaveable{mutableIntStateOf(1925)}
    var part by rememberSaveable{mutableFloatStateOf(.5f)}
    var statut by remember{mutableStateOf("Chargement 3D…")}
    var recharge by remember{mutableIntStateOf(0)}
    var rue by remember{mutableStateOf(false)}
    val dates=if(choix==0)PaireTemps(1900,1925,true) else PaireTemps(choix)
    BackHandler{if(rue)rue=false else fermer()}
    Column(Modifier.fillMaxSize().background(panel)){
        if(!rue){
            Row(Modifier.fillMaxWidth(),verticalAlignment=Alignment.CenterVertically){
                Tool(R.drawable.i_arrow_left,"Retour à la carte",click=fermer)
                Label("Place du Ralliement",18,B,mod=Modifier.weight(1f).semantics{heading()})
            }
            Row(Modifier.horizontalScroll(rememberScrollState()).padding(horizontal=8.dp),
                horizontalArrangement=Arrangement.spacedBy(6.dp)){
                Token("1900",R.drawable.i_train_front,choix==1900){choix=1900}
                Token("Vers 1925",R.drawable.i_train_front,choix==1925){choix=1925}
                Token("Comparer",R.drawable.i_arrow_right_left,choix==0){choix=0}
            }
        }
        BoxWithConstraints(Modifier.fillMaxWidth().weight(1f)){
            val origine=Chambre(cible,if(maxWidth<450.dp)18.78 else 19.18,.82,true)
            var cam by remember{mutableStateOf(origine)}
            key(recharge){
                AtlasTemps(m,cam,dates,part,true,null,anime,rue,{statut=it}){rue=false}
            }
            if(!rue){
                Box(Modifier.fillMaxSize().semantics{
                    contentDescription=when(choix){
                        1900 -> "Triangle de retournement, côté Alsace. Voie en tiroir, côté Lenepveu."
                        1925 -> "Boucle du tramway autour de la place vers 1925."
                        else -> "1900 à gauche, vers 1925 à droite."
                    }
                }.pointerInput(d){
                    detectTransformGestures{pt,pan,zoom,rotation->
                        val vue=cam.geste(pt.x-size.width*.5,pt.y-size.height*.5,pan.x.toDouble(),
                            pan.y.toDouble(),zoom.toDouble(),Math.toRadians(rotation.toDouble()),d)
                        cam=vue.copy(niveau=vue.niveau.coerceIn(18.25,20.0),
                            cible=if(distance(cible,vue.cible)<65)vue.cible else cam.cible)
                    }
                })
                if(choix==0)Box(Modifier.fillMaxWidth(part).fillMaxHeight()){
                    Box(Modifier.align(Alignment.CenterEnd).fillMaxHeight().width(2.dp).background(emerald))
                }
                Row(Modifier.align(Alignment.BottomCenter).horizontalScroll(rememberScrollState()).padding(6.dp),
                    horizontalArrangement=Arrangement.spacedBy(6.dp)){
                    Token(if(cam.volumes)"2D" else "3D",R.drawable.i_box){cam=cam.copy(volumes=!cam.volumes)}
                    Token("Recentrer",R.drawable.i_map_pin){cam=origine}
                    if(choix!=0&&statut.isEmpty())Token("Balade",R.drawable.i_footprints){rue=true}
                }
                if(statut.isNotEmpty())Label(statut,15,c=dim,mod=Modifier.align(Alignment.TopCenter)
                    .background(panel).clickable{if(statut=="Réessayer"){statut="Chargement 3D…";recharge++}}.padding(8.dp))
            }
        }
        if(!rue){
            if(choix==0)Slider(part,{part=it},Modifier.padding(horizontal=18.dp).semantics{
                contentDescription="Séparation entre 1900 à gauche et 1925 à droite"
            },valueRange=.02f.. .98f)
            Label(when(choix){
                1900 -> "Deux terminus distincts. Triangle côté Alsace, voie en tiroir côté Lenepveu."
                1925 -> "Boucle construite à partir de 1923. Tracé estimé, sens de marche illustratif. Décor de 1900."
                else -> "1900 à gauche, vers 1925 à droite. Seules les voies et les motrices changent."
            },15,c=dim,mod=Modifier.padding(10.dp))
        }
    }
}
