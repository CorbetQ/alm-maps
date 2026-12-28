package fr.angersloire.carte

import android.content.Intent
import android.provider.CalendarContract
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.*
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.*
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.time.*
import java.time.format.DateTimeFormatter
import java.util.Locale

internal fun donnees(url:String,maximum:Int):ByteArray {
    val c=URL(url).openConnection() as HttpURLConnection
    try {
        c.connectTimeout=8500;c.readTimeout=16000;c.instanceFollowRedirects=false
        c.setRequestProperty("User-Agent","AngersLoireCarte/3.0 Android")
        check(c.responseCode==200 && c.contentLengthLong<=maximum)
        return c.inputStream.use { input->
            val result=java.io.ByteArrayOutputStream()
            val block=ByteArray(16384)
            while(true){
                val n=input.read(block)
                if(n<0)break
                check(result.size()+n<=maximum)
                result.write(block,0,n)
            }
            result.toByteArray()
        }
    } finally { c.disconnect() }
}

internal data class Evenement(val lieu:Place,val chantier:Boolean,val debut:Instant,val fin:Instant){
    fun barre(t:Instant)=chantier&&!t.isBefore(debut)&&t<fin&&
        lieu.info.contains("circulation interdite",true)&&!lieu.info.contains("sauf",true)
}

private fun agendaDu(jour:LocalDate,travaux:Boolean):List<Evenement>{
    val demain=jour.plusDays(1)
    val db=if(travaux)"data.angers.fr/api/explore/v2.1/catalog/datasets/info-travaux" else
        "public.opendatasoft.com/api/explore/v2.1/catalog/datasets/evenements-publics-openagenda"
    val zone=ZoneId.of("Europe/Paris")
    val a=jour.atStartOfDay(zone).toInstant()
    val b=demain.atStartOfDay(zone).toInstant()
    val champ=if(travaux)"title,description,address,startat,endat,geo_point_2d" else
        "title_fr,canonicalurl,location_name,location_city,location_coordinates,firstdate_begin,firstdate_end"
    val debut=if(travaux)"startat" else "firstdate_begin"
    val filtre=if(travaux)"startat < date'$demain' AND endat >= date'${jour.minusDays(1)}'" else
        "within_distance(location_coordinates,geom'POINT(-0.555 47.47)',20km) AND firstdate_begin >= date'${jour.minusDays(1)}' AND firstdate_begin < date'$demain'"
    val url="https://$db/records?limit=100&select=$champ&order_by=$debut%20asc&where="+URLEncoder.encode(filtre,"UTF-8")
    val rows=JSONObject(String(donnees(url,2_000_000),Charsets.UTF_8)).getJSONArray("results")
    val fmt=DateTimeFormatter.ofPattern("EEE d MMM · HH:mm",Locale.FRANCE).withZone(zone)
    return (0 until rows.length()).mapNotNull{j->
        val r=rows.getJSONObject(j)
        val p=r.optJSONObject(if(travaux)"geo_point_2d" else "location_coordinates")?:return@mapNotNull null
        val point=Geo(p.getDouble("lat"),p.getDouble("lon"))
        if(!point.inRegion())return@mapNotNull null
        val first=runCatching{Instant.parse(r.getString(debut))}.getOrNull()?:return@mapNotNull null
        val end=runCatching{Instant.parse(r.getString(if(travaux)"endat" else "firstdate_end"))}.getOrDefault(first)
        if(first>=b||end<a||(!travaux&&first<a))return@mapNotNull null
        val nom=r.getString(if(travaux)"title" else "title_fr")
        val adresse=if(travaux)r.optString("address") else r.optString("location_name")+" · "+r.optString("location_city")
        val source=if(travaux)"Ville d’Angers" else "OpenAgenda"
        val lien=if(travaux)"https://data.angers.fr/explore/dataset/info-travaux/" else
            r.optString("canonicalurl").takeIf{it.startsWith("https://openagenda.com/")}.orEmpty()
        val heure=fmt.format(first)+(if(end>first)" → "+fmt.format(end) else "")
        val lieu=Place("@${point.lat},${point.lon}",nom,point,if(travaux)"Travaux" else "Sortie",adresse,heure,
            info=if(travaux)r.optString("description") else "",website=lien,source=source)
        Evenement(lieu,travaux,first,end)
    }
}

