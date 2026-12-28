package fr.angersloire.carte

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.*
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.dp
import java.text.Normalizer
import java.time.Instant
import java.time.ZoneId

private fun cleLigne(s:String)=Normalizer.normalize(s.lowercase(),Normalizer.Form.NFD).filter{it.isLetterOrDigit()}
internal fun decompte(secondes:Long)=when{
    secondes<=0->"maintenant"
    secondes<60->"dans $secondes s"
    else->"dans ${secondes/60} min ${(secondes%60).toString().padStart(2,'0')} s"
}
private fun resume(v:Vehicule,a:AssistantIrigo):String{
    val sens=a.repertoire?.sens(v.course).orEmpty()
    val stop=a.nom(v.arret)
    return listOfNotNull(sens.takeIf{it.isNotBlank()}?.let{"→ $it"},
        stop.takeIf{it.isNotBlank()}?.let{(if(v.aQuai)"À quai · " else "Arrêt annoncé · ")+it},
        "Position relevée à "+localHour(v.heure)).joinToString(" · ")
}

@Composable internal fun BusBar(m:CarteModel){
    val a=m.assistant
    val v=a.suivi?:return
    val arret=a.rappel?.retrouve(a.prochains(v.course))?:a.prochains(v.course).firstOrNull()
    val caption=when{
        a.actuel==null->"Signal périmé · position masquée"
        arret==null->"Relevé de "+localHour(v.heure)+" · pas de prévision"
        else->a.nom(arret.code)+" · estimation "+decompte(arret.prevu-a.maintenant)
    }
    Row(Modifier.fillMaxWidth().background(panel).padding(horizontal=8.dp),verticalAlignment=Alignment.CenterVertically){
        Tool(if(v.course.tram)R.drawable.i_train_front else R.drawable.i_bus,"Rappels et passages Irigo"){
            a.rame3d=false;m.world.showCars()
        }
        Column(Modifier.weight(1f).padding(vertical=4.dp)){
            Label(v.titre,16,B)
            Label(caption,14,c=dim)
        }
        if(a.actuel!=null&&m.journey==null)Tool(R.drawable.i_locate_fixed,if(a.centre)"Libérer la carte" else "Centrer le véhicule",a.centre){
            if(a.centre)a.centre=false else a.voir()
        }
        Tool(R.drawable.i_x,"Arrêter le suivi et le rappel"){a.stop()}
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable private fun DetailsPassage(m:CarteModel,v:Vehicule,p:Passage){
    val a=m.assistant
    val autoriser=demanderNotifications(m)
    val cible=a.rappel?.takeIf{it.code==p.code&&it.ordre==p.ordre}
    val decalage=a.repertoire?.decalage(v.course,p)
    val q=a.repertoire?.arrets?.get(p.code)
    var suite by remember{mutableStateOf(false)}
    Frame{
        Label(a.nom(p.code)+" · "+localHour(p.prevu),17,B)
        Label(decompte(p.prevu-a.maintenant)+when{
            decalage==null->" · estimation Irigo"
            decalage>=60->" · retard estimé de "+duration(decalage)
            decalage<=-60->" · avance estimée de "+duration(-decalage)
            else->" · écart inférieur à 1 min"
        },15,S,if((decalage?:0)>=60)rust else dim)
        FlowRow(horizontalArrangement=Arrangement.spacedBy(6.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){
            for(descente in listOf(false,true)){
                val on=cible?.descente==descente
                Token(if(descente)"Descente" else "Approche",if(descente)R.drawable.i_flag else R.drawable.i_clock,on){
                    a.rappel=if(on)null else Rappel(p.code,p.ordre,descente)
                    if(!on)autoriser()
                }
            }
            if(q!=null)Token("Correspondances",R.drawable.i_arrow_right_left,suite){suite=!suite}
        }
        if(cible!=null)Label("Rappel activé · touchez à nouveau pour annuler.",14,S,emerald)
        if(suite&&q!=null){
            val at=Instant.ofEpochSecond(p.prevu+90).atZone(ZoneId.of("Europe/Paris"))
            Label("Départs théoriques dès ${localHour(p.prevu+90)} · marge de 90 s et marche estimée.",14,S,dim)
            val dep by key(q,at){
                produceState<List<String>?>(null){
                    value=kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.Default){
                        runCatching{m.transit.correspondances(q.point,at,m.roads)}.getOrDefault(emptyList())
                    }
                }
            }
            dep?.let{if(it.isEmpty())Label("Aucun départ proche trouvé.",14)else it.forEach{t->Label(t,14)}}
            Action(if(m.destination==null)"Continuer depuis cet arrêt" else "Recalculer vers "+m.destination?.name.orEmpty(),
                R.drawable.i_route,Modifier.fillMaxWidth(),false){a.suite(p)}
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable internal fun Mobilites(m:CarteModel){
    val a=m.assistant
    val v=a.suivi
    if(a.rame3d){
        Column{
            Action("Assistant Irigo · bus et trams",R.drawable.i_arrow_left,Modifier.fillMaxWidth().padding(8.dp),false){a.rame3d=false}
            Box(Modifier.weight(1f)){TramBoard(m)}
        }
        return
    }
    val liste=rememberLazyListState()
    LaunchedEffect(v?.numero){liste.scrollToItem(0)}
    Column(Modifier.fillMaxSize()){
        Header(if(v==null)"Assistant Irigo" else "Suivi Irigo",{m.back()}){
            Tool(R.drawable.i_route,"Trajet en transports"){
                if(m.mode!=Mode.TRANSIT){m.clearJourney();m.mode=Mode.TRANSIT}
                if(m.origin==null)m.origin=m.fix?.let{Stopover("Ma position",it.point)}
                m.page=Page.ROUTE
            }
        }
        LazyColumn(Modifier.fillMaxSize(),state=liste,contentPadding=PaddingValues(14.dp,6.dp,14.dp,28.dp),verticalArrangement=Arrangement.spacedBy(10.dp)){
            if(v!=null){
                val passages=a.prochains(v.course)
                item("suivi"){
                    Frame{
                        Label(v.titre,20,B)
                        Label(if(a.actuel==null)"Signal perdu · position masquée" else resume(v,a),15,S)
                        Action("Voir sur la carte",R.drawable.i_map_pin,Modifier.fillMaxWidth(),true,a.actuel!=null){a.voir()}
                        Action("Arrêter le suivi",R.drawable.i_x,Modifier.fillMaxWidth(),false){a.stop()}
                    }
                }
                item("infos"){
                    Frame{
                        Heading("Passages estimés")
                        Label(if(passages.isEmpty())"Pas d’estimation récente pour cette course."
                            else "Prévisions Irigo de "+localHour(a.horaires.edition)+" · horaires de Paris, écart au GTFS théorique.",15,c=dim)
                        Label("Gardez l’application ouverte. Un rappel à la fois, 2 min avant l’approche ou 90 s avant la descente. Sans prévision récente, il est suspendu.",14,c=dim)
                        a.rappel?.let{r->
                            Action("Annuler · "+a.nom(r.code),R.drawable.i_x,Modifier.fillMaxWidth(),false){a.rappel=null}
                        }
                    }
                }
                items(passages){p->key(p.code,p.ordre){DetailsPassage(m,v,p)}}
            }else{
                item("recherche"){
                    Column(verticalArrangement=Arrangement.spacedBy(8.dp)){
                        Toggle("Relevés Irigo","Positions et passages actualisés toutes les 15 s. Aucune position du téléphone transmise.",m.world.live){
                            m.world.live=it;m.prefs.edit().putBoolean("irigoLive",it).apply()
                        }
                        Action("Rames 3D et simulation",R.drawable.i_train_front,Modifier.fillMaxWidth(),false){a.rame3d=true}
                        OutlinedTextField(a.filtre,{a.filtre=it.take(56)},Modifier.fillMaxWidth(),singleLine=true,
                            label={Text("Ligne, véhicule, arrêt, direction")},shape=medium,
                            trailingIcon={if(a.filtre.isNotEmpty())Tool(R.drawable.i_x,"Effacer"){a.filtre=""}})
                        FlowRow(horizontalArrangement=Arrangement.spacedBy(6.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){
                            for(t in listOf("","Bus","Tram")){
                                Token(t.ifBlank{"Tous"},if(t=="Tram")R.drawable.i_train_front else R.drawable.i_bus,a.choix==t){a.choix=t}
                            }
                        }
                    }
                }
                val frais=a.liste.filter{fraisIrigo(it.heure,a.maintenant)}
                val cle=cleLigne(a.filtre)
                val visibles=frais.filter{u->
                    val type=if(u.course.tram)"Tram" else "Bus"
                    (a.choix==""||a.choix==type)&&(cle==""||u.course.numero==cle||
                        cleLigne(u.numero).contains(cle)||cleLigne(resume(u,a)).contains(cle)||
                        a.prochains(u.course).any{cleLigne(a.nom(it.code)).contains(cle)})
                }.sortedWith(compareBy<Vehicule>{it.course.numero.toIntOrNull()?:0}.thenBy{it.course.numero}.thenBy{it.numero})
                item("qualite"){
                    Row(verticalAlignment=Alignment.CenterVertically){
                        Label(when{
                            !m.world.live->"Direct désactivé · horaires théoriques ci-dessous."
                            m.world.refreshingCars&&frais.isEmpty()->"Consultation d’Irigo…"
                            frais.isEmpty()->"Aucun relevé récent. Consultez les départs théoriques."
                            visibles.isEmpty()->"Aucun résultat pour ce filtre."
                            else->"${visibles.size} véhicules · positions de moins de 90 s · "+localHour(a.controle)
                        },15,S,dim,Modifier.weight(1f).semantics{liveRegion=LiveRegionMode.Polite})
                        if(m.world.live&&!m.world.refreshingCars)Tool(R.drawable.i_refresh_cw,"Actualiser les positions"){m.world.carsRefresh++}
                    }
                    if(a.erreur)Label("Noms des arrêts indisponibles. Codes Irigo affichés.",14,c=rust)
                }
                items(visibles,key={it.numero}){u->
                    Item(if(u.course.tram)R.drawable.i_train_front else R.drawable.i_bus,u.titre,resume(u,a)){a.suivre(u)}
                }
                if(visibles.isEmpty())item("horsligne"){Departures(m,m.around)}
            }
        }
    }
}
