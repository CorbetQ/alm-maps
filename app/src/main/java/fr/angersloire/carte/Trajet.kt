package fr.angersloire.carte

import android.app.DatePickerDialog
import androidx.compose.foundation.selection.*
import android.app.TimePickerDialog
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.draw.*
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.*
import kotlinx.coroutines.*
import java.time.*
import java.time.format.DateTimeFormatter
import java.util.Locale

@Composable fun Departures(m:CarteModel,pt:Geo,at:ZonedDateTime?=null){
    val stops by key(pt,at){produceState<List<String>?>(null){
        while(true){value=m.upcoming(pt,at?:paris());if(at!=null)break;delay(60000)}
    }}
    Frame{
        Row(horizontalArrangement=Arrangement.spacedBy(10.dp),verticalAlignment=Alignment.CenterVertically){
            Pic(R.drawable.i_bus,23,emerald);Label("Départs Irigo proches",18,B,mod=Modifier.semantics{heading()})
        }
        Label("Horaires théoriques · heure de Paris",14,S,dim)
        stops?.let{data->
            if(data.isEmpty())Label("Aucun départ trouvé à moins d’un kilomètre pour le moment.",c=dim)
            data.forEach{item->
                HorizontalDivider(color=soft)
                Label(item,15,S)
            }
        }?:Label("Lecture des horaires…",c=dim)
        val ctx=LocalContext.current
        Action("Site Irigo",R.drawable.i_external_link,Modifier.fillMaxWidth(),false){openLink(ctx,"https://www.irigo.fr/")}
    }
}
@Composable fun Planner(m:CarteModel){
    val ctx=LocalContext.current
    val d=m.depart?:paris()
    Column {
        Header("Itinéraire"){
            Tool(R.drawable.i_map,"Revenir à la carte"){m.page=Page.MAP}
        }
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),verticalArrangement=Arrangement.spacedBy(14.dp)){
            BoxWithConstraints(Modifier.fillMaxWidth()){
                val ratio=maxWidth.value/androidx.compose.ui.platform.LocalDensity.current.fontScale
                val count=when{ratio<124f->1;ratio<285f->2;else->4}
                Column(Modifier.fillMaxWidth().selectableGroup(),verticalArrangement=Arrangement.spacedBy(7.dp)){
                    Mode.entries.chunked(count).forEach{modes->
                        Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(6.dp)){
                            modes.forEach{mode->
                                val on=m.mode==mode
                                Column(Modifier.weight(1f).heightIn(min=48.dp).clip(medium).background(if(on)emerald else panel)
                                    .selectable(on,role=Role.RadioButton){
                                        if(mode!=m.mode){m.clearJourney();m.mode=mode}
                                    }.padding(vertical=10.dp,horizontal=2.dp),horizontalAlignment=Alignment.CenterHorizontally,
                                    verticalArrangement=Arrangement.spacedBy(6.dp)){
                                    Pic(modeIcon(mode),23,if(on)onAccent else dim)
                                    Label(mode.label,15,B,if(on)onAccent else ink)
                                }
                            }
                        }
                    }
                }
            }
            Row(Modifier.fillMaxWidth().clip(round).background(panel).padding(end=8.dp),
                verticalAlignment=Alignment.CenterVertically){
                Column(Modifier.weight(1f)){
                    Item(R.drawable.i_locate_fixed,"Départ",m.origin?.name?:"Choisir le point de départ"){m.search(Target.ORIGIN)}
                    HorizontalDivider(Modifier.padding(start=68.dp),color=soft)
                    Item(R.drawable.i_flag,"Arrivée",m.destination?.name?:"Choisir une destination"){m.search(Target.DESTINATION)}
                }
                Box(Modifier.clip(round).background(mist).size(52.dp),contentAlignment=Alignment.Center){
                    Tool(R.drawable.i_arrow_up_down,"Inverser le trajet"){
                        m.clearJourney();val old=m.origin;m.origin=m.destination;m.destination=old
                    }
                }
            }
            if(m.mode==Mode.TRANSIT){
                TramItem(m)
                Item(R.drawable.i_calendar_days,"Partir "+(m.depart?.format(DateTimeFormatter.ofPattern("'le' dd MMMM 'à' HH'h'mm",Locale.FRANCE))?:"maintenant"),"Choisir le jour et l’heure de Paris"){
                    DatePickerDialog(ctx,{_,year,month,day->
                        TimePickerDialog(ctx,{_,hh,mm->
                            m.clearJourney();m.depart=ZonedDateTime.of(year,month+1,day,hh,mm,0,0,d.zone)
                        },d.hour,d.minute,true).show()
                    },d.year,d.monthValue-1,d.dayOfMonth).show()
                }
                if(m.depart!=null)Token("Revenir à maintenant",R.drawable.i_clock){m.clearJourney();m.depart=null}
                Label("Bus et tram du 10/12/2026 au 21/02/2027. En dehors de ces dates, le calcul propose un exemple sur un jour comparable.",15,c=dim)
            }
            val enabled=m.origin!=null&&m.destination!=null&&!m.pending
            Action(if(m.pending)"Calcul en cours…" else "Calculer le trajet",R.drawable.i_route,Modifier.fillMaxWidth(),enabled=enabled){
                m.clearJourney();m.calculate()
            }
            if(m.pending)LinearProgressIndicator(Modifier.fillMaxWidth())
            m.error?.let{Label(it,16,S,rust,Modifier.semantics{liveRegion=LiveRegionMode.Assertive})}
            if(m.origin==null){
                val f=m.fix
                Item(R.drawable.i_locate_fixed,"Partir de ma position",when{
                    f!=null->"Précision estimée ± ${f.accuracy.toInt()} m"
                    m.locating->"Recherche du signal GPS…"
                    else->"Utiliser le GPS du téléphone"
                }){
                    if(f!=null)m.station(Stopover("Ma position",f.point),Target.ORIGIN) else m.locate()
                }
                Item(R.drawable.i_crosshair,"Partir du centre de la carte",m.city){
                    m.station(Stopover(coordinates(m.center),m.center),Target.ORIGIN)
                }
            }
            val near=m.origin?.point?:nearbyPoint(m)
            if(m.mode==Mode.TRANSIT){
                Label("Autour de "+(m.origin?.name?:if(m.fix!=null)"ma position" else "la carte · "+m.city),15,S,dim)
                Departures(m,near,m.depart)
            }
            else Label("Calcul local dans les 29 communes. Les durées sont estimées, hors trafic et travaux. Respectez la signalisation.",15,c=dim)
            if(m.mode!=Mode.TRANSIT){
                val destination=m.destination?.name
                val index=m.directory
                val around by produceState<List<Place>>(emptyList(),index,near,destination){
                    value=withContext(Dispatchers.Default){index?.search("",near,null,70).orEmpty().filter{
                        it.category in setOf("Cafés","Restaurants","Culture","Patrimoine","Parcs","Commerces") && it.name!=destination
                    }.take(3)}
                }
                if(around.isNotEmpty()){
                    Heading(if(m.origin!=null)"Autour du départ" else "Idées à proximité")
                    around.forEach{p->Item(categoryIcon(p.category),p.name,p.category+"  ·  "+metres(distance(near,p.point))+" à vol d’oiseau"){m.details(p)}}
                }
            }
            if(m.destination==null&&m.saved.isNotEmpty()){
                Heading("Destinations favorites")
                m.savedPlaces().take(6).forEach{p->PlaceRow(p,m){m.plan(p)}}
            }
        }
    }
}
@Composable fun TripPanel(m:CarteModel,j:Journey){
    val g=m.progress
    val measured=m.fix?.timeMs
    var stale by remember(measured,m.guiding){mutableStateOf(measured==null||instantMs()-measured>=15_000L)}
    LaunchedEffect(measured,m.guiding){
        if(m.guiding&&measured!=null&&!stale){
            delay((measured+15_000L-instantMs()).coerceAtLeast(0L));stale=true
        }
    }
    Column(Modifier.fillMaxWidth().shadow(6.dp,round).background(panel,round)
        .verticalScroll(rememberScrollState()).padding(14.dp),Arrangement.spacedBy(9.dp)){
        Row(verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(9.dp)){
            Pic(modeIcon(m.mode),25,emerald)
            Column(Modifier.weight(1f)){
                if(m.guiding&&g!=null){
                    val f=m.fix
                    val uncertain=stale||(f?.accuracy?:100.0)>40
                    val msg=when{
                        uncertain->"Position GPS incertaine"
                        m.pending->"Nouveau calcul…"
                        g.gap>45->"Hors de l’itinéraire"
                        g.nextMeters<2->"Maintenant"
                        else->"Dans "+metres(g.nextMeters)
                    }
                    Label(msg,20,B,if(uncertain)rust else emerald,Modifier.semantics{heading()})
                    if(!uncertain)Label(j.steps.getOrNull(g.step)?.instruction.orEmpty(),17,B,mod=Modifier.semantics{liveRegion=LiveRegionMode.Polite})
                    Label("Reste ${metres(g.remaining)} · GPS ± ${f?.accuracy?.toInt()?:0} m",14,S,dim)
                }else {
                    Label(duration(j.seconds)+"  ·  "+metres(j.meters),21,B)
                    Label(m.destination?.name.orEmpty(),15,c=dim)
                }
            }
            Tool(R.drawable.i_x,if(m.guiding)"Arrêter le guidage" else "Fermer le trajet"){
                if(m.guiding)m.stopGuidance() else m.clearJourney()
            }
        }
        if(j.note.isNotBlank()&&(!m.guiding||m.mode==Mode.TRANSIT))Label(j.note,14,S,dim)
        ActionPair({mod->
            Action("Étapes",R.drawable.i_list_ordered,mod,false){m.page=Page.STEPS}
        },{mod->
            if(m.guiding){
                Action("Arrêter",R.drawable.i_x,mod){m.stopGuidance();m.showRoute()}
            }else if(m.mode==Mode.TRANSIT&&(m.depart!=null||j.note.startsWith("Exemple"))){
                Action("Modifier",R.drawable.i_clock,mod){m.page=Page.ROUTE}
            }else{
                Action("Guider",R.drawable.i_navigation,mod,enabled=!m.pending){m.startGuidance()}
            }
        })
        if(!m.guiding&&(m.mode!=Mode.TRANSIT||m.depart==null&&!j.note.startsWith("Exemple")))Label("Le guidage repart de votre position GPS.",14,c=dim)
    }
}
@Composable fun Steps(m:CarteModel){
    val j=m.journey
    Column {
        Header("Étapes",{m.back()})
        LazyColumn(contentPadding=PaddingValues(16.dp),verticalArrangement=Arrangement.spacedBy(9.dp)){
            item{
                Heading((m.origin?.name?:"")+" → "+(m.destination?.name?:""))
                if(j!=null)Label(duration(j.seconds)+" · "+metres(j.meters),18,B,emerald)
                if(!j?.note.isNullOrBlank())Label(j!!.note,15,c=dim)
            }
            if(j!=null)itemsIndexed(j.steps){idx,step->
                Row(Modifier.fillMaxWidth().clip(medium).background(if(idx==m.progress?.step)mist else panel)
                    .semantics(mergeDescendants=true){if(idx==m.progress?.step)stateDescription="Étape en cours"}
                    .padding(15.dp),horizontalArrangement=Arrangement.spacedBy(12.dp)){
                    Label((idx+1).toString().padStart(2,'0'),16,B,emerald)
                    Label(step.instruction,16,S)
                }
            }
            item{Action("Modifier le trajet",R.drawable.i_route,Modifier.fillMaxWidth(),false){
                m.clearJourney();m.page=Page.ROUTE
            }}
        }
    }
}