internal class AgendaLocal(private val m:CarteModel){
    var jour by mutableStateOf(paris().toLocalDate())
    var sorties by mutableStateOf<List<Evenement>>(emptyList())
    var travaux by mutableStateOf<List<Evenement>>(emptyList())
    var recu by mutableLongStateOf(-1L)
    var eviter by mutableStateOf(m.prefs.getBoolean("eviterTravaux",false))
    var afficher by mutableStateOf(false)
    var filtre by mutableIntStateOf(0)
    val visibles get()=when(filtre){1->sorties;2->travaux;else->sorties+travaux}
    fun sync(){m.send("agenda",if(afficher)visibles.map{listOf(it.lieu.point.pair(),it.chantier)} else emptyList<Any>())}
    fun fermetures(date:ZonedDateTime):List<Geo>{
        if(!eviter||date.toLocalDate()!=jour||recu<0||instantMs()-recu>3600000)return emptyList()
        return travaux.filter{it.barre(date.toInstant())}.map{it.lieu.point}
    }
}
@Composable internal fun Agenda(m:CarteModel){
    val a=m.local
    var reload by remember{mutableIntStateOf(0)}
    var status by remember{mutableStateOf("")}
    val ctx=LocalContext.current
    val date=paris().toLocalDate()
    LaunchedEffect(date){if(a.jour<date)a.jour=date}
    LaunchedEffect(a.jour,reload){
        val d=a.jour
        status="";a.sorties=emptyList();a.travaux=emptyList();a.recu=-1;a.sync()
        val x=async(Dispatchers.IO){runCatching{agendaDu(d,false)}}
        val y=async(Dispatchers.IO){runCatching{agendaDu(d,true)}}
        val sorties=x.await().getOrNull()
        val travaux=y.await().getOrNull()
        a.sorties=sorties.orEmpty();a.travaux=travaux.orEmpty()
        if(travaux!=null)a.recu=instantMs()
        a.sync()
        status=listOf(if(sorties==null)"Agenda indisponible" else "${sorties.size} sorties",
            if(travaux==null)"Travaux indisponibles" else "${travaux.size} travaux",
            paris().format(DateTimeFormatter.ofPattern("HH:mm"))).joinToString(" · ")
    }
    Column(Modifier.fillMaxSize()){
        Header("Agenda et travaux",{m.back()}){Tool(R.drawable.i_rotate_ccw,"Actualiser"){reload++}}
        LazyColumn(contentPadding=PaddingValues(16.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
            item{
                Row(Modifier.horizontalScroll(rememberScrollState()),horizontalArrangement=Arrangement.spacedBy(6.dp)){
                    repeat(7){i->
                        val d=date.plusDays(i.toLong())
                        Token(if(i==0)"Aujourd’hui" else d.format(DateTimeFormatter.ofPattern("EEE d",Locale.FRANCE)),R.drawable.i_calendar_days,d==a.jour){a.jour=d}
                    }
                }
            }
            item{Label("Premières séances OpenAgenda à 20 km du centre et travaux publiés par la Ville d’Angers. Sélection limitée à 100 fiches par source. Vérifiez les horaires.",14,c=dim)}
            item{if(status.isBlank())CircularProgressIndicator() else Label(status,16,B)}
            item{
                Row(Modifier.horizontalScroll(rememberScrollState()),horizontalArrangement=Arrangement.spacedBy(6.dp)){
                    listOf("Tous","Sorties","Travaux").forEachIndexed{i,t->
                        Token(t,R.drawable.i_map_pin,i==a.filtre){a.filtre=i;a.sync()}
                    }
                }
            }
            item{Toggle("Repères sur la carte","Violet pour les sorties, orange pour les travaux. Carte détaillée uniquement.",a.afficher){a.afficher=it;a.sync()}}
            if(a.afficher)item{Action("Revenir à la carte",R.drawable.i_map){m.page=Page.MAP}}
            item{Toggle("Éviter les fermetures signalées","Voiture et vélo · ${a.fermetures(paris()).size} points exclus maintenant. Rayon de 10 m, valable une heure après chargement du jour choisi. Les déviations sur place priment.",a.eviter){
                a.eviter=it;m.prefs.edit().putBoolean("eviterTravaux",it).apply()
            }}
            items(a.visibles){e->
                val p=e.lieu
                Frame{
                    Label(p.name,18,B)
                    Label(p.address,15)
                    Label(p.hours,14,c=emerald)
                    if(p.info.isNotBlank())Label(p.info,14,c=rust)
                    Row(Modifier.horizontalScroll(rememberScrollState()),horizontalArrangement=Arrangement.spacedBy(5.dp)){
                        Token("Voir",R.drawable.i_map){m.mark(p)}
                        Token("Trajet",R.drawable.i_route){m.plan(p)}
                        if(!e.chantier)Token("Calendrier",R.drawable.i_calendar_days){
                            val add=Intent(Intent.ACTION_INSERT,CalendarContract.Events.CONTENT_URI).apply{
                                putExtra(CalendarContract.Events.TITLE,p.name)
                                putExtra(CalendarContract.Events.EVENT_LOCATION,p.address)
                                putExtra(CalendarContract.Events.DESCRIPTION,p.website)
                                putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME,e.debut.toEpochMilli())
                                if(e.fin>e.debut)putExtra(CalendarContract.EXTRA_EVENT_END_TIME,e.fin.toEpochMilli())
                            }
                            runCatching{ctx.startActivity(add)}.onFailure{m.notice="Aucun calendrier disponible."}
                        }
                        if(p.website.isNotBlank())Token(p.source,R.drawable.i_external_link){openLink(ctx,p.website)}
                    }
                }
            }
        }
    }
}
