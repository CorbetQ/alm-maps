package fr.angersloire.carte

import androidx.compose.runtime.*
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Semaphore
import kotlinx.coroutines.sync.withPermit
import org.json.JSONArray
import org.json.JSONObject
import java.net.URL
import java.util.Locale
import java.time.*
import java.time.format.DateTimeFormatter
import javax.net.ssl.HttpsURLConnection
import kotlin.math.*

internal data class Station(val id:String,val name:String,val river:String,val at:Geo?=null,val zero:Int?=null)
internal val stations=listOf(
    Station("M410191050","Basse-Chaîne","Maine",Geo(47.470105687,-.563072231)),
    Station("M410191040","Haute-Chaîne","Maine",Geo(47.477437234,-.554044115)),
    Station("L870001010","Les Ponts-de-Cé","Loire",Geo(47.418661535,-.52167928),15330),
    Station("M501421020","Soulaines-sur-Aubance","Aubance",Geo(47.375303825,-.507170137),21030),
    Station("M073061010","Cheffes","Sarthe"),
    Station("M156161010","Seiches-sur-le-Loir","Loir"),
    Station("M363091010","Chambellay","Mayenne"),
    Station("L800001020","Saumur","Loire"),
    Station("M530001010","Montjean","Loire"),
    Station("M612001010","Ancenis","Loire")
).associateBy{it.id}
internal const val MINUTE=60000L
internal data class Level(val stamp:Long,val mm:Int,val hour:Int?,val curve:List<Int?>,val hub:Boolean=false){
    fun recent(now:Long)=now-stamp in -2*MINUTE..90*MINUTE
}
internal data class Stage(val id:Int,val group:String,val limits:Map<String,Int>)
internal fun metres(mm:Int)=String.format(Locale.FRANCE,"%.2f m",mm/1000.0)
internal fun waterTime(stamp:Long):String=Instant.ofEpochMilli(stamp).atZone(ZoneId.of("Europe/Paris")).format(DateTimeFormatter.ofPattern("dd/MM · HH:mm"))
internal fun stages(a:JSONArray)=List(a.length()){i->
    val x=a.getJSONObject(i)
    val ids=x.getJSONArray("stations")
    val limits=List(ids.length()){k->ids.getJSONArray(k).let{it.getString(0) to it.getInt(1)}}.toMap()
    require(limits.size==2&&stations.keys.containsAll(limits.keys))
    Stage(x.getInt("id"),x.getString("group"),limits)
}
// Échelles locales, hauteurs simultanées requises. Ne jamais associer deux bassins par proximité.
internal fun synchronised(stage:Stage,levels:Map<String,Level>,now:Long):Boolean{
    val pair=stage.limits.keys.map{levels[it]?.takeIf{l->l.recent(now)}?:return false}
    return pair.size==2&&abs(pair.first().stamp-pair.last().stamp)<=30*MINUTE
}
internal fun flooded(stages:List<Stage>,levels:Map<String,Level>,now:Long):List<Stage> =
    stages.filter{s->synchronised(s,levels,now)&&s.limits.all{(k,h)->levels.getValue(k).mm>=h}}
        .groupBy{it.group}.values.map{items->items.maxBy{it.limits.values.sum()}}

