package fr.angersloire.carte

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import kotlinx.coroutines.*
import java.time.ZoneId
import java.time.ZonedDateTime
import kotlin.math.roundToInt

class MainActivity:ComponentActivity() {
    override fun onCreate(savedInstanceState:Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { App() }
    }
}

private val palette=lightColorScheme(
    primary=Color(0xFF006456),onPrimary=Color.White,primaryContainer=Color(0xFFC8F1DE),
    onPrimaryContainer=Color(0xFF003B33), secondary=Color(0xFF345D67),
    secondaryContainer=Color(0xFFDFEFEA),onSecondaryContainer=Color(0xFF0D3E3A),
    tertiary=Color(0xFF95420C),background=Color(0xFFF6F9F6),onBackground=Color(0xFF102E2E),
    surface=Color(0xFFFCFEFC),onSurface=Color(0xFF102E2E),surfaceVariant=Color(0xFFE7F1EB),
    onSurfaceVariant=Color(0xFF3B5550),outline=Color(0xFF637B73))
private val strong=palette.copy(primary=Color(0xFF003126),onSurface=Color.Black,onBackground=Color.Black,
    onSurfaceVariant=Color.Black,outline=Color.Black,surface=Color.White,background=Color.White,
    onPrimaryContainer=Color.Black,primaryContainer=Color(0xFFFFE486))

@Composable private fun App(){
    val ctx=LocalContext.current
    val prefs=remember{ctx.getSharedPreferences("preferences",Context.MODE_PRIVATE)}
    var contrast by remember{mutableStateOf(prefs.getBoolean("contraste",false))}
    var large by remember{mutableStateOf(prefs.getBoolean("grand",false))}
    var voice by remember{mutableStateOf(prefs.getBoolean("voix",false))}
    var fav by remember{mutableStateOf(prefs.getStringSet("favoris",emptySet())!!.toSet())}
    var webgl by remember{mutableStateOf(false)}
    var settings by remember{mutableStateOf(false)}
    var atlas by remember{mutableStateOf<Atlas?>(null)}
    var failed by remember{mutableStateOf(false)}
    var attempt by remember{mutableIntStateOf(0)}
    LaunchedEffect(attempt) {
        failed=false
        try {atlas=withContext(Dispatchers.IO){ LocalData.open(ctx) }}
        catch(e:Exception) { android.util.Log.e("Angers","Données indisponibles",e);failed=true }
    }
    val local=LocalDensity.current
    MaterialTheme(colorScheme=if(contrast)strong else palette) {
        CompositionLocalProvider(LocalDensity provides Density(local.density,local.fontScale*(if(large)1.22f else 1f))){
            Surface(Modifier.fillMaxSize()) {
                val a=atlas
                if(a!=null) Home(a,fav,{id->
                    fav=if(id in fav)fav-id else fav+id
                    prefs.edit().putStringSet("favoris",fav).apply()
                },voice,webgl,{settings=true})
                else Column(Modifier.fillMaxSize().safeDrawingPadding().padding(24.dp),horizontalAlignment=Alignment.CenterHorizontally,verticalArrangement=Arrangement.Center) {
                    Icon(Icons.Outlined.Map,null,tint=MaterialTheme.colorScheme.primary,modifier=Modifier.size(58.dp))
                    Text("Angers Loire Carte",style=MaterialTheme.typography.headlineSmall,fontWeight=FontWeight.Bold)
                    Spacer(Modifier.height(18.dp))
                    if(failed){
                        Text("Impossible d’ouvrir les données locales. Vérifiez l’espace disponible sur le téléphone.")
                        Button({attempt++}){Text("Réessayer")}
                    }else{
                        LinearProgressIndicator()
                        Text("Ouverture de la carte…",Modifier.padding(12.dp))
                    }
                }
                if(settings)Settings(contrast,large,voice,webgl,{webgl=it},
                    {contrast=it;prefs.edit().putBoolean("contraste",it).apply()},
                    {large=it;prefs.edit().putBoolean("grand",it).apply()},
                    {voice=it;prefs.edit().putBoolean("voix",it).apply()},{settings=false})
            }
        }
    }
}

