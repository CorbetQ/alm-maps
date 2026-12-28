package fr.angersloire.carte

import android.util.Base64
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.foundation.background
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.*
import java.text.Normalizer
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.*
import org.json.JSONObject
import java.net.URL
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import javax.net.ssl.HttpsURLConnection
import kotlin.math.roundToInt

internal const val WEATHER_MAX_AGE=90*60L
internal fun localHour(epoch:Long):String=Instant.ofEpochSecond(epoch).atZone(ZoneId.of("Europe/Paris")).format(DateTimeFormatter.ofPattern("HH:mm"))
internal data class Weather(val city:String,val stamp:Long,val temperature:Double,val code:Int,val rain:Double,val wind:Double,val clouds:Int) {
    val label get()=when(code){
        0->"Ciel dégagé";1->"Peu nuageux";2->"Éclaircies";3->"Couvert"
        45,48->"Brouillard";in 51..57->"Bruine";66,67->"Pluie verglaçante"
        in 61..65->"Pluie";in 71..77,85,86->"Neige";in 80..82->"Averses"
        95,96,99->"Orage";else->"Temps variable"
    }
}
internal fun weatherAt(city:String,raw:String,now:Long):Weather {
    val x=JSONObject(raw).getJSONObject("current")
    return Weather(city,x.getLong("time"),x.getDouble("temperature_2m"),x.getInt("weather_code"),
        x.getDouble("precipitation"),x.getDouble("wind_speed_10m"),x.getInt("cloud_cover")).also{
        require(now-it.stamp in -900L..WEATHER_MAX_AGE && it.code in 0..99 && it.temperature in -65.0..65.0 &&
            it.clouds in 0..100 && it.rain in 0.0..500.0 && it.wind in 0.0..500.0)
    }
}
internal fun weatherUrl(city:Geo):String {
    require(city.inRegion())
    return "https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}"+
        "&current=temperature_2m,weather_code,precipitation,wind_speed_10m,cloud_cover&timeformat=unixtime"
}
internal fun request(url:String,limit:Int):ByteArray {
    val http=URL(url).openConnection() as HttpsURLConnection
    try {
        http.connectTimeout=6000;http.readTimeout=8000;http.instanceFollowRedirects=false
        http.setRequestProperty("User-Agent","AngersLoireCarte/"+BuildConfig.VERSION_NAME)
        check(http.responseCode==200 && http.contentLengthLong<=limit)
        return http.inputStream.use{src->
            val result=java.io.ByteArrayOutputStream()
            val block=ByteArray(8192)
            while(true){
                val n=src.read(block)
                if(n<0)break
                check(result.size()+n<=limit)
                result.write(block,0,n)
            }
            result.toByteArray()
        }
    }finally{http.disconnect()}
}