internal fun readGauge(s:JSONObject,id:String,now:Long):Level?{
    if(s.optString("CdStationHydro")!=id||s.optString("GrdSerie")!="H")return null
    val obs=s.optJSONArray("ObssHydro")?:return null
    val values=sortedMapOf<Long,Int>()
    for(i in 0 until obs.length()){
        val p=obs.optJSONArray(i)?:continue
        val t=p.optLong(0)
        if(t !in now-48*60*MINUTE..now+2*MINUTE)continue
        val h=p.optDouble(1)
        if(h.isFinite()&&h in -10.0..30.0)values[t]=(1000*h).roundToInt()
    }
    return makeLevel(values,false)
}
private fun makeLevel(values:java.util.SortedMap<Long,Int>,hub:Boolean):Level?{
    if(values.isEmpty())return null
    val last=values.lastKey()
    val mm=values.getValue(last)
    val curve=List(25){i->
        val stamp=last-(24-i)*60*MINUTE
        values.keys.minByOrNull{abs(it-stamp)}?.takeIf{abs(it-stamp)<=20*MINUTE}?.let{values[it]}
    }
    return Level(last,mm,curve[23]?.let{mm-it},curve,hub)
}
// En production le chemin sans /index.php renvoie une redirection HTTP 302.
// Utiliser directement la cible officielle et ne pas suivre de redirection arbitraire.
private const val OBSERVATIONS="https://www.vigicrues.gouv.fr/services/observations.json/index.php"
private const val HUB="https://hubeau.eaufrance.fr/api/v2/hydrometrie/observations_tr?code_entite="
internal fun hubLevels(data:JSONArray,now:Long):Map<String,Level>{
    val tables=stations.keys.associateWith{sortedMapOf<Long,Int>()}
    for(i in 0 until data.length()){
        val row=data.optJSONObject(i)?:continue
        if(row.optString("grandeur_hydro")!="H")continue
        val table=tables[row.optString("code_station")]?:continue
        val t=runCatching{Instant.parse(row.getString("date_obs")).toEpochMilli()}.getOrNull()?:continue
        if(t !in now-48*60*MINUTE..now+2*MINUTE)continue
        // Hub’Eau livre des millimètres, tandis que Vigicrues livre des mètres.
        val mm=row.optDouble("resultat_obs")
        if(mm.isFinite()&&mm in -10000.0..30000.0)table[t]=mm.roundToInt()
    }
    return tables.mapNotNull{(id,table)->makeLevel(table,true)?.let{id to it}}.toMap()
}
private fun service(url:String):JSONObject{
    val c=URL(url).openConnection() as HttpsURLConnection
    try{
        c.connectTimeout=4300;c.readTimeout=if(url.startsWith(HUB))14000 else 6500;c.useCaches=false;c.instanceFollowRedirects=false
        c.setRequestProperty("Accept","application/json")
        check(c.responseCode==200||c.responseCode==206)
        return c.inputStream.bufferedReader().use{reader->
            val buf=CharArray(8192)
            val text=StringBuilder()
            while(true){
                val n=reader.read(buf)
                if(n<0)break
                require(text.length+n<=1024*1024)
                text.append(buf,0,n)
            }
            JSONObject(text.toString())
        }
    }finally{c.disconnect()}
}
private suspend fun observations(current:Map<String,Level>,force:Boolean):Pair<Map<String,Level>,Int> = withContext(Dispatchers.IO){
    // L'index officiel donne la date de chaque dernier relevé. Éviter dix téléchargements à chaque cycle.
    val dates=mutableMapOf<String,Long>()
    if(current.isNotEmpty()&&!force)runCatching{
        val liste=service(OBSERVATIONS).getJSONObject("Observations").getJSONArray("ListeStation")
        for(i in 0 until liste.length()){
            val o=liste.getJSONObject(i)
            val id=o.optString("CdStationHydro")
            if(id in stations)dates[id]=o.optLong("DtObsHydro")
        }
    }
    val gate=Semaphore(3)
    val pairs=stations.keys.map{id->async{
        val stamp=dates[id]
        val old=current[id]
        if(old!=null&&!old.hub&&stamp==old.stamp)return@async id to old
        gate.withPermit{
            ensureActive()
            runCatching{
                val serie=service(OBSERVATIONS+"?CdStationHydro="+id+"&GrdSerie=H&FormatSortie=simple").getJSONObject("Serie")
                readGauge(serie,id,System.currentTimeMillis())?.let{id to it}
            }.getOrNull()
        }
    }}.awaitAll().filterNotNull()
    val next=current.toMutableMap()
    for((id,h)in pairs)if(h.stamp>=(current[id]?.stamp?:0L)||current.getValue(id).stamp>System.currentTimeMillis()+2*MINUTE)next[id]=h
    val now=System.currentTimeMillis()
    val seen=pairs.map{it.first}.toMutableSet()
    val missing=stations.keys.filter{it !in seen||next[it]?.recent(now)!=true}
    if(missing.isNotEmpty()){
        ensureActive()
        val spare=runCatching{
            val q=HUB+missing.joinToString(",")+"&grandeur_hydro=H&sort=desc&size=180&fields=code_station,date_obs,resultat_obs,grandeur_hydro"
            hubLevels(service(q).getJSONArray("data"),now)
        }.getOrDefault(emptyMap())
        for(id in missing){
            val h=spare[id]?:continue
            val old=next[id]
            if(old==null||old.stamp<h.stamp||old.stamp>now+2*MINUTE)next[id]=h
            seen.add(id)
        }
    }
    next.toMap() to seen.size
}

