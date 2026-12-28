package fr.angersloire.carte

import android.util.Base64
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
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
private fun request(url:String,limit:Int):ByteArray {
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
    val next:String,val speed:Int?,val limit:Int?,val stamp:Long?) {
    val title get()=(if(line.isBlank())"Rame" else "Ligne $line")+" · "+id
    val details get()=listOfNotNull(
        when(status){"depot"->"Au dépôt";"layover"->"Au terminus";"deadhead"->"Haut-le-pied"
            "stop"->"À quai";else->null},
        next.takeIf{it.isNotBlank()}?.let{if(status=="stop")it else "Vers $it"},
        speed?.let{"$it km/h"},limit?.let{"Limite $it km/h"},
        if(status=="live"&&stamp!=null)"Relevé de "+localHour(stamp) else "Simulation"
    ).joinToString(" · ")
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
            if(r.isNull("limit"))null else r.getInt("limit"),if(r.isNull("timestamp"))null else r.getLong("timestamp"))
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
        val cars=parseCars(data)
        available=true
        val wasSimulated=simulated
        simulated=data.optBoolean("simulated",true)
        if(selected!=null&&wasSimulated!=simulated){
            m.notice=if(simulated)"Relevés indisponibles. Suivi arrêté, retour à la simulation."
                     else "Positions Irigo reçues. Sélectionnez une rame du réseau réel."
        }
        serviceDate=data.field("date")
        val id=data.field("follow")
        if(id.isNotBlank()){
            selected=cars.firstOrNull{it.id==id}
            if(selected!=null)m.follow=false
        }else selected=null
        if(m.page==Page.TRAMWAY)trains=cars
    }
    fun showCars(){
        tramFrom=m.page
        if(m.layers["trams"]!=true){m.layers=m.layers+("trams" to true);m.settings()}
        available=false;trains=emptyList()
        m.page=Page.TRAMWAY
    }
    fun track(car:CarInfo?){
        if(car!=null){
            if(m.guiding){m.notice="Arrêtez le guidage avant de suivre une rame.";return}
            m.clearJourney()
            m.clearPin();m.follow=false;m.page=Page.MAP
        }
        selected=car;m.send("followTram",car?.id)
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
    val network=m.layers["trams"]==true&&tracking
    LaunchedEffect(owner,m.mapVersion,network,f.live){
        if(!network||!f.live){m.send("positions",null);return@LaunchedEffect}
        owner.lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED){
            while(isActive){
                try{
                    val data=withContext(Dispatchers.IO){
                        val body=request("https://ara-api.enroute.mobi/irigo/gtfs/vehicle-positions",1024*1024)
                        Base64.encodeToString(body,Base64.NO_WRAP)
                    }
                    m.send("positions",data)
                }catch(e:CancellationException){throw e}
                catch(_:Exception){m.send("positions",null)}
                delay(35_000)
            }
        }
    }
    LaunchedEffect(owner,m.page,tracking,m.mapVersion){
        if(tracking)owner.lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED){
            while(isActive){m.send("trams",m.page==Page.TRAMWAY);delay(if(m.page==Page.TRAMWAY)2500L else 1000L)}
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
    if(!m.basic) Item(R.drawable.i_train_front,"Suivre une rame","Lignes A, B et C · Positions Irigo et simulation"){m.world.showCars()}
}
@OptIn(ExperimentalLayoutApi::class)
@Composable internal fun TramBoard(m:CarteModel){
    val f=m.world
    var timeout by remember{mutableStateOf(false)}
    LaunchedEffect(f.available){if(!f.available){delay(12000);timeout=true}}
    var line by rememberSaveable{mutableStateOf("")}
    Section("Suivre une rame",m){
        Toggle("Positions Irigo","Consulter les relevés GTFS-RT toutes les 35 secondes pendant le suivi.",f.live){
            f.live=it;m.prefs.edit().putBoolean("irigoLive",it).apply()
        }
        val visible=f.trains.filter{line.isEmpty()||it.line==line}
        Frame {
            Heading(when{
                !f.available&&timeout->"Réseau indisponible"
                !f.available->"Chargement des rames…"
                !f.simulated->"Positions Irigo"
                else->"Simulation GTFS"
            })
            if(timeout&&!f.available)Label("Revenez à la carte pour relancer le chargement de l’atlas.",15,c=dim)
            if(f.available) Label(if(f.simulated)
                (if(f.live)"Aucune position récente reçue. " else "")+"Service simulé du ${f.serviceDate.split("-").reversed().joinToString("/")}. Vitesses estimées."
                else "Relevés de moins de 90 secondes. Certaines rames peuvent manquer.",15,c=dim)
            FlowRow(horizontalArrangement=Arrangement.spacedBy(6.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){
                for(l in listOf("","A","B","C")){
                    Token(l.ifEmpty{"Toutes"},R.drawable.i_train_front,l==line){line=l}
                }
            }
            if(f.available){
                val scope=if(line.isEmpty())"Toutes les lignes" else "Ligne $line"
                val result=when{
                    visible.isNotEmpty()->"${visible.size} rame"+(if(visible.size>1)"s" else "")+" · Touchez une fiche pour la suivre."
                    f.simulated->"Aucune rame simulée en ce moment. Choisissez Toutes pour voir le dépôt."
                    else->"Aucun relevé récent pour cette ligne. Des rames peuvent circuler."
                }
                Label("$scope · $result",15,S)
            }
        }
        for(r in visible.sortedWith(compareBy<CarInfo>{it.status=="depot"}.thenBy{it.line}.thenBy{it.id})){
            key(r.id){
                Item(R.drawable.i_train_front,r.title+(if(r.destination.isBlank())"" else " → "+r.destination),
                    r.model+" · "+r.details){f.track(r)}
            }
        }
    }
}
@Composable internal fun Tracking(m:CarteModel,car:CarInfo){
    Row(Modifier.fillMaxWidth().padding(horizontal=12.dp),verticalAlignment=Alignment.CenterVertically){
        Frame(Modifier.weight(1f)){
            Row(verticalAlignment=Alignment.CenterVertically){
                Column(Modifier.weight(1f)){
                    Label(car.title,17,B)
                    Label(car.details,14,S,emerald)
                }
                Tool(R.drawable.i_train_front,"Choisir une autre rame"){m.world.track(null);m.world.showCars()}
                Tool(R.drawable.i_x,"Arrêter le suivi du tramway"){m.world.track(null)}
            }
        }
    }
}