@Composable
private fun RoundAction(label:String,icon:ImageVector,selected:Boolean=false,onTap:()->Unit){
    val c=MaterialTheme.colorScheme
    Surface(onClick=onTap,shape=CircleShape,color=if(selected)c.primary else c.surface,
        contentColor=if(selected)c.onPrimary else c.onSurface,shadowElevation=3.dp,modifier=Modifier.size(49.dp)){
        Box(contentAlignment=Alignment.Center){ Icon(icon,label) }
    }
}

@Composable
private fun Home(a:Atlas,fav:Set<String>,toggle:(String)->Unit,voice:Boolean,webgl:Boolean,settings:()->Unit){
    val ctx=LocalContext.current
    val c=MaterialTheme.colorScheme
    var screen by remember{mutableStateOf("")}
    var selection by remember{mutableStateOf<Place?>(null)}
    var initial by remember{mutableStateOf<Place?>(null)}
    var focus by remember{mutableStateOf(Geo(47.47135,-.55115))}
    var camera by remember{mutableStateOf<Camera?>(null)}
    var ready by remember{mutableIntStateOf(0)}
    var tilt by remember{mutableStateOf(true)}
    var tracking by remember{mutableStateOf(false)}
    var follow by remember{mutableStateOf(false)}
    var fix by remember{mutableStateOf<Fix?>(null)}
    var mode by remember{mutableStateOf(Mode.WALK)}
    var trip by remember{mutableStateOf<Journey?>(null)}
    var progress by remember{mutableStateOf<Progress?>(null)}
    var guiding by remember{mutableStateOf(false)}
    var routeBusy by remember{mutableStateOf(false)}
    val scope=rememberCoroutineScope()
    val nav=remember(trip){trip?.let(::Guidance)}
    val origin=fix?.point?.takeIf{it.inRegion()}?:focus
    fun toast(s:String){Toast.makeText(ctx,s,Toast.LENGTH_LONG).show()}
    fun stop(){
        guiding=false;follow=false;progress=null;trip=null;selection=null
    }
    fun locate(p:Place){
        stop();selection=p;screen=""
        camera=Camera(p.point,if(p.category=="Commune")14.0 else 17.4)
    }
    fun gpsOn(){
        tracking=true;follow=true
        if(trip!=null)guiding=true
        if(fix==null)toast("Recherche du signal GPS…")
    }
    val permission=rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()){
        if(it.values.any{granted->granted})gpsOn() else toast("La recherche et la carte restent disponibles sans GPS.")
    }
    fun request(){
        if(ctx.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED ||
           ctx.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)==PackageManager.PERMISSION_GRANTED)gpsOn()
        else permission.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION,Manifest.permission.ACCESS_COARSE_LOCATION))
    }
    Tracking(tracking,{p->
        if(fix==null && !p.point.inRegion())toast("Position hors de la métropole. La carte reste centrée sur Angers.")
        fix=p
    },{tracking=false;guiding=false;follow=false;toast(it)})
    LaunchedEffect(fix,guiding,nav){
        val f=fix?:return@LaunchedEffect
        val g=nav?:return@LaunchedEffect
        val source=trip?:return@LaunchedEffect
        if(!guiding||!f.point.inRegion())return@LaunchedEffect
        val p=g.locate(f)
        progress=p
        if(!routeBusy&&g.needsReroute(f,p,mode)){
            val goal=selection?:return@LaunchedEffect
            routeBusy=true
            scope.launch { try {
                val result=withContext(Dispatchers.Default){a.routes.route(f.point,goal.point,mode)}
                if(result!=null && trip === source && guiding && selection==goal){progress=null;trip=result}
            }finally{routeBusy=false} }
        }
    }
    val current=progress
    val step=trip?.steps?.getOrNull(current?.step?:0)?.instruction
    val arrived=current!=null&&current.remaining<16&&current.gap<22&&(fix?.accuracy?:100.0)<32
    val instruction=when{
        arrived->"Vous êtes arrivé"
        routeBusy->"Recalcul du trajet…"
        guiding && (fix?.accuracy?:0.0)>45->"Signal GPS imprécis"
        else->step?:selection?.name
    }
    Voice(voice&&guiding,instruction)
    BackHandler(screen==""&&(selection!=null||trip!=null)){stop()}
    val picked=selection
    val journey=trip
    val short=LocalDensity.current.fontScale>1.3f
    BoxWithConstraints(Modifier.fillMaxSize()) {
        val screenHeight=maxHeight
        val compact=screenHeight<500.dp
        if(!webgl){
            var nativeView by remember{mutableStateOf<Plan?>(null)}
            DisposableEffect(Unit){onDispose{nativeView?.close()}}
            AndroidView(modifier=Modifier.fillMaxSize(),factory={context->
                Plan(context,a,{p->
                    if(trip==null){
                        follow=false
                        selection=Place("pin","Point sur la carte",p,"Repère",address=coordinates(p))
                    }
                },{focus=it},{follow=false}).also{nativeView=it}
            },update={it.sync(selection?.point,fix,trip,tilt,follow,camera)})
        } else {
        var browser by remember{mutableStateOf<CarteView?>(null)}
        DisposableEffect(Unit){onDispose{browser?.destroy()}}
        AndroidView(modifier=Modifier.fillMaxSize(),factory={context->
            CarteView(context,a,{p->
                if(trip==null){
                    follow=false
                    selection=Place("pin", "Point sur la carte",p,"Repère",address=coordinates(p))
                }
            },{focus=it},{follow=false},{ready=if(it)1 else -1}).also{browser=it}
        },update={if(ready==1)it.sync(selection?.point,fix,trip,tilt,follow,camera)})
        if(ready==0)LaunchedEffect(Unit){delay(24000);if(ready==0)ready=-1}
        if(ready!=1)Surface(Modifier.align(Alignment.Center).padding(48.dp),shape=RoundedCornerShape(18.dp),shadowElevation=5.dp){
            Text(if(ready==0)"Affichage de la carte…" else "Carte 3D indisponible. Mettez Android System WebView à jour. La recherche et les trajets restent disponibles.",Modifier.padding(18.dp))
        }
        }
        Box(Modifier.fillMaxSize().safeDrawingPadding().padding(horizontal=12.dp,vertical=8.dp)){
            Column(Modifier.align(Alignment.TopCenter).widthIn(max=620.dp)) {
                Surface(shape=RoundedCornerShape(26.dp),shadowElevation=5.dp) {
                    Row(verticalAlignment=Alignment.CenterVertically,modifier=Modifier.fillMaxWidth().padding(4.dp)){
                        Row(Modifier.weight(1f).clickable{initial=null;screen="search"}.heightIn(min=50.dp).padding(horizontal=12.dp),
                            verticalAlignment=Alignment.CenterVertically){
                            Icon(Icons.Outlined.Search,null,tint=c.primary)
                            Spacer(Modifier.width(10.dp))
                            Text("Rechercher un lieu",maxLines=1,overflow=TextOverflow.Ellipsis,style=MaterialTheme.typography.bodyLarge)
                        }
                        IconButton({settings()}){Icon(Icons.Outlined.Tune,"Réglages et mises à jour",tint=c.primary)}
                    }
                }
                if(!compact&&journey==null)Row(Modifier.padding(top=10.dp).horizontalScroll(rememberScrollState()),horizontalArrangement=Arrangement.spacedBy(8.dp)){
                    Surface({screen="cities"},shape=CircleShape,shadowElevation=2.dp){
                        Row(Modifier.heightIn(min=48.dp).padding(horizontal=14.dp),verticalAlignment=Alignment.CenterVertically){
                            Icon(Icons.Outlined.LocationOn,null,tint=c.primary)
                            Spacer(Modifier.width(6.dp))
                            Text(a.cities.minByOrNull{distance(focus,it.point)}?.name?:"Communes",fontWeight=FontWeight.SemiBold)
                            Icon(Icons.Outlined.ExpandMore,"Choisir une commune")
                        }
                    }
                    Surface({screen="bus"},shape=CircleShape,shadowElevation=2.dp){
                        Row(Modifier.heightIn(min=48.dp).padding(horizontal=14.dp),verticalAlignment=Alignment.CenterVertically){
                            Icon(Icons.Outlined.Tram,null,tint=c.primary);Spacer(Modifier.width(6.dp));Text("Irigo",fontWeight=FontWeight.SemiBold)
                        }
                    }
                }
            }
            Column(Modifier.align(Alignment.CenterEnd).padding(top=if(compact)34.dp else 0.dp),verticalArrangement=Arrangement.spacedBy(8.dp),horizontalAlignment=Alignment.End){
                Surface({tilt=!tilt},shape=CircleShape,shadowElevation=3.dp,color=if(tilt)c.primary else c.surface,
                    modifier=Modifier.size(49.dp).semantics{contentDescription=if(tilt)"Revenir au plan 2D" else "Activer la 3D"}){
                    Box(contentAlignment=Alignment.Center){Text(if(tilt)"3D" else "2D",fontWeight=FontWeight.Bold,maxLines=1,fontSize=15.sp)}
                }
                if(!compact&&screenHeight>610.dp&&picked==null){
                    RoundAction("Orienter vers le nord",Icons.Outlined.Explore){camera=Camera(north=true)}
                    RoundAction("Zoom avant",Icons.Outlined.Add){camera=Camera(delta=1)}
                    RoundAction("Zoom arrière",Icons.Outlined.Remove){camera=Camera(delta=-1)}
                }
                RoundAction(if(follow)"Arrêter le GPS" else "Suivre ma position",Icons.Outlined.MyLocation,follow){
                    if(follow){tracking=false;guiding=false;follow=false;fix=null;progress=null}
                    else request()
                }
            }
            Column(Modifier.align(Alignment.BottomCenter).widthIn(max=620.dp)) {
                if(!compact)Row(Modifier.fillMaxWidth().padding(bottom=6.dp),horizontalArrangement=Arrangement.SpaceBetween){
                    Surface(shape=RoundedCornerShape(8.dp),color=c.surface.copy(alpha=.93f)){
                        Text("© OpenStreetMap · ODbL",Modifier.padding(horizontal=7.dp,vertical=3.dp),fontSize=12.sp)
                    }
                    val f=fix
                    if(f!=null)Surface(onClick={tracking=false;follow=false;fix=null;guiding=false;progress=null},shape=RoundedCornerShape(12.dp)){
                        Text("GPS ± ${f.accuracy.roundToInt()} m  ×",Modifier.padding(6.dp),fontSize=12.sp)
                    }
                }
                Surface(shape=RoundedCornerShape(24.dp),shadowElevation=6.dp) {
                    Column(Modifier.heightIn(max=screenHeight*(if(compact).49f else .43f)).verticalScroll(rememberScrollState()).padding(12.dp)){
                        if(journey!=null){
                            Row(Modifier.fillMaxWidth(),verticalAlignment=Alignment.CenterVertically){
                                Column(Modifier.weight(1f).semantics{liveRegion=LiveRegionMode.Polite}){
                                    Text(instruction?:"Itinéraire",style=MaterialTheme.typography.titleMedium,fontWeight=FontWeight.Bold)
                                    val next=if(current!=null&&!arrived)"Dans "+metres(current.nextMeters)+" · " else ""
                                    Text(next+mode.label+" · "+metres(current?.remaining?:journey.meters)+if(current==null)" · "+duration(journey.seconds) else "",color=c.primary)
                                }
                                IconButton({stop()}){Icon(Icons.Outlined.Close,"Terminer l’itinéraire")}
                            }
                            if(journey.note.isNotBlank())Text(journey.note,style=MaterialTheme.typography.bodySmall)
                            Row(Modifier.fillMaxWidth(),verticalAlignment=Alignment.CenterVertically){
                                TextButton({screen="steps"},Modifier.weight(1f)){Text("Étapes")}
                                Button({if(guiding){guiding=false;follow=false;progress=null}else request()},Modifier.weight(1.3f)){
                                    Text(if(guiding)"Suspendre" else "Guidage GPS")
                                }
                            }
                        }else{
                            Row(Modifier.fillMaxWidth(),verticalAlignment=Alignment.CenterVertically) {
                                Column(Modifier.weight(1f).padding(horizontal=5.dp)) {
                                    Text(picked?.name?:"Angers Loire Carte",style=MaterialTheme.typography.titleLarge,fontWeight=FontWeight.Bold,maxLines=2,overflow=TextOverflow.Ellipsis)
                                    if(!compact)Text(picked?.address?.takeIf{it.isNotBlank()}?:picked?.category?:"29 communes · Carte hors ligne",style=MaterialTheme.typography.bodyMedium,color=c.onSurfaceVariant,maxLines=2,overflow=TextOverflow.Ellipsis)
                                }
                                if(picked!=null)IconButton({stop()}){Icon(Icons.Outlined.Close,"Retirer ce point")}
                                else if(compact)IconButton({screen="cities"}){Icon(Icons.Outlined.LocationCity,"Choisir une commune")}
                            }
                            Spacer(Modifier.height(9.dp))
                            Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(8.dp)){
                                FilledTonalButton({initial=picked;screen="search"},Modifier.weight(1f).heightIn(min=50.dp),contentPadding=PaddingValues(7.dp)){
                                    if(!short){Icon(Icons.Outlined.TravelExplore,null);Spacer(Modifier.width(6.dp))}
                                    Text(if(picked==null)"Explorer" else "Fiche")
                                }
                                Button({screen="route"},Modifier.weight(1f).heightIn(min=50.dp),contentPadding=PaddingValues(7.dp)){
                                    if(!short){Icon(Icons.Outlined.Directions,null);Spacer(Modifier.width(6.dp))}
                                    Text("Itinéraire")
                                }
                            }
                        }
                    }
                }
            }
        }
        if(screen!="")Surface(Modifier.fillMaxSize()){
            Box(Modifier.fillMaxSize().safeDrawingPadding()){
                when(screen){
                    "search"->Explorer(a.places,origin,initial,fav,toggle,{locate(it)},{stop();selection=it;screen="route"},{screen=""})
                    "route"->Trajet(a.places,origin,fix?.point?.inRegion()==true,picked,a.routes,a.irigo,
                        {j,m,d->mode=m;trip=j;selection=d;screen="";guiding=false;progress=null;follow=false;tilt=true},{screen=""})
                    else->{
                        BackHandler {screen=""}
                        val now=remember{ZonedDateTime.now(ZoneId.of("Europe/Paris"))}
                        val title=when(screen){"cities"->"Les 29 communes";"steps"->"Étapes du trajet";else->"Prochains départs"}
                        var times by remember{mutableStateOf<List<String>?>(null)}
                        if(screen=="bus")LaunchedEffect(Unit){
                            times=withContext(Dispatchers.Default){a.irigo.nextDepartures(origin,now,12)}
                        }
                        Column{
                            Row(verticalAlignment=Alignment.CenterVertically) {
                                IconButton({screen=""}){Icon(Icons.Outlined.ArrowBack,"Retour à la carte")}
                                Text(title,style=MaterialTheme.typography.titleLarge,fontWeight=FontWeight.Bold)
                            }
                            LazyColumn(Modifier.fillMaxSize()){
                                when(screen){
                                    "cities"->items(a.cities){p->
                                        ListItem(headlineContent={Text(p.name)},leadingContent={Icon(Icons.Outlined.Place,null,tint=c.primary)},
                                            modifier=Modifier.clickable{locate(p)})
                                    }
                                    "steps"->items(journey?.steps?:emptyList()){s->
                                        ListItem(headlineContent={Text(s.instruction)},leadingContent={Icon(Icons.Outlined.Navigation,null)},
                                            modifier=Modifier.clickable{
                                                journey?.points?.getOrNull(s.at)?.let{follow=false;camera=Camera(it)}
                                                screen=""
                                            })
                                    }
                                    else->{
                                        item{Text("Horaires théoriques près "+(if(fix==null)"du centre de la carte" else "de votre position")+
                                            " · Irigo du ${a.irigo.validFrom} au ${a.irigo.validUntil}",Modifier.padding(16.dp))}
                                        if(now.toLocalDate() !in a.irigo.validFrom..a.irigo.validUntil)item{Text("Exemple hors période de validité",Modifier.padding(16.dp),color=c.error)}
                                        val rows=times
                                        if(rows.isNullOrEmpty())item{Text(if(rows==null)"Recherche…" else "Aucun départ disponible à proximité",Modifier.padding(16.dp))}
                                        else items(rows){s->ListItem(headlineContent={Text(s)},leadingContent={Icon(Icons.Outlined.Schedule,null,tint=c.primary)})}
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
