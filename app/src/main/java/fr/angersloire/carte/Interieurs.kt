package fr.angersloire.carte

import android.content.Context
import android.graphics.Bitmap
import android.os.Build
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.onSizeChanged
import android.opengl.GLSurfaceView
import androidx.compose.foundation.*
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.viewinterop.AndroidView
import kotlinx.coroutines.*
import java.util.zip.GZIPInputStream
import javax.microedition.khronos.opengles.GL10
import javax.microedition.khronos.egl.EGLConfig
import org.json.JSONObject

private data class Niveau(val code:String,val titre:String,val texte:String)
private data class Visite(val nom:String,val ref:String,val centre:Geo,val niveaux:List<Niveau>)
private val visites=listOf(
    Visite("IceParc","https://www.angers-iceparc.com/",Geo(47.4800871,-.548887),listOf(
        Niveau("arena","Piste olympique","Glace de compétition de 60 × 30 m. Les gradins illustrent la vue des spectateurs. Leur disposition et leur capacité sont indicatives."),
        Niveau("loisirs","Seconde piste","La piste de 56 × 26 m accueille des activités de loisirs et de groupe. Les lignes sont schématiques."))),
    Visite("Château","https://www.chateau-angers.fr/visiter/visiteurs-en-situation-de-handicap",Geo(47.47087,-.56018),listOf(
        Niveau("cour","Cour","Les volumes évoquent l’enceinte à dix-sept tours, la chapelle, le logis royal et la galerie de l’Apocalypse. Consultez le plan du domaine pour les accès."),
        Niveau("remparts","Remparts","Les courtines apparaissent en or, les jardins en vert. Le tracé illustre l’enceinte, même dans ses parties fermées aux visiteurs."))),
    Visite("Beaux-Arts","https://musees.angers.fr/lieux/musee-des-beaux-arts/index.html",Geo(47.4687,-.5557),listOf(
        Niveau("barrault","RDC","Dans le logis Barrault, les objets archéologiques et historiques retracent l’évolution d’Angers. Les objets représentés sont symboliques."),
        Niveau("primitifs","1ᵉʳ étage","Les primitifs des XIVᵉ et XVᵉ siècles ouvrent le parcours. La salle de la cheminée rappelle les collections Turpin de Crissé et Duclaux."),
        Niveau("siecles","2ᵉ étage","Ce niveau met à l’honneur l’art français du XVIIIᵉ siècle. Les volumes schématisent le parcours, sans reproduire les œuvres.")))
)
internal object LacGL{
    val disponible by lazy {runCatching{System.loadLibrary("lac")}.isSuccess}
    external fun prepare():Int
    external fun draw(program:Int,vertices:FloatArray?,count:Int,yaw:Float,pitch:Float,magnify:Float,w:Int,h:Int):Boolean
    external fun compatible(data:FloatArray,yaw:Float,pitch:Float,magnify:Float,w:Int,h:Int,pixels:IntArray):Boolean
}
private data class Cadre(val scene:FloatArray,val rotation:Float,val angle:Float,val zoom:Float)
private class Vitrine(ctx:Context,initial:Cadre,val erreur:()->Unit):GLSurfaceView(ctx),GLSurfaceView.Renderer{
    @Volatile var cadre=initial
    private var loaded:FloatArray?=null
    private var program=0
    private var w=0
    private var h=0
    init{
        setEGLContextClientVersion(3)
        setRenderer(this)
        renderMode=RENDERMODE_WHEN_DIRTY
    }
    override fun onSurfaceCreated(gl:GL10?,config:EGLConfig?){
        loaded=null;program=LacGL.prepare()
        if(program==0)post{erreur()}
    }
    override fun onSurfaceChanged(gl:GL10?,width:Int,height:Int){w=width;h=height}
    override fun onDrawFrame(gl:GL10?){
        val v=cadre
        if(w<=0||h<=0||program==0)return
        if(!LacGL.draw(program,v.scene.takeIf{it!==loaded},v.scene.size/10,v.rotation,v.angle,v.zoom,w,h)){
            program=0
            post{erreur()}
            return
        }
        loaded=v.scene
    }
}
// Un seul travail de dessin à la fois. Si les gestes s’enchaînent, ne garder
// que la dernière caméra demandée. Les appels JNI restent hors du fil principal.
@Composable private fun VueCompatible(cadre:Cadre,echec:()->Unit){
    var taille by remember{mutableStateOf(IntSize.Zero)}
    val demande by rememberUpdatedState(cadre)
    var image by remember{mutableStateOf<ImageBitmap?>(null)}
    LaunchedEffect(taille){
        if(taille.width<1||taille.height<1)return@LaunchedEffect
        val ratio=minOf(1f,1152f/maxOf(taille.width,taille.height))
        val w=(taille.width*ratio).toInt().coerceAtLeast(1)
        val h=(taille.height*ratio).toInt().coerceAtLeast(1)
        val pixels=IntArray(w*h)
        snapshotFlow{demande}.collect{v->
            val result=withContext(Dispatchers.Default){
                if(!LacGL.compatible(v.scene,v.rotation,v.angle,v.zoom,w,h,pixels))null
                else Bitmap.createBitmap(pixels,w,h,Bitmap.Config.ARGB_8888).asImageBitmap()
            }
            if(result==null)echec() else image=result
        }
    }
    Box(Modifier.fillMaxSize().onSizeChanged{taille=it},contentAlignment=Alignment.Center){
        val view=image
        if(view!=null)Image(view,null,Modifier.fillMaxSize(),contentScale=ContentScale.FillBounds)
        else Label("Dessin de la maquette…")
    }
}
@Composable internal fun Interieurs(m:CarteModel){
    val ctx=LocalContext.current
    var i by remember{mutableIntStateOf(0)}
    var j by remember{mutableIntStateOf(0)}
    var yaw by remember{mutableFloatStateOf(-.5f)}
    var pitch by remember{mutableFloatStateOf(.82f)}
    var zoom by remember{mutableFloatStateOf(1.15f)}
    val visite=visites[i]
    val level=visite.niveaux[j]
    var probleme by remember{mutableStateOf(false)}
    val compatibleRequis=remember{
        val am=ctx.getSystemService(Context.ACTIVITY_SERVICE) as android.app.ActivityManager
        am.deviceConfigurationInfo.reqGlEsVersion<0x30000 || Build.HARDWARE in setOf("goldfish","ranchu") ||
            Build.FINGERPRINT.contains("generic") || Build.MODEL.contains("sdk_gphone")
    }
    var secours by remember{mutableStateOf(compatibleRequis)}
    var compatible by remember{mutableStateOf(m.prefs.getBoolean("compatible3D",false))}
    val mesh by produceState<Map<String,FloatArray>?>(null){
        value=withContext(Dispatchers.IO){
            runCatching{
                val conf=GZIPInputStream(ctx.assets.open("visites.bin")).bufferedReader().use{JSONObject(it.readText())}
                conf.keys().asSequence().associateWith{k->
                    val row=conf.getJSONArray(k)
                    FloatArray(row.length()){row.getDouble(it).toFloat()}
                }
            }.getOrNull()
        }
        probleme=value==null||!LacGL.disponible
    }
    Column(Modifier.fillMaxSize()){
        Header("Visites 3D",{m.back()})
        Row(Modifier.horizontalScroll(rememberScrollState()).padding(horizontal=12.dp),horizontalArrangement=Arrangement.spacedBy(6.dp)){
            visites.forEachIndexed{k,v->Token(v.nom,R.drawable.i_landmark,i==k){i=k;j=0;zoom=1.15f}}
        }
        Box(Modifier.fillMaxWidth().weight(1f).padding(vertical=8.dp).background(soft),contentAlignment=Alignment.Center){
            val obj=mesh?.get(level.code)
            if(probleme)Label("Rendu 3D indisponible sur cet appareil. Parcourez les notices et les références.",mod=Modifier.padding(16.dp))
            else if(obj==null)Label("Ouverture de la maquette…")
            else {
                val cadre=Cadre(obj,yaw,pitch,zoom)
                if(compatible||secours)VueCompatible(cadre){probleme=true}
                else AndroidView(factory={Vitrine(it,cadre){secours=true}},modifier=Modifier.fillMaxSize(),update={
                    it.cadre=cadre;it.requestRender()
                })
                Box(Modifier.matchParentSize().semantics{contentDescription="Maquette de ${visite.nom}, ${level.titre}. Glissez pour pivoter ou pincez pour zoomer."}
                    .pointerInput(Unit){detectTransformGestures{_,d,z,r->
                        yaw+=d.x*.009f-r*.01745f;pitch=(pitch-d.y*.008f).coerceIn(.18f,1.56f);zoom=(zoom*z).coerceIn(.65f,3.8f)
                    }})
            }
        }
        Column(Modifier.fillMaxWidth().heightIn(max=(androidx.compose.ui.platform.LocalConfiguration.current.screenHeightDp*.42f).dp)
            .verticalScroll(rememberScrollState()).padding(horizontal=14.dp,vertical=5.dp),verticalArrangement=Arrangement.spacedBy(10.dp)){
            Row(Modifier.horizontalScroll(rememberScrollState()),horizontalArrangement=Arrangement.spacedBy(6.dp)){
                visite.niveaux.forEachIndexed{k,n->Token(n.titre,R.drawable.i_layers,j==k){j=k}}
            }
            Row(Modifier.horizontalScroll(rememberScrollState()),horizontalArrangement=Arrangement.spacedBy(6.dp)){
                Token("Pivoter",R.drawable.i_rotate_ccw){yaw+=.48f}
                Token("Dessus",R.drawable.i_eye){pitch=1.56f}
                Token("Zoom +",R.drawable.i_box){zoom=(zoom*1.25f).coerceAtMost(3.8f)}
                Token("Réinitialiser",R.drawable.i_refresh_cw){pitch=.82f;yaw=-.5f;zoom=1.15f}
            }
            Label("Maquette indicative · hors guidage",16,B,emerald)
            Label(level.texte,15)
            if(secours)Label("Rendu compatible activé automatiquement.",14,c=dim)
            else Toggle("Rendu compatible","Utiliser le processeur du téléphone si la maquette présente un défaut d’affichage.",compatible){
                compatible=it;m.prefs.edit().putBoolean("compatible3D",it).apply()
            }
            Item(R.drawable.i_external_link,"Référence du site",android.net.Uri.parse(visite.ref).host.orEmpty()){openLink(ctx,visite.ref)}
            Item(R.drawable.i_map_pin,"Situer sur la carte"){m.mark(m.dropped(visite.centre).copy(name=visite.nom))}
        }
    }
}