private const val PREVISIONS="https://www.vigicrues.gouv.fr/services/previsions.json/index.php"
private suspend fun projections(old:Map<String,Prevision>):Map<String,Prevision> = withContext(Dispatchers.IO){
    val now=System.currentTimeMillis()
    val liste=service(PREVISIONS).getJSONObject("Previsions").getJSONArray("ListeStation")
    val gate=Semaphore(2)
    (0 until liste.length()).mapNotNull{index->
        val s=liste.optJSONObject(index)?:return@mapNotNull null
        val id=s.optString("CdStationHydro")
        if(id !in stations)return@mapNotNull null
        async{
            val last=old[id]
            if(last!=null&&last.edition==s.optLong("DtObsHydro"))return@async id to last
            gate.withPermit{
                ensureActive()
                val forecast=runCatching{
                    val obj=service(PREVISIONS+"?CdStationHydro="+id+"&GrdSerie=H&FormatSortie=simple")
                    lirePrevision(obj.getJSONObject("Simul"),id,now)
                }.getOrNull()
                forecast?.let{id to it}
            }
        }
    }.awaitAll().filterNotNull().toMap()
}

internal class Hydro(private val m:CarteModel){
    var previsions by mutableStateOf<Map<String,Prevision>>(emptyMap())
    var indispoPrevisions by mutableStateOf(false)
    var exposition by mutableStateOf<Exposition?>(null)
    var favoris by mutableStateOf(m.prefs.getStringSet("stationsSauvees",emptySet()).orEmpty().toSet())
    var seuils by mutableStateOf(stations.keys.filter{m.prefs.contains("niveau.$it")}.associateWith{m.prefs.getInt("niveau.$it",0)})
    var alerterLieux by mutableStateOf(m.prefs.getBoolean("alerterZones",false))
    var episode by mutableStateOf<String?>(null)
    private val alertes=mutableSetOf<String>()
    private var alertesLieux=emptySet<String>()
    fun sauver(s:Station){
        favoris=if(s.id in favoris)favoris-s.id else favoris+s.id
        if(s.id !in favoris)seuil(s.id,null)
        m.prefs.edit().putStringSet("stationsSauvees",favoris).apply()
    }
    fun seuil(id:String,mm:Int?){
        val edit=m.prefs.edit()
        if(mm!=null){
            seuils=seuils+(id to mm)
            edit.putInt("niveau.$id",mm)
        }else{
            seuils=seuils-id
            edit.remove("niveau.$id")
        }
        edit.apply()
        alertes.remove(id)
        alerter()
    }
    fun suivreLieux(value:Boolean){
        alerterLieux=value
        if(!value)alertesLieux=emptySet()
        m.prefs.edit().putBoolean("alerterZones",value).apply()
    }
    private fun alerter(){
        if(!active)return
        for((id,limit) in seuils){
            val actuel=levels[id]?.takeIf{it.recent(now)}?:continue
            if(actuel.mm<limit)alertes.remove(id)
            else if(alertes.add(id))avertir(m,"Seuil personnel · "+stations.getValue(id).name,
                metres(actuel.mm)+" le "+waterTime(actuel.stamp)+" · consultez Vigicrues",true)
        }
    }
    suspend fun analyser(ids:List<Int>,route:Journey?,places:List<Place>){
        exposition=null
        if(ids.isEmpty()){if(preview==null)alertesLieux=emptySet();return}
        val result=withContext(Dispatchers.Default){
            runCatching{
                val polygones=ids.flatMap{id->m.app.assets.open("atlas/crues/$id.bin").use(::lireZones)}
                val croise=route!=null&&polygones.any{it.croise(route.points)}
                val concernes=places.filter{p->polygones.any{it.contient(p.point)}}.map{it.name}
                Exposition(croise,concernes)
            }.getOrDefault(Exposition(false,emptyList(),true))
        }
        exposition=result
        if(!result.erreur&&preview==null&&active&&alerterLieux){
            val lieux=result.favoris.toSet()
            if((lieux-alertesLieux).isNotEmpty())
                avertir(m,"Crue possible près de vos favoris","Vérifiez les consignes officielles sur Vigicrues.",true)
            alertesLieux=lieux
        }
    }
    var active by mutableStateOf(m.prefs.getBoolean("vigicrues",true))
    var levels by mutableStateOf<Map<String,Level>>(emptyMap())
    var scenarios by mutableStateOf<List<Stage>>(emptyList())
    var unavailable by mutableStateOf(false)
    var reading by mutableStateOf(false)
    var now by mutableLongStateOf(System.currentTimeMillis())
    var checked by mutableLongStateOf(0L)
    var count by mutableIntStateOf(0)
    var refresh by mutableIntStateOf(0)
    var preview by mutableStateOf<Stage?>(null)
    var focus by mutableStateOf<Station?>(null)
    var error by mutableStateOf(false)
    var pending by mutableStateOf(false)
    var from=Page.LAYERS
    private var revision=0
    private var sent:List<Any>?=null
    private var attempted=0L
    private var lastRefresh=0
    val live get()=if(active)flooded(scenarios,levels,now) else emptyList()
    fun open(){
        from=m.page
        m.page=Page.HYDRO
    }
    fun clear(){
        focus=null;preview=null;episode=null
        sync()
    }
    fun enable(value:Boolean){
        active=value
        if(!value)focus=null
        m.prefs.edit().putBoolean("vigicrues",value).apply()
        sync()
    }
    fun show(s:Station?=null,test:Stage?=null,histoire:String?=null){
        episode=histoire
        val area=when(test?.group){
            "loireAmont"->Geo(47.407,-.477)
            "loireAval"->Geo(47.392,-.666)
            else->Geo(47.497,-.559)
        }
        m.follow=false;m.clearPin();m.page=Page.MAP
        preview=test;focus=s
        sync()
        m.send("view",listOf((s?.at?:area).pair(),if(s==null).108 else 1.65,0,if(s!=null&&m.tilt).68 else 0,m.quiet))
    }
    fun sync(reset:Boolean=false){
        if(!m.mapReady||m.basic)return
        val ids=preview?.let{listOf(it.id)}?:live.map{it.id}
        val point=focus?.let{s->s.at?.pair()?.plus(levels[s.id]?.takeIf{it.recent(now)}?.let{metres(it.mm)}?:"Station")}?:emptyList<Any>()
        val v=listOf(ids,preview!=null,point)
        if(!reset&&!error&&sent==v)return
        sent=v
        pending=ids.isNotEmpty();error=false
        m.send("hydro",v+(++revision))
    }
    fun ack(reply:JSONArray){
        if(reply.optInt(0)!=revision)return
        pending=false;error=!reply.optBoolean(1)
    }
    suspend fun monitor(request:Int){
        now=System.currentTimeMillis()
        if(scenarios.isEmpty()){
            scenarios=withContext(Dispatchers.IO){runCatching{
                m.app.assets.open("atlas/crues/index.json").bufferedReader().use{stages(JSONArray(it.readText()))}
            }.getOrDefault(emptyList())}
            unavailable=scenarios.isEmpty()
        }
        sync()
        if(!active)return
        while(currentCoroutineContext().isActive){
            now=System.currentTimeMillis()
            sync()
            val force=lastRefresh!=request
            lastRefresh=request
            if(attempted==0L||instantMs()-attempted>=5*MINUTE||force&&instantMs()-attempted>=15000L){
                reading=true;attempted=instantMs()
                try{
                    coroutineScope{
                        val projection=async{runCatching{projections(previsions)}}
                        val (next,valid)=observations(levels,force)
                        levels=next;count=valid;checked=System.currentTimeMillis()
                        now=checked;sync();alerter()
                        val res=projection.await()
                        indispoPrevisions=res.isFailure
                        previsions=res.getOrElse{emptyMap()}
                    }
                }finally{
                    if(!currentCoroutineContext().isActive)attempted=0
                    reading=false
                }
            }else if(force)m.notice="Une consultation vient d’être lancée."
            delay(15000)
        }
    }
}
@Composable internal fun ObserveHydro(m:CarteModel){
    val lifecycle=LocalLifecycleOwner.current.lifecycle
    val h=m.hydro
    val active=h.active
    val refresh=h.refresh
    val ready=m.mapReady&&!m.basic
    val zones=h.preview?.let{listOf(it.id)}?:h.live.map{it.id}
    LaunchedEffect(zones,h.preview,m.journey,m.saved,m.directory,h.alerterLieux){
        h.analyser(zones,m.journey,if(zones.isEmpty())emptyList()else m.savedPlaces())
    }
    LaunchedEffect(lifecycle,active,ready,refresh){
        if(ready)lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED){
            h.monitor(refresh)
        }
    }
}
