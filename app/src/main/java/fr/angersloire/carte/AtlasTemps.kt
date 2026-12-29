package fr.angersloire.carte

import android.annotation.SuppressLint
import android.util.Log
import android.webkit.*
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import org.json.JSONObject

private const val ORIGINE="https://appassets.androidplatform.net"
private class EvenementsTemps(private val web:WebView,private val recevoir:(String)->Unit){
    @Volatile var fini=false
    @JavascriptInterface fun message(s:String){
        if(!fini&&s.length<512) web.post{if(!fini)recevoir(s)}
    }
}

// Une instance du moteur pour les deux vues. Les gestes et les dates ont une
// seule source de vérité, y compris au retour d'une promenade.
@SuppressLint("SetJavaScriptEnabled")
@Composable internal fun AtlasTemps(m:CarteModel,cam:Chambre,dates:PaireTemps,part:Float,
    tram:Boolean,selection:Map<Int,String>,anime:Boolean,rue:Boolean,
    etat:(String)->Unit,retour:(Geo?)->Unit){
    val ctx=LocalContext.current
    val owner=LocalLifecycleOwner.current
    val statut by rememberUpdatedState(etat)
    val quitter by rememberUpdatedState(retour)
    var pret by remember{mutableStateOf(false)}
    var echec by remember{mutableStateOf(false)}
    if(echec)return
    val w=remember{WebView(ctx).apply{
        settings.javaScriptEnabled=true
        settings.allowFileAccess=false
        settings.allowContentAccess=false
        settings.setGeolocationEnabled(false)
        settings.mixedContentMode=WebSettings.MIXED_CONTENT_NEVER_ALLOW
        settings.setSupportMultipleWindows(false)
        val local=LocalAtlas(m)
        webViewClient=object:WebViewClient(){
            override fun shouldOverrideUrlLoading(v:WebView,r:WebResourceRequest)=true
            override fun shouldInterceptRequest(v:WebView,r:WebResourceRequest):WebResourceResponse{
                if(r.method=="GET"&&r.url.toString() in listOf("$ORIGINE/tram1900.json","$ORIGINE/tram1925.json"))
                    return WebResourceResponse("application/json","utf-8",m.app.assets.open("chrono/${r.url.lastPathSegment}"))
                return local.shouldInterceptRequest(v,r)
            }
            override fun onRenderProcessGone(v:WebView,d:RenderProcessGoneDetail):Boolean{
                echec=true
                quitter(null)
                statut("Réessayer")
                return true
            }
        }
        webChromeClient=object:WebChromeClient(){
            override fun onConsoleMessage(msg:ConsoleMessage):Boolean{
                if(msg.messageLevel()==ConsoleMessage.MessageLevel.ERROR)
                    Log.w("AtlasTemps",msg.sourceId().substringAfterLast('/').take(50)+" "+msg.lineNumber()+" "+msg.message().take(200))
                return true
            }
        }
    }}
    val pont=remember(w){EvenementsTemps(w){s->
        when(s){
            "pret"->pret=true
            "ok"->statut("")
            "erreur"->{quitter(null);statut("Réessayer")}
            else->if(s.startsWith("retour ")){
                val xy=s.drop(7).split(" ")
                quitter(runCatching{Geo(xy[1].toDouble(),xy[0].toDouble()).also{
                    require(it.lat in 47.15..47.8&&it.lon in -1.05..-.09)
                }}.getOrNull())
            }
        }
    }}
    val gpu=remember(w){GpuAtlas.attach(w,m)}
    DisposableEffect(w,owner){
        val obs=LifecycleEventObserver{_,e->when(e){
            Lifecycle.Event.ON_RESUME->w.onResume()
            Lifecycle.Event.ON_PAUSE->w.onPause()
            else->Unit
        }}
        owner.lifecycle.addObserver(obs)
        w.addJavascriptInterface(pont,"Voyage")
        w.loadUrl("$ORIGINE/epoques.html")
        onDispose{
            pont.fini=true
            owner.lifecycle.removeObserver(obs)
            gpu?.close()
            w.removeJavascriptInterface("Voyage")
            w.destroy()
        }
    }
    LaunchedEffect(pret){
        if(!pret){kotlinx.coroutines.delay(30000);if(!pret)statut("Réessayer")}
    }
    LaunchedEffect(pret,cam,dates,part,tram,selection,anime,rue){
        if(pret){
            val vue=JSONObject().put("lon",cam.cible.lon).put("lat",cam.cible.lat)
                .put("zoom",cam.niveau).put("angle",cam.angle).put("volume",cam.volumes)
                .put("an",dates.gauche).put("autre",if(dates.comparer)dates.droite else -1)
                .put("part",part.toDouble()).put("tram",tram).put("lignes",JSONObject(selection.mapKeys{it.key.toString()})).put("anime",anime).put("rue",rue)
            w.evaluateJavascript("window.vision($vue)",null)
        }
    }
    AndroidView(factory={SurfaceAtlas(w,gpu)},modifier=Modifier.fillMaxSize(),update={it.showStreet(rue)})
}
