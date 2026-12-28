package fr.angersloire.carte

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.*
import java.time.ZonedDateTime
import java.time.format.DateTimeFormatter

private data class DemandeLocale(val phrase:String,val origine:Geo,val source:String,val heure:ZonedDateTime)
private fun demandeLocale(m:CarteModel,texte:String):DemandeLocale{
    val fix=m.fix?.takeIf{instantMs()-it.timeMs in 0L..15000L && it.accuracy in 0.1..80.0}
    return DemandeLocale(texte,fix?.point?:m.center,if(fix!=null)"Ma position" else "Centre de la carte",paris())
}

@Composable internal fun Anjou(m:CarteModel){
    val focus=LocalFocusManager.current
    var saisie by remember{mutableStateOf(m.questionAnjou)}
    var demande by remember{mutableStateOf(m.questionAnjou.takeIf{it.isNotBlank()}?.let{demandeLocale(m,it)})}
    val index=m.directory
    val exemple=listOf("Restaurant ouvert à 10 min à pied","Quel tram vers l’IceParc ?",
        "Circuit patrimoine de 2 h","Parking près de la gare")
    val scroll=rememberScrollState()
    fun chercher(text:String){
        if(text.isBlank())return
        focus.clearFocus()
        saisie=text.trim()
        m.questionAnjou=saisie
        demande=demandeLocale(m,saisie)
    }
    LaunchedEffect(demande){scroll.scrollTo(0)}
    Column(Modifier.fillMaxSize()){
        Header("Demander à Anjou",{m.back()})
        Column(Modifier.fillMaxSize().verticalScroll(scroll).padding(16.dp),
            verticalArrangement=Arrangement.spacedBy(12.dp)){
            Row(Modifier.fillMaxWidth(),Arrangement.spacedBy(8.dp),Alignment.CenterVertically){
                Pic(R.drawable.i_sparkles,22,emerald)
                Label("Recherche locale · hors ligne",15,B,emerald)
            }
            OutlinedTextField(saisie,{saisie=it.take(180)},Modifier.fillMaxWidth(),
                label={Label("Votre question",15,S,dim)},minLines=2,maxLines=4,
                placeholder={Label("Où me garer près de la gare ?",15,c=dim)},
                shape=medium,keyboardOptions=KeyboardOptions(imeAction=ImeAction.Search),
                keyboardActions=KeyboardActions(onSearch={chercher(saisie)}),
                colors=OutlinedTextFieldDefaults.colors(focusedContainerColor=panel,unfocusedContainerColor=panel,
                    focusedTextColor=ink,unfocusedTextColor=ink,focusedBorderColor=emerald,unfocusedBorderColor=dim))
            Action("Chercher",R.drawable.i_search,Modifier.fillMaxWidth(),enabled=saisie.isNotBlank()){chercher(saisie)}
            val actif=demande?.takeIf{it.phrase==saisie.trim()}
            if(actif!=null){
                Label(actif.source+" · "+actif.heure.format(DateTimeFormatter.ofPattern("HH:mm"))+" · heure de Paris",14,S,dim)
                if(index==null){
                    Label(if(m.directoryError)"Annuaire indisponible." else "Chargement de l’annuaire…",c=dim)
                }else key(actif,index){
                    val reponse by produceState<ReponseAnjou?>(null){
                        val profil=loadRouteProfile(m.prefs,Mode.WALK)
                        value=try{
                            withContext(Dispatchers.Default){
                                repondreAnjou(comprendre(actif.phrase),index,actif.origine,actif.heure,
                                    {m.roads},{m.transit},profil)
                            }
                        }catch(e:CancellationException){throw e}
                        catch(_:Exception){ReponseAnjou("Recherche indisponible","Vérifiez les données locales de la carte.")}
                    }
                    val r=reponse
                    if(r==null){
                        LinearProgressIndicator(Modifier.fillMaxWidth())
                        Label("Recherche dans les données locales…",15,S,dim,Modifier.semantics{liveRegion=LiveRegionMode.Polite})
                    }else ResultatsAnjou(m,r,actif)
                }
            }
            Heading(if(actif==null)"Quelques idées" else "Autre recherche")
            exemple.forEachIndexed{i,t->
                val icon=listOf(R.drawable.i_clock,R.drawable.i_bus,R.drawable.i_route,R.drawable.i_car)[i]
                Item(icon,t){chercher(t)}
            }
            Row(Modifier.horizontalScroll(rememberScrollState()),horizontalArrangement=Arrangement.spacedBy(8.dp)){
                Token("Crues",R.drawable.i_info){m.hydro.open()}
                Token("Agenda",R.drawable.i_calendar_days){m.page=Page.AGENDA}
                Token("Au fil du temps",R.drawable.i_rotate_ccw){m.page=Page.EPOQUES}
                Token("Irigo",R.drawable.i_bus){m.world.showCars()}
            }
            Label("Les calculs utilisent votre position récente si elle est disponible, sinon le centre de la carte. Les horaires et les conditions réelles peuvent varier.",14,c=dim)
        }
    }
}

