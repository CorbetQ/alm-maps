package fr.angersloire.carte

import android.app.Application
import android.content.Context
import android.os.SystemClock
import androidx.compose.runtime.*
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.*
import java.time.ZoneId
import java.time.ZonedDateTime
import java.io.File
import kotlin.math.*

data class Stopover(val name:String,val point:Geo)
val categories=listOf("Restaurants","Parcs","Commerces","Culture","Cafés","Patrimoine","Loisirs","Santé","Hébergement","Transports","Services","Adresses")
val layerNames=linkedMapOf("pins" to "Lieux remarquables","labels" to "Noms des rues","buildings" to "Bâtiments","roofs" to "Toitures détaillées","trees" to "Arbres","relief" to "Relief LiDAR","trams" to "Tramways","contact" to "Lignes aériennes","furniture" to "Mobilier urbain","bikes" to "Voies cyclables","photo" to "Vue aérienne IGN","cutaway" to "Coupe des tunnels")
fun paris():ZonedDateTime=ZonedDateTime.now(ZoneId.of("Europe/Paris"))
fun instantMs()=SystemClock.elapsedRealtime()

class CarteModel(val app:Application): AndroidViewModel(app) {
    val prefs=app.getSharedPreferences("preferences",Context.MODE_PRIVATE)
    private var nav by mutableLongStateOf(Navigation().bits)
    private val navigation get()=Navigation(nav)
    private fun transition(intent:IntentCarte,arg:Int=0){nav=navigation.next(intent,arg).bits}
    var page:Page
        get()=navigation.page
        set(value){transition(IntentCarte.OUVRIR,value.ordinal)}
    val target get()=navigation.target
    val picking get()=navigation.picking
    var walk:Boolean
        get()=navigation.walk
        set(value){nav=navigation.next(IntentCarte.RUE,value).bits}
    val classic get()=navigation.classic
    var follow:Boolean
        get()=navigation.follow
        set(value){nav=navigation.next(IntentCarte.SUIVRE,value).bits}
    fun panneaux(focus:Boolean)=ApplicationNative.panneaux(nav,basic,mapReady,focus,
        journey!=null,pin!=null,world.selected!=null)
    var query by mutableStateOf("")
    var questionAnjou by mutableStateOf("")
    var category by mutableStateOf<String?>(null)
    var selected by mutableStateOf<Place?>(null)
    var pin by mutableStateOf<Place?>(null)
    var center by mutableStateOf(centre)
    var scale by mutableDoubleStateOf(1.0)
    var angle by mutableDoubleStateOf(.16)
    var city by mutableStateOf("Angers")
    var tilt by mutableStateOf(true)
    var mapReady by mutableStateOf(false)
    var mapFailed by mutableStateOf(false)
    var basic by mutableStateOf(prefs.getBoolean("planSimple",false))
    var camera by mutableStateOf<Camera?>(null)
    var vulkan by mutableStateOf(prefs.getBoolean("vulkan",
        BuildConfig.APPLICATION_ID.endsWith(".vulkan") ||
            app.packageManager.hasSystemFeature("android.hardware.vulkan.version",0x00400000)))
    val laboDisponible = BuildConfig.DEBUG && BuildConfig.APPLICATION_ID.endsWith(".vulkan")
    var bancId by mutableStateOf<String?>(null)
    fun lancerBanc(id:String?=null){
        if(!laboDisponible)return
        bancId=id?.takeIf{it.matches(Regex("[A-Za-z0-9_-]{1,64}"))}?:java.util.UUID.randomUUID().toString()
        sink=null
        mapReady=false
    }
    var gpuStatus by mutableStateOf("")
    fun choisirVulkan(on:Boolean){
        if(vulkan==on)return
        vulkan=on
        prefs.edit().putBoolean("vulkan",on).apply()
        gpuStatus=""
        reload()
    }
    var mapVersion by mutableIntStateOf(0)
    var locationOn by mutableStateOf(false)
    var fix by mutableStateOf<Fix?>(null)
    var locating by mutableStateOf(false)
    var directory by mutableStateOf<Places?>(null)
    var directoryError by mutableStateOf(false)
    var saved by mutableStateOf(prefs.getStringSet("saved",prefs.getStringSet("favoris",emptySet())).orEmpty().toSet())
    var appearance by mutableStateOf(Appearance.entries.find{it.name==prefs.getString("appearance",null)}?:Appearance.SYSTEM)
        private set
    var dark by mutableStateOf(false)
    fun chooseAppearance(mode:Appearance){
        appearance=mode
        prefs.edit().putString("appearance",mode.name).apply()
    }
    var high by mutableStateOf(prefs.getBoolean("high",prefs.getBoolean("contraste",false)))
    var big by mutableStateOf(prefs.getBoolean("big",prefs.getBoolean("grand",false)))
    var quiet by mutableStateOf(prefs.getBoolean("quiet",false))
    var speech by mutableStateOf(prefs.getBoolean("speech",prefs.getBoolean("voix",false)))
    var layers by mutableStateOf(layerNames.keys.associateWith{prefs.getBoolean(it,it !in setOf("bikes","photo","cutaway"))})
    var notice by mutableStateOf<String?>(null)
    var origin by mutableStateOf<Stopover?>(null)
    var destination by mutableStateOf<Stopover?>(null)
    var mode by mutableStateOf(Mode.WALK)
    var depart by mutableStateOf<ZonedDateTime?>(null)
    var journey by mutableStateOf<Journey?>(null)
    var pending by mutableStateOf(false)
    var error by mutableStateOf<String?>(null)
    var guiding by mutableStateOf(false)
    var progress by mutableStateOf<Progress?>(null)
    internal val world=Confluences(this)
    internal val hydro=Hydro(this)
    internal val assistant=AssistantIrigo(this)
    internal val local=AgendaLocal(this)
    internal val packs=PackStore(app)
    internal var season by mutableStateOf(prefs.getString("season","auto")?:"auto")
    val reports=ReportLibrary(app,viewModelScope){notice=it}
    var release by mutableStateOf<ReleaseInfo?>(null)
    var downloaded by mutableStateOf<File?>(null)
    var updateInfo by mutableStateOf("")
    var updating by mutableStateOf(false)
    var updatePercent by mutableIntStateOf(0)
    val around get()=fix?.point?:center
    var sink:((String,Any?)->Unit)?=null
    var askLocation:()->Unit={}
    var say:(String)->Unit={}
    private var requestingStart=false
    private var guide:Guidance?=null
    private var calculator:Job?=null
    private var lastRecalc=0L
    private var announced=""
    internal val roads by lazy {app.assets.open("routes.bin").use{Routes(it,app.assets.open("mobilite.bin"))}}
    internal val transit by lazy {app.assets.open("irigo.bin").use{Irigo(it)}}
    private var anciens:AnciensFavoris?=null
    init {
        viewModelScope.launch {
            val previous=saved
            val (places,backup)=withContext(Dispatchers.IO){
                val places=runCatching{app.assets.open("lieux.bin").use{Places(it)}}.getOrNull()
                val backup=if(places!=null&&previous.any{!it.startsWith("@")&&places.byId(it)==null})
                    runCatching{app.assets.open("favoris-100.json").bufferedReader().use{AnciensFavoris(it.readText(),places)}}.getOrNull()
                    else null
                places to backup
            }
            anciens=backup
            if(backup!=null){
                saved=backup.migrate(saved)
                prefs.edit().putStringSet("saved",saved).apply()
            }
            directory=places
            directoryError=directory==null
            withContext(Dispatchers.IO){
                directory?.all?.asSequence()?.filter{it.photo.startsWith("images/")}?.sortedBy{if(it.name=="Château d’Angers")0 else 1}
                    ?.take(3)?.forEach{loadPhoto(app,it.photo)}
            }
        }
    }
    fun savedPlaces()=saved.mapNotNull {key->
        if(key.startsWith("@"))runCatching {val v=key.substring(1).split(",");val p=Geo(v[0].toDouble(),v[1].toDouble()); dropped(p)}.getOrNull()
        else directory?.byId(key)?:anciens?.get(key)
    }
    fun save(p:Place) {
        saved=if(p.id in saved) saved-p.id else saved+p.id
        prefs.edit().putStringSet("saved",saved).apply()
    }
    fun settings(){
        val e=prefs.edit().putBoolean("high",high).putBoolean("big",big).putBoolean("quiet",quiet).putBoolean("speech",speech)
        layers.forEach{(k,v)->e.putBoolean(k,v)}
        e.apply()
        send("settings",listOf(quiet,high,layers,dark))
    }
    fun send(op:String,arg:Any?=null){
        if(world.selected!=null||follow){
            val effects=ApplicationNative.commande(op,world.selected!=null,follow)
            if(effects and ApplicationNative.ARRET_TRAM!=0)world.track(null)
            if(effects and ApplicationNative.ARRET_GPS!=0)follow=false
        }
        if(!basic){
            if(mapReady)sink?.invoke(op,arg)
            return
        }
        when(op){
            "north" -> { angle=0.0; camera=Camera(heading=angle) }
            "turn" -> {
                val turn=(arg as Number).toDouble()
                angle=ApplicationNative.rotation(angle,turn)
                camera=Camera(heading=angle)
            }
            "tilt" -> tilt=arg as Boolean
            "zoom" -> camera=Camera(delta=ApplicationNative.zoom((arg as Number).toDouble(),false))
            "view" -> {
                val args=arg as List<*>
                val coords=args[0] as List<*>
                val point=Geo((coords[1] as Number).toDouble(),(coords[0] as Number).toDouble())
                scale=(args[1] as Number).toDouble()
                angle=(args[2] as Number).toDouble()
                tilt=(args[3] as Number).toDouble()>.02
                camera=Camera(point,ApplicationNative.zoom(scale,true),heading=angle)
            }
        }
    }
    fun turn(degrees:Double){send("turn",Math.toRadians(degrees))}
    fun basicMode(automatic:Boolean=false){
        if(!automatic)prefs.edit().putBoolean("planSimple",true).apply()
        if(basic)return
        world.selected=null;basic=true;mapReady=false;mapFailed=false;transition(IntentCarte.RECHARGER);sink=null
        camera=null
        if(automatic)notice="Affichage allégé actif. Réessayez l’atlas détaillé dans les réglages."
    }
    fun ready(){
        mapReady=true;mapFailed=false
        hydro.sync(true)
        settings()
        send("saison",season)
        local.sync()
        send("view",listOf(center.pair(),scale,angle,if(tilt).85 else 0,true))
        pin?.let{send("goal",it.point.pair())}
        journey?.let{showRoute()}
        gps()
    }
    fun reload(){prefs.edit().putBoolean("planSimple",false).apply();basic=false;mapReady=false;mapFailed=false;transition(IntentCarte.RECHARGER);mapVersion++}
    fun retour():Int=navigation.back(world.selected!=null,guiding,journey!=null,pin!=null)
    fun back(){
        val action=retour()
        when(action){
            ApplicationNative.TRACK->world.track(null)
            ApplicationNative.WALK->send("back")
            ApplicationNative.CLASSIC->send("classic",false)
            ApplicationNative.STOP->stopGuidance()
            ApplicationNative.CLEAR->clearJourney()
            ApplicationNative.PIN->clearPin()
            ApplicationNative.NONE->return
        }
        // Les effets peuvent avoir modifié le suivi, appliquer le retour à l’état courant.
        transition(IntentCarte.RETOUR,action)
        if(action==ApplicationNative.CLASSIC)settings()
    }
    fun beginPick(){
        clearJourney();clearPin()
        transition(IntentCarte.POINTER)
    }
    fun fullAtlas(){
        if(basic||!mapReady){notice="La carte détaillée n’est pas disponible";return}
        clearPin();transition(IntentCarte.ATLAS);send("classic",true)
    }
    fun search(kind:Target=Target.DETAIL,cat:String?=null){
        query="";category=cat;transition(IntentCarte.RECHERCHE,kind.ordinal)
    }
    fun details(p:Place){
        selected=p;page=Page.PLACE
    }
    fun selectedResult(p:Place){
        if(target==Target.DETAIL) details(p)
        else station(Stopover(p.name,p.point),target)
    }
    fun station(p:Stopover,t:Target){
        clearJourney();clearPin()
        if(t==Target.ORIGIN) origin=p else destination=p
        transition(IntentCarte.ETAPE)
    }
    fun clearPin(){pin=null;send("goal",null)}
    fun mark(p:Place){
        clearJourney();pin=p;transition(IntentCarte.MARQUER)
        center=p.point;scale=2.2
        send("goal",p.point.pair())
        send("view",listOf(p.point.pair(),scale,angle,if(tilt).75 else 0,false))
    }
    fun openWalk(p:Place?){
        if(basic){notice="Relancez l’atlas détaillé pour la promenade.";return}
        if(!mapReady){notice="Carte en préparation";return}
        if(p!=null)mark(p)
        if(p!=null)send("view",listOf(p.point.pair(),3,0,.7,true))
        transition(IntentCarte.PROMENADE);send("walk",p?.visit.orEmpty())
    }
    fun dropped(pt:Geo)=Place("@${pt.lat},${pt.lon}","Point sur la carte",pt,"Repère",coordinates(pt))
    fun tapped(pt:Geo,title:String?){
        when(ApplicationNative.toucher(nav,guiding,journey!=null,pt.lat,pt.lon)){
            ApplicationNative.IGNORER->return
            ApplicationNative.CHOISIR->{station(Stopover(title?:coordinates(pt),pt),requireNotNull(picking));return}
        }
        pin=directory?.at(pt,title,scale)?:dropped(pt)
        send("goal",pin?.point?.pair())
    }
    fun plan(p:Place){
        val start=fix?.let{Stopover("Ma position",it.point)}?:origin
        station(Stopover(p.name,p.point),Target.DESTINATION)
        origin=start
    }
    fun setLocation(enabled:Boolean){
        locationOn=enabled;locating=enabled;follow=enabled
        if(!enabled){
            requestingStart=false;stopGuidance();fix=null;send("gps",null)
            if(origin?.name=="Ma position")origin=null
        }
    }
    fun locate(){
        follow=true
        if(!locationOn)askLocation() else {gps();if(fix==null)notice="Recherche du signal GPS en cours"}
    }
    private fun reception(f:Fix,now:Long)=ApplicationNative.reception(now-f.timeMs,
        f.accuracy,progress?.gap?:-1.0,guiding,mode==Mode.TRANSIT)
    fun gps(){
        fix?.let{f->
            val now=instantMs()
            val snap=progress?.takeIf{(reception(f,now) and 2)!=0}
            send("gps",navigationPayload(f,snap,progress,journey,mode,follow,guiding,now))
        }
    }
    fun location(f:Fix){
        val old=fix
        val op=ApplicationNative.position(instantMs(),f.timeMs,f.point.lat,f.point.lon,f.accuracy,
            old?.timeMs?:-1L,old?.accuracy?:0.0,requestingStart)
        if(op==ApplicationNative.REJECT)return
        locating=false
        if(op==ApplicationNative.OUTSIDE){if(follow)notice="Position hors de la zone d’Angers";follow=false;return}
        fix=f
        if(op==ApplicationNative.START){requestingStart=false;startGuidance();return}
        if(guiding)advance(f)
        gps()
    }
    fun startGuidance(){
        val f=fix
        if(f==null||(reception(f,instantMs()) and 1)==0){
            requestingStart=true;locate();notice="Guidage en attente d’une position à moins de 40 m de précision";return
        }
        origin=Stopover("Ma position",f.point);depart=null
        calculate(true)
    }
    fun stopGuidance(){
        if(pending){calculator?.cancel();pending=false}
        requestingStart=false;guiding=false;progress=null;guide=null;follow=false;announced="";gps()
    }
    private fun advance(f:Fix){
        val nav=guide?:return
        val prog=nav.locate(f)
        progress=prog
        val reroute=nav.needsReroute(f,prog,mode)
        val now=instantMs()
        val action=ApplicationNative.guidage(f.accuracy,prog.remaining,prog.gap,prog.nextMeters,
            mode==Mode.CAR,reroute,pending,now-lastRecalc,speech)
        when(action){
            ApplicationNative.ARRIVAL->{
                notice=arrivalMessage(f,destination?.point);if(speech)say(notice!!);stopGuidance()
            }
            ApplicationNative.REPLAN->{
                lastRecalc=now;notice="Hors du tracé, nouveau calcul";origin=Stopover("Ma position",f.point)
                calculate(true)
            }
            ApplicationNative.SAY,ApplicationNative.SAY_NEAR->{
                val step=journey?.steps?.getOrNull(prog.step)?:return
                val token="${prog.step}-${action==ApplicationNative.SAY_NEAR}"
                if(token!=announced){announced=token;say(spokenPrompt(step,prog))}
            }
        }
    }
    fun clearJourney(){
        calculator?.cancel();pending=false;error=null;stopGuidance()
        if(journey!=null){journey=null;send("route", emptyList<Int>());send("goal",null)}
    }
    fun showRoute(){
        val j=journey?:return
        send("route",j.points.map{it.pair()});send("goal",destination?.point?.pair())
    }
    fun calculate(start:Boolean=false){
        val a=origin?:return;val b=destination?:return
        val kind=mode;val date=depart?:paris()
        val profile=loadRouteProfile(prefs,kind)
        val closures=if(kind==Mode.CAR||kind==Mode.BIKE)local.fermetures(paris()) else emptyList()
        error=null
        if(distance(a.point,b.point)<5){error="Choisissez deux points distincts.";if(start)notice="Vous êtes déjà près de la destination.";return}
        calculator?.cancel()
        calculator=viewModelScope.launch {
            pending=true
            val result=withContext(Dispatchers.Default){
                runCatching{if(kind==Mode.TRANSIT) transit.route(a.point,b.point,date,roads) else roads.route(a.point,b.point,kind,profile,closures)}
            }
            pending=false
            val j=result.getOrNull()?.takeIf{it.points.isNotEmpty()}
            if(j==null){
                error=when(ApplicationNative.problemeTrajet(result.isFailure,kind==Mode.TRANSIT,
                    profile.restricted,closures.isNotEmpty())){
                    1 -> "Lecture du réseau impossible. Vérifiez l’installation."
                    2 -> "Aucune liaison trouvée à cette heure. Essayez un autre départ."
                    3 -> "Aucun trajet compatible avec ces exclusions. Modifiez le profil ou les points."
                    else -> "Aucun chemin accessible trouvé. Rapprochez les points du réseau."
                }
                if(guiding){stopGuidance();clearPin()}
                if(start){notice=error;page=Page.ROUTE}
                return@launch
            }
            clearPin();journey=j;nav=navigation.next(IntentCarte.TRAJET,start).bits;guiding=start
            guide=Guidance(j);progress=null;announced=""
            showRoute()
            if(start){
                fix?.let{send("view",listOf(it.point.pair(),2.1,0,.83,true))}
                tilt=true;fix?.let(::advance);gps()
            }
        }
    }
    suspend fun upcoming(p:Geo,at:ZonedDateTime=paris())=withContext(Dispatchers.Default){runCatching{transit.nextDepartures(p,at)}.getOrDefault(emptyList())}
    fun update(download:Boolean){
        if(updating)return
        updating=true;updatePercent=0;updateInfo=if(download)"Téléchargement de la mise à jour…" else "Vérification sur GitHub…"
        viewModelScope.launch {
            try{
                if(download){
                    val r=requireNotNull(release)
                    downloaded=withContext(Dispatchers.IO){Updater.download(app,r){v->viewModelScope.launch{updatePercent=v}}}
                    updateInfo="Signature et paquet vérifiés. Confirmez l’installation dans Android."
                }else{
                    release=withContext(Dispatchers.IO){Updater.check(packs.light)}
                    updateInfo=release?.let{"Version ${it.version} disponible · ${it.bytes/1048576} Mio"}?:"Aucune version plus récente disponible."
                }
            }catch(e:Exception){updateInfo=e.message?:"Connexion à GitHub impossible."}
            finally{updating=false}
        }
    }
}
