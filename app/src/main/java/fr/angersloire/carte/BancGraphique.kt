package fr.angersloire.carte

import android.annotation.SuppressLint
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.util.AtomicFile
import android.util.Log
import android.webkit.*
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import kotlinx.coroutines.*
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

private const val LAB="https://appassets.androidplatform.net/labo-promenade.html"
private const val RESULT="banc-promenade.json"

// Aucune position GPS, adresse réseau ou donnée d'identification personnelle.
private fun appareil():JSONObject{
    val virtuel=Build.FINGERPRINT.startsWith("generic") ||
        listOf("ranchu","goldfish","cuttlefish").any{Build.HARDWARE.contains(it)} ||
        Build.MODEL.contains("sdk_gphone") || Build.MODEL.contains("Emulator")
    return JSONObject().put("modele",Build.MODEL).put("marque",Build.MANUFACTURER)
        .put("sdk",Build.VERSION.SDK_INT).put("android",Build.VERSION.RELEASE)
        .put("abi",Build.SUPPORTED_ABIS.firstOrNull()).put("emulateurDetecte",virtuel)
        .put("webview",WebView.getCurrentWebViewPackage()?.versionName)
        .put("version",BuildConfig.VERSION_NAME)
}

private class MessagesBanc(
    private val id:String,private val etape:(String)->Unit,private val resultat:(JSONObject)->Unit
){
    private val ui=Handler(Looper.getMainLooper())
    @Volatile var ferme=false
    private var fini=false
    @JavascriptInterface fun message(s:String){
        if(ferme||s.length>524288)return
        val e=runCatching{JSONArray(s)}.getOrNull()?:return
        ui.post{
            if(ferme||fini)return@post
            when(e.optString(0)){
                "bancProgression"->etape(e.optString(1).take(190))
                "bancResultat"->{
                    val obj=e.optJSONObject(1)?:return@post
                    if(obj.optString("id")!=id||obj.optString("schema")!="alm.promenade.v1")return@post
                    fini=true
                    resultat(obj.put("appareil",appareil()))
                }
            }
        }
    }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable internal fun BancGraphique(m:CarteModel,id:String){
    val ctx=LocalContext.current
    val scope=rememberCoroutineScope()
    var progress by remember(id){mutableStateOf("Préparation des deux scènes locales…")}
    var rapport by remember(id){mutableStateOf<String?>(null)}
    val export=rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/json")){uri->
        val contenu=rapport
        if(uri!=null&&contenu!=null)scope.launch{
            val ok=withContext(Dispatchers.IO){
                runCatching { checkNotNull(ctx.contentResolver.openOutputStream(uri)).bufferedWriter().use{it.write(contenu)} }.isSuccess
            }
            progress=if(ok)"Rapport enregistré" else "Enregistrement impossible"
        }
    }
    val bridge=remember(id){ MessagesBanc(id,{progress=it}){ obj->
        val text=obj.toString(2)
        rapport=text
        progress=if(obj.optString("etat")=="termine")"Mesures terminées" else obj.optString("erreur","Mesure interrompue").take(150)
        Log.i("AtlasBanc","Résultat "+obj.optString("etat"))
        scope.launch{
            val ok=withContext(Dispatchers.IO){
                runCatching{
                    val file=AtomicFile(File(ctx.filesDir,RESULT))
                    val stream=file.startWrite()
                    try{ stream.write(text.toByteArray());file.finishWrite(stream) }
                    catch(t:Throwable){file.failWrite(stream);throw t}
                }.isSuccess
            }
            if(!ok)progress="Échec du stockage local. Export manuel disponible."
        }
    }}
    val w=remember(id){WebView(ctx).apply{
        settings.javaScriptEnabled=true
        settings.domStorageEnabled=true
        settings.allowFileAccess=false
        settings.allowContentAccess=false
        settings.setGeolocationEnabled(false)
        settings.mixedContentMode=WebSettings.MIXED_CONTENT_NEVER_ALLOW
        settings.setSupportMultipleWindows(false)
        val local=LocalAtlas(m)
        webViewClient=object:WebViewClient(){
            override fun shouldOverrideUrlLoading(v:WebView,r:WebResourceRequest)=true
            override fun shouldInterceptRequest(v:WebView,r:WebResourceRequest)=local.shouldInterceptRequest(v,r)
            override fun onRenderProcessGone(v:WebView,d:RenderProcessGoneDetail):Boolean{
                progress="La WebView s’est arrêtée. Aucune mesure validée."
                m.bancId=null
                m.notice=progress
                return true
            }
        }
        webChromeClient=object:WebChromeClient(){
            override fun onConsoleMessage(msg:ConsoleMessage):Boolean{
                if(msg.messageLevel()==ConsoleMessage.MessageLevel.ERROR)
                    Log.w("AtlasBanc","Erreur "+msg.sourceId().substringAfterLast('/').substringBefore('?').take(50)+" ligne "+msg.lineNumber())
                return true
            }
        }
        addJavascriptInterface(bridge,"Angers")
    }}
    val gpu=remember(w){GpuAtlas.attach(w,m,true)}
    DisposableEffect(w){
        w.keepScreenOn=true
        w.loadUrl("$LAB?id=$id")
        onDispose{
            bridge.ferme=true
            gpu?.close()
            w.keepScreenOn=false
            w.removeJavascriptInterface("Angers")
            w.destroy()
        }
    }
    LaunchedEffect(rapport){
        if(rapport!=null)w.keepScreenOn=false
        else{
            delay(600_000)
            progress="Calcul trop long. Vous pouvez quitter le test."
            w.keepScreenOn=false
        }
    }
    val quitter={m.bancId=null}
    BackHandler(onBack=quitter)
    Column(Modifier.fillMaxSize().background(paper).windowInsetsPadding(WindowInsets.safeDrawing)){
        Row(Modifier.fillMaxWidth().padding(8.dp),verticalAlignment=Alignment.CenterVertically){
            Tool(R.drawable.i_arrow_left,"Quitter le test",click=quitter)
            Label("WebGL et Vulkan",20,B,mod=Modifier.weight(1f).padding(start=6.dp))
        }
        AndroidView(factory={SurfaceAtlas(w,gpu,true)},modifier=Modifier.weight(1f).fillMaxWidth())
        Label(progress,14,c=dim,mod=Modifier.padding(12.dp))
        if(rapport!=null)Action("Exporter les mesures",R.drawable.i_download,Modifier.fillMaxWidth().padding(horizontal=12.dp,vertical=6.dp)){
            export.launch("ALC-$id.json")
        }
    }
}