@Composable private fun ResultatsAnjou(m:CarteModel,r:ReponseAnjou,d:DemandeLocale){
    val circuit=r.trajet!=null && r.bouton!=IntentAnjou.TRAM
    Frame{
        Label(r.titre,21,B,ink,Modifier.semantics{heading();liveRegion=LiveRegionMode.Polite})
        Label(r.message,15,S,dim)
        r.trajet?.let{j->
            Action("Voir le parcours · "+metres(j.meters),R.drawable.i_map,Modifier.fillMaxWidth()){
                m.clearJourney();m.clearPin();m.follow=false
                m.mode=if(circuit)Mode.WALK else Mode.TRANSIT
                m.depart=if(circuit)null else d.heure
                m.origin=Stopover(d.source,d.origine)
                m.destination=if(circuit)Stopover("Retour au départ",d.origine)
                    else r.choix.first().place.let{Stopover(it.name,it.point)}
                m.journey=j;m.page=Page.MAP;m.showRoute()
            }
        }
        when(r.bouton){
            IntentAnjou.CRUES -> Action("Consulter les crues",R.drawable.i_info){m.hydro.open()}
            IntentAnjou.AGENDA -> Action("Agenda et travaux",R.drawable.i_calendar_days){m.page=Page.AGENDA}
            IntentAnjou.EPOQUES -> Action("Au fil du temps",R.drawable.i_rotate_ccw){m.page=Page.EPOQUES}
            IntentAnjou.TRAM -> Action("Suivi Irigo",R.drawable.i_bus,primary=false){m.world.showCars()}
            else -> Unit
        }
    }
    r.choix.forEachIndexed{i,p->
        Column(Modifier.fillMaxWidth().clip(round).background(panel).padding(bottom=8.dp)){
            val label=(if(circuit)"${i+1} · " else "")+p.place.name
            Item(categoryIcon(p.place.category),label,p.detail){m.details(p.place)}
            Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(horizontal=12.dp),
                horizontalArrangement=Arrangement.spacedBy(8.dp)){
                Token("Sur la carte",R.drawable.i_map_pin){m.mark(p.place)}
                Token(if(circuit)"Rejoindre cette étape" else "Itinéraire",R.drawable.i_route){
                    m.mode=when{
                        r.bouton==IntentAnjou.TRAM -> Mode.TRANSIT
                        comprendre(d.phrase).type==IntentAnjou.STATIONNEMENT -> Mode.CAR
                        else -> Mode.WALK
                    }
                    m.depart=null
                    m.station(Stopover(p.place.name,p.place.point),Target.DESTINATION)
                    m.origin=Stopover(if(circuit&&i>0)r.choix[i-1].place.name else d.source,p.depart?:d.origine)
                }
            }
        }
    }
}