internal data class CarInfo(val id:String,val line:String,val model:String,val status:String,val destination:String,
    val next:String,val speed:Int?,val limit:Int?,val stamp:Long?,val atStop:Boolean=false) {
    val title get()=(if(line.isBlank())"Rame" else "Ligne $line")+" · "+id
    val heading get()=title+if(destination.isNotBlank())" → $destination" else ""
    val source get()=if(status=="live"&&stamp!=null)"Relevé de "+localHour(stamp) else "Simulation"
    val station get()=next.takeIf{it.isNotBlank()}?.let{
        if(atStop||status=="stop")"À quai · $it" else "Prochain arrêt · $it"
    }
    val description get()=listOfNotNull(
        when(status){"depot"->"Au dépôt";"layover"->"Au terminus";"deadhead"->"Haut-le-pied"
            else->null},station,
        speed?.let{"$it km/h"},limit?.let{"Limite $it km/h"}
    ).joinToString(" · ")
    val details get()=listOf(description,source).filter{it.isNotBlank()}.joinToString(" · ")
}
private val accentsTram=Regex("[^a-z0-9]+")
private fun cleTram(text:String)=Normalizer.normalize(text.lowercase(),Normalizer.Form.NFD).replace(accentsTram,"")
internal fun filtreRames(cars:List<CarInfo>,line:String,query:String,pinned:String?):List<CarInfo>{
    val key=cleTram(query)
    return cars.filter{r->
        (line.isBlank()||r.line==line) && (key.isEmpty()||r.id.contains(key)||
            cleTram(r.destination).contains(key)||cleTram(r.next).contains(key))
    }.sortedWith(compareBy<CarInfo>{it.id!=pinned}.thenBy{it.status=="depot"}.thenBy{it.line}.thenBy{it.id})
}
private fun JSONObject.field(key:String)=if(isNull(key))"" else getString(key).take(100)
internal fun parseCars(o:JSONObject):List<CarInfo>{
    val cars=o.getJSONArray("trains")
    require(cars.length()<=100)
    return List(cars.length()){i->
        val r=cars.getJSONObject(i)
        CarInfo(r.field("id"),r.field("line"),r.field("model"),r.field("status"),r.field("destination"),
            r.field("stop").ifBlank{r.field("nextStop")},
            if(r.isNull("speed"))null else r.getDouble("speed").roundToInt(),
            if(r.isNull("limit"))null else r.getInt("limit"),if(r.isNull("timestamp"))null else r.getLong("timestamp"),
            r.field("stop").isNotBlank())
    }
}
internal class Confluences(val m:CarteModel){
    var light by mutableStateOf(m.prefs.getString("lightMode","auto")?:"auto")
    var weatherOn by mutableStateOf(m.prefs.getBoolean("localWeather",true))
    var live by mutableStateOf(m.prefs.getBoolean("irigoLive",true))
    var gpsCity by mutableStateOf("")
    val city get()=gpsCity.takeIf{m.locationOn&&it.isNotEmpty()}?:m.city
    var weather by mutableStateOf<Weather?>(null)
    var reading by mutableStateOf(false)
    var refresh by mutableIntStateOf(0)
    var trains by mutableStateOf(emptyList<CarInfo>())
    var selected by mutableStateOf<CarInfo?>(null)
    var waitingForLive by mutableStateOf(false)
    var paused by mutableStateOf(false)
    var tramLine by mutableStateOf("")
    var tramQuery by mutableStateOf("")
    var refreshingCars by mutableStateOf(false)
    var carsRefresh by mutableIntStateOf(0)
    private var sequence=0
    private var awaiting=false
    var available by mutableStateOf(false)
    var simulated by mutableStateOf(true)
    var serviceDate by mutableStateOf("")
    var tramFrom=Page.MAP
    var forcePending=false
    val townCenters by lazy{
        val rows=m.app.assets.open("atlas/data/territoire.json").bufferedReader().use{JSONObject(it.readText())}.getJSONArray("cities")
        (0 until rows.length()).associate{ i->
            val row=rows.getJSONObject(i);val q=row.getJSONArray("center")
            row.getString("name") to Geo(q.getDouble(1),q.getDouble(0))
        }
    }
    fun snapshot(data:JSONObject){
        // Les réponses de la WebView sont asynchrones. Un état antérieur
        // au dernier geste ne doit pas annuler ou rétablir son suivi.
        if(awaiting&&data.optInt("sequence",-1)!=sequence)return
        awaiting=false
        val complete=data.optBoolean("complete",true)
        val cars=parseCars(data)
        if(complete)available=true
        val wasSimulated=simulated
        simulated=data.optBoolean("simulated",true)
        if(selected!=null&&wasSimulated!=simulated){
            m.notice=if(simulated)"Relevés indisponibles. Suivi arrêté, retour à la simulation."
                     else "Positions Irigo reçues. Sélectionnez une rame du réseau réel."
        }
        serviceDate=data.field("date")
        val id=data.field("follow")
        waitingForLive=selected?.status=="live"&&data.field("waiting")==selected?.id
        if(waitingForLive){
            if(complete&&m.page==Page.TRAMWAY)trains=cars
            return
        }
        if(id.isBlank()&&selected!=null&&wasSimulated==simulated&&selected?.status=="live")
            m.notice="Le relevé de cette rame a expiré. Choisissez une autre rame dans Irigo."
        selected=cars.firstOrNull{it.id==id && id.isNotBlank()}
        paused=selected!=null&&data.optBoolean("paused")
        if(selected!=null)m.follow=false
        if(complete&&m.page==Page.TRAMWAY)trains=cars
    }
    fun showCars(){
        if(selected!=null) m.assistant.rame3d=true
        tramFrom=m.page
        if(m.layers["trams"]!=true){m.layers=m.layers+("trams" to true);m.settings()}
        available=false;trains=emptyList();awaiting=false
        m.page=Page.TRAMWAY
    }
    private fun command(car:CarInfo?,resume:Boolean=false){
        awaiting=true
        sequence++
        paused=false
        m.send("followTram",listOf(car?.id,sequence,car?.status!="live",resume))
    }
    fun recenter(){selected?.let{command(it,true)}}
    fun track(car:CarInfo?){
        if(car!=null){
            m.assistant.stop()
            if(m.guiding){m.notice="Arrêtez le guidage avant de suivre une rame.";return}
            m.clearJourney()
            m.clearPin();m.follow=false;m.page=Page.MAP
        }
        waitingForLive=false;selected=car;command(car)
    }
    fun ambiance(){
        val v=weather?.takeIf{weatherOn&&it.city==city}
        m.send("ambiance",listOf(if(m.dark&&light=="auto")"night" else light,v?.code?:0,v?.rain?:0,v?.wind?:0,v?.clouds?:0))
    }
    suspend fun updateWeather(name:String,force:Boolean){
        val pos=withContext(Dispatchers.IO){townCenters[name]}?:return
        val key="meteo.$name"
        val now=System.currentTimeMillis()/1000
        val last=m.prefs.getString(key,null)?.let{runCatching{weatherAt(name,it,now)}.getOrNull()}
        weather=last
        if(!force && last!=null && now-last.stamp<900)return
        reading=true
        try{
            val raw=withContext(Dispatchers.IO){request(weatherUrl(pos),32768).toString(Charsets.UTF_8)}
            val fresh=weatherAt(name,raw,now)
            if(weatherOn&&name==city){
                m.prefs.edit().putString(key,raw).apply()
                weather=fresh
            }
        }catch(e:CancellationException){throw e}
        catch(_:Exception){if(force)m.notice="Météo indisponible. Le cycle solaire reste actif."}
        finally{reading=false}
    }
}
@Composable internal fun Feed(m:CarteModel){
    val f=m.world
    val owner=LocalLifecycleOwner.current
    if(!m.mapReady)return
    val city=f.city
    LaunchedEffect(owner,city,f.weatherOn,f.refresh,m.mapVersion){
        if(!f.weatherOn||f.weather?.city!=city)f.weather=null
        if(!f.weatherOn||city.isBlank())return@LaunchedEffect
        var force=f.forcePending
        owner.lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED){
            delay(950)
            while(isActive){f.updateWeather(city,force);force=false;f.forcePending=false;delay(15*60*1000L)}
        }
    }
    LaunchedEffect(f.weather,city,f.light,f.weatherOn,m.mapVersion){f.ambiance()}
    val tracking=m.page==Page.TRAMWAY||f.selected!=null
    val enabled=m.layers["trams"]==true&&f.live
    val assistantOuvert=m.page==Page.TRAMWAY&&!m.assistant.rame3d||m.assistant.suivi!=null
    val watching=tracking||assistantOuvert||(m.page==Page.MAP&&!m.walk&&!m.classic)
    LaunchedEffect(owner,m.mapVersion,watching,assistantOuvert,enabled,f.carsRefresh){
        if(!enabled){m.send("positions",null);return@LaunchedEffect}
        if(!watching)return@LaunchedEffect
        owner.lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED){
            if(m.page==Page.MAP&&f.selected==null&&!assistantOuvert)delay(1200)
            while(isActive){
                f.refreshingCars=true
                try{
                    val (data,vehicles)=withContext(Dispatchers.IO){
                        val body=request("https://ara-api.enroute.mobi/irigo/gtfs/vehicle-positions",1024*1024)
                        val readings=if(assistantOuvert)
                            runCatching{DirectIrigo.positions(body,System.currentTimeMillis()/1000)}.getOrNull() else null
                        Base64.encodeToString(body,Base64.NO_WRAP) to readings
                    }
                    m.send("positions",data)
                    if(vehicles!=null)m.assistant.recevoir(vehicles)
                }catch(e:CancellationException){throw e}
                catch(_:Exception){
                    // Les relevés précédents restent valables pendant 90 s.
                    // La WebView les retire ensuite selon leur horodatage.
                }finally{f.refreshingCars=false}
                if(m.page==Page.TRAMWAY||f.selected!=null)m.send("trams",m.page==Page.TRAMWAY)
                delay(15_000)
            }
        }
    }
    LaunchedEffect(owner,m.page,tracking,m.mapVersion,f.simulated){
        if(tracking)owner.lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED){
            while(isActive){
                m.send("trams",m.page==Page.TRAMWAY)
                delay(if(!f.simulated)5000L else if(m.page==Page.TRAMWAY)2500L else 1000L)
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable internal fun Atmosphere(m:CarteModel){
    val f=m.world
    Frame {
        Heading("Lumière et météo")
        FlowRow(horizontalArrangement=Arrangement.spacedBy(6.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){
            for((key,title) in listOf("auto" to "Auto","day" to "Jour","night" to "Nuit")){
                Token(title,when(key){"day"->R.drawable.i_eye;"night"->R.drawable.i_star;else->R.drawable.i_clock},f.light==key){
                    f.light=key;m.prefs.edit().putString("lightMode",key).apply()
                }
            }
        }
        Label(if(m.dark)"En mode auto, le thème sombre active la nuit sur la carte. Choisissez Jour pour retrouver la lumière du jour." else "En mode auto, la lumière suit le soleil à Angers, même hors connexion.",15,c=dim)
        Toggle("Météo locale","Open-Meteo reçoit le centre de la commune. La position GPS reste sur ce téléphone.",f.weatherOn){
            f.weatherOn=it;m.prefs.edit().putBoolean("localWeather",it).apply()
        }
        if(f.weatherOn){
            val w=f.weather?.takeIf{it.city==f.city}
            val caption=when{
                f.city.isBlank()->"Hors territoire"
                w!=null->"${w.label} · ${w.temperature.roundToInt()} °C · Vent ${w.wind.roundToInt()} km/h"
                f.reading->"Actualisation…"
                else->"Conditions indisponibles"
            }
            Label(f.city.ifBlank{"Météo"},17,B)
            Label(caption,16,S,emerald)
            if(w!=null)Label("Estimation Open-Meteo à ${localHour(w.stamp)} · CC BY 4.0",14,c=dim)
            Action("Actualiser la météo",R.drawable.i_refresh_cw,Modifier.fillMaxWidth(),false,!f.reading){f.forcePending=true;f.refresh++}
        }
    }
}
@Composable internal fun TramItem(m:CarteModel){
    if(!m.basic) {
        Item(R.drawable.i_train_front,"Suivre une rame","Tramways 3D · Lignes A, B et C"){m.assistant.rame3d=true;m.world.showCars()}
        if(m.page==Page.ROUTE)Item(R.drawable.i_bus,"Assistant Irigo","Bus et trams · Prochains passages et rappels"){m.assistant.rame3d=false;m.world.showCars()}
    }
}
@OptIn(ExperimentalLayoutApi::class)
@Composable internal fun TramBoard(m:CarteModel){
    val f=m.world
    var timeout by remember{mutableStateOf(false)}
    LaunchedEffect(f.available){if(!f.available){delay(12000);timeout=true}}
    val line=f.tramLine
    val current=f.selected?.id
    val visible=remember(f.trains,line,f.tramQuery,current){filtreRames(f.trains,line,f.tramQuery,current)}
    Column(Modifier.fillMaxSize()){
        Header("Suivre une rame",{m.back()}){
            Tool(R.drawable.i_route,"Calculer un trajet Irigo"){
                if(m.mode!=Mode.TRANSIT){m.clearJourney();m.mode=Mode.TRANSIT}
                if(m.origin==null)m.origin=m.fix?.let{Stopover("Ma position",it.point)}
                m.page=Page.ROUTE
            }
        }
        LazyColumn(Modifier.fillMaxWidth(),contentPadding=PaddingValues(14.dp,6.dp,14.dp,28.dp),
            verticalArrangement=Arrangement.spacedBy(9.dp)){
            item("filtres"){
                Column(verticalArrangement=Arrangement.spacedBy(8.dp)){
                    FlowRow(horizontalArrangement=Arrangement.spacedBy(4.dp),verticalArrangement=Arrangement.spacedBy(4.dp)){
                        for(l in listOf("","A","B","C")){
                            Token(l.ifEmpty{"Toutes"},R.drawable.i_train_front,l==line){f.tramLine=l}
                        }
                    }
                    OutlinedTextField(f.tramQuery,{f.tramQuery=it.take(56)},Modifier.fillMaxWidth(),singleLine=true,
                        label={Text(if(LocalDensity.current.fontScale>1.3f)"Filtrer" else "Nº, arrêt ou direction")},shape=medium,
                        leadingIcon={Pic(R.drawable.i_search)},trailingIcon={
                            if(f.tramQuery.isNotEmpty())Tool(R.drawable.i_x,"Effacer la recherche"){f.tramQuery=""}
                        })
                    Toggle("Positions Irigo",when{
                        !f.live->"Simulation seule"
                        f.simulated&&f.refreshingCars->"Recherche de relevés…"
                        f.simulated->"Sans relevé récent · Simulation GTFS"
                        else->"Actualisation toutes les 15 s · Relevés de moins de 90 s"
                    },f.live){
                        f.live=it;m.prefs.edit().putBoolean("irigoLive",it).apply()
                    }
                    if(f.available&&f.simulated)Label("Service simulé du "+f.serviceDate.split("-").reversed().joinToString("/"),14,c=dim)
                    val scope=if(line.isEmpty())"Toutes les lignes" else "Ligne $line"
                    val result=when{
                        f.waitingForLive&&visible.isEmpty()->"En attente du prochain relevé"
                        !f.available&&timeout->"Réseau indisponible. Revenez à la carte pour réessayer."
                        !f.available->"Chargement…"
                        visible.isNotEmpty()->"${visible.size} rame"+(if(visible.size>1)"s" else "")+" · Touchez pour suivre"
                        f.tramQuery.isNotBlank()->"Aucune rame trouvée"
                        f.simulated->"Aucune rame simulée en ce moment"
                        else->"Aucun relevé récent pour cette ligne"
                    }
                    Row(Modifier.heightIn(min=48.dp),verticalAlignment=Alignment.CenterVertically){
                        Label("$scope · $result",15,S,mod=Modifier.weight(1f).semantics{liveRegion=LiveRegionMode.Polite})
                        if(f.live&&!f.refreshingCars)Tool(R.drawable.i_refresh_cw,"Actualiser les positions Irigo"){f.carsRefresh++}
                    }
                }
            }
            items(visible,key={"rame-"+it.id}){r->
                Item(if(r.id==current)R.drawable.i_locate_fixed else R.drawable.i_train_front,r.heading,
                    (if(r.id==current)"Suivi en cours · " else "")+r.details+" · "+r.model){f.track(r)}
            }
        }
    }
}

@Composable internal fun Tracking(m:CarteModel,car:CarInfo){
    val f=m.world
    Column(Modifier.padding(horizontal=12.dp).fillMaxWidth().clip(medium).background(panel).padding(8.dp)){
        Row(verticalAlignment=Alignment.CenterVertically){
            Column(Modifier.weight(1f).padding(start=6.dp)){
                Label(car.title,16,B)
                Label(if(f.waitingForLive)"Signal en attente" else if(f.paused)"Carte libre" else car.source,14,S,emerald)
            }
            if(f.waitingForLive)Tool(R.drawable.i_refresh_cw,"Actualiser les positions Irigo"){f.carsRefresh++}
            else Tool(R.drawable.i_locate_fixed,"Recentrer sur la rame et reprendre le suivi",f.paused){f.recenter()}
            Tool(R.drawable.i_train_front,"Choisir une autre rame"){f.showCars()}
            Tool(R.drawable.i_x,"Arrêter le suivi du tramway"){f.track(null)}
        }
        if(car.destination.isNotBlank())Label("→ "+car.destination,16,B,mod=Modifier.padding(start=6.dp))
        val caption=if(f.waitingForLive)"Position masquée · "+car.source+" · reprise si la course est confirmée" else if(f.paused)"Recentrer pour reprendre · "+car.source else car.description
        if(caption.isNotBlank())Label(caption,14,c=dim,mod=Modifier.padding(start=6.dp))
    }
}
