package fr.angersloire.carte

import android.annotation.SuppressLint
import android.app.AlertDialog
import android.app.Activity
import android.graphics.Bitmap
import android.graphics.Rect
import android.view.ViewGroup
import android.util.Log
import android.view.PixelCopy
import androidx.core.view.doOnLayout
import android.content.Context
import android.view.View
import android.webkit.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import kotlinx.coroutines.delay
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import java.io.ByteArrayInputStream

private const val HOST="appassets.androidplatform.net"
private const val ORIGIN="https://$HOST/"
private fun mime(file:String)=when(file.substringAfterLast('.')){
    "html"->"text/html";"mjs","js"->"text/javascript";"wasm"->"application/wasm";"css"->"text/css";"json","geojson"->"application/json"
    "svg"->"image/svg+xml";"png"->"image/png";"webp"->"image/webp";"jpg","jpeg"->"image/jpeg";"woff2"->"font/woff2"
    "pdf"->"application/pdf";else->"application/octet-stream"
}
private val documents=setOf("/comparaison.html","/data/regards/sources.html")
internal class LocalAtlas(private val vm:CarteModel, private val parent:WebView?=null, private val close:(()->Unit)?=null):WebViewClient(){
    @SuppressLint("SetJavaScriptEnabled")
    private fun document(v:WebView,url:String){
        val view=WebView(v.context)
        val dialog=AlertDialog.Builder(v.context).setView(view).setPositiveButton("Retour à la carte",null).create()
        view.settings.apply{
            javaScriptEnabled=true
            allowFileAccess=false
            allowContentAccess=false
            setGeolocationEnabled(false)
            mixedContentMode=WebSettings.MIXED_CONTENT_NEVER_ALLOW
        }
        view.webViewClient=LocalAtlas(vm,v){dialog.dismiss()}
        dialog.setOnDismissListener{
            (view.parent as? android.view.ViewGroup)?.removeView(view)
            view.destroy()
        }
        dialog.show()
        dialog.window?.setLayout(-1,-1)
        view.loadUrl(url)
    }
    private fun missing()=WebResourceResponse("text/plain","utf-8",404,"Not found",mapOf(),ByteArrayInputStream(byteArrayOf()))
    override fun shouldInterceptRequest(v:WebView,req:WebResourceRequest):WebResourceResponse {
        val uri=req.url
        if(uri.scheme!="https"||uri.authority!=HOST||req.method!="GET")return missing()
        val f=uri.path?.removePrefix("/")?.ifEmpty{"index.html"}?:return missing()
        if(f.contains("..")||f.startsWith("/")||'\\' in f)return missing()
        return try{
            val type=mime(f)
            val headers=mapOf("Cache-Control" to "no-store","X-Content-Type-Options" to "nosniff",
                "Content-Security-Policy" to "default-src 'self'; connect-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; frame-src 'none'; base-uri 'none'")
            WebResourceResponse(type,if(type.startsWith("text/")||type.endsWith("json"))"utf-8" else null,
                200,"OK",headers,try{vm.app.assets.open("atlas/$f")}catch(_:java.io.FileNotFoundException){
                    vm.packs.open(f)?:if(vm.packs.light&&(f.startsWith("data/mns/")||f.startsWith("data/sols/"))&&f.endsWith(".bin"))
                        return WebResourceResponse(type,null,204,"No Content",headers,ByteArrayInputStream(byteArrayOf()))
                    else return missing()
                })
        }catch(_:Exception){missing()}
    }
    override fun shouldOverrideUrlLoading(v:WebView,req:WebResourceRequest):Boolean{
        val uri=req.url
        if(req.isForMainFrame&&uri.scheme=="https"&&uri.authority==HOST){
            if(uri.path in documents){
                if(parent!=null)return false
                document(v,uri.toString())
                return true
            }
            if(uri.path?.endsWith(".pdf")==true&&req.hasGesture()){
                vm.reports.open("atlas"+uri.path)
                return true
            }
            if(parent!=null&&uri.path in listOf("/","/index.html")){
                if(uri.getQueryParameter("rue")!=null){
                    vm.mapReady=false
                    parent.loadUrl(uri.toString())
                }
                close?.invoke()
                return true
            }
        }
        if(uri.scheme=="https"&&uri.authority==HOST&&uri.path in listOf("/","/index.html","/catalogue.html")){
            if(uri.path=="/catalogue.html"){vm.page=Page.EXPLORE;return true}
            vm.mapReady=false;return false
        }
        if(req.isForMainFrame&&req.hasGesture()&&uri.scheme=="https"&&uri.authority!=HOST)openLink(v.context,uri.toString())
        return true
    }
    override fun onRenderProcessGone(v:WebView,detail:RenderProcessGoneDetail):Boolean{
        vm.basicMode(automatic=true)
        return true
    }
}
private class MapEvents(val v:WebView,val m:CarteModel){
    // Lu depuis le fil dédié au pont JS, jamais depuis la vue elle-même.
    @Volatile private var heightPixels=0
    @JavascriptInterface fun viewportHeight():Int=heightPixels
    fun measured(pixels:Int){
        if(pixels<=0||heightPixels==pixels)return
        heightPixels=pixels
        if(v.isAttachedToWindow&&v.url!=null)
            v.evaluateJavascript("window.atlasViewport && window.atlasViewport()",null)
    }
    @JavascriptInterface fun message(json:String){
        if(json.length>65536)return
        v.post{
            if(!v.isAttachedToWindow||m.basic)return@post
            runCatching{
                val e=JSONArray(json)
                fun a()=e.getJSONArray(1)
                fun pt()=Geo(a().getDouble(1),a().getDouble(0))
                when(e.getString(0)){
                    "ready"->{
                        Log.i("AtlasRender","Image de carte disponible")
                        m.ready()
                        v.postVisualStateCallback(1L,object:WebView.VisualStateCallback(){
                            override fun onComplete(requestId:Long){
                                if(v.isAttachedToWindow)v.postInvalidateOnAnimation()
                            }
                        })
                    }
                    "projection"->if(m.laboDisponible){
                        Log.i("AtlasRender","Promenade · "+e.getString(1).take(16))
                    }
                    "rendu"->if(m.vulkan){
                        m.gpuStatus=e.getString(1).take(100)
                        Log.i("AtlasVulkan",m.gpuStatus)
                    }
                    "surface"->{
                        val dimensions=a()
                        Log.i("AtlasRender","Surface ${dimensions.getInt(0)} x ${dimensions.getInt(1)}, couleurs ${dimensions.getInt(2)}")
                    }
                    "agenda"->if(m.local.afficher&&m.page==Page.MAP&&m.picking==null&&!m.guiding&&m.journey==null){
                        m.local.visibles.getOrNull(e.getInt(1))?.let{m.details(it.lieu)}
                    }
                    "hydro"->m.hydro.ack(a())
                    "fleet"->m.world.snapshot(e.getJSONObject(1))
                    "sector"->m.world.gpsCity=e.getString(1).take(100)
                    "walk"->{
                        m.walk=e.getBoolean(1)
                        if(m.laboDisponible)Log.i("AtlasRender",if(m.walk)"Rue ouverte" else "Rue fermée")
                    }
                    "center"->if(m.mapReady){
                        val nouvellePente=a().getBoolean(2)
                        if(m.laboDisponible&&m.tilt!=nouvellePente)
                            Log.i("AtlasRender",if(nouvellePente)"Caméra 3D" else "Caméra 2D")
                        m.center=pt();m.tilt=nouvellePente;m.city=a().getString(3)
                        m.scale=a().getDouble(4);m.angle=a().getDouble(5)
                    }
                    "pin","tap"->m.tapped(pt(),if(e.getString(0)=="pin")a().getString(2) else null)
                    "drag"->m.follow=false
                }
            }
        }
    }
}
@SuppressLint("SetJavaScriptEnabled")
private fun web(ctx:Context,m:CarteModel)=WebView(ctx).apply {
    settings.apply{
        javaScriptEnabled=true;domStorageEnabled=true
        allowFileAccess=false;allowContentAccess=false;setGeolocationEnabled(false)
        mixedContentMode=WebSettings.MIXED_CONTENT_NEVER_ALLOW
        javaScriptCanOpenWindowsAutomatically=false;setSupportMultipleWindows(false)
    }
    settings.setSupportZoom(false)
    settings.builtInZoomControls=false
    isVerticalScrollBarEnabled=false
    overScrollMode=View.OVER_SCROLL_NEVER
    setOnTouchListener { view,event->
        if(event.actionMasked==android.view.MotionEvent.ACTION_DOWN)
            view.parent?.requestDisallowInterceptTouchEvent(true)
        false
    }
    // Une mesure en WRAP_CONTENT peut laisser le viewport CSS à zéro
    // lorsque la page ne contient que des éléments positionnés.
    layoutParams=ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT)
    webChromeClient=object:WebChromeClient(){
        override fun onConsoleMessage(msg:ConsoleMessage):Boolean{
            if(msg.messageLevel()==ConsoleMessage.MessageLevel.ERROR)
                Log.w("AtlasRender","Erreur moteur, module "+msg.sourceId().substringBefore('?').substringAfterLast('/').take(50)+" ligne "+msg.lineNumber())
            return true
        }
    }
    webViewClient=LocalAtlas(m)
    val events=MapEvents(this,m)
    addJavascriptInterface(events,"Angers")
    addOnLayoutChangeListener { _,_,top,_,bottom,_,_,_,_->events.measured(bottom-top) }
    m.sink={op,payload->
        if(m.laboDisponible && (op=="walk" || op=="back" || op=="tilt" || op=="zoom"))Log.i("AtlasRender","Commande $op")
        val args=JSONArray(listOf(op,payload)).toString()
        if(m.laboDisponible&&op=="tilt"){
            evaluateJavascript("window.carte&&window.carte(...$args)") {
                Log.i("AtlasRender","Commande de caméra traitée dans la WebView")
            }
        }else evaluateJavascript("window.carte&&window.carte(...$args)",null)
    }
    m.mapReady=false
    doOnLayout{view->
        events.measured(view.height)
        post{if(isAttachedToWindow)loadUrl(ORIGIN+"index.html")}
    }
}
/** Sonde locale au démarrage. Aucun pixel n’est écrit ni transmis. */
private fun verifySurface(w:WebView,m:CarteModel,attempt:Int=0){
    val window=(w.context as? Activity)?.window?:return
    if(!w.isAttachedToWindow||!w.hasWindowFocus()||m.page!=Page.MAP||m.walk||m.classic||m.basic||
        !m.mapReady||w.width<100||w.height<100)return
    val xy=IntArray(2)
    w.getLocationInWindow(xy)
    val rect=Rect(xy[0]+w.width/4,xy[1]+w.height*3/8,xy[0]+w.width*3/4,xy[1]+w.height*5/8)
    val sample=Bitmap.createBitmap(20,16,Bitmap.Config.ARGB_8888)
    try{
        PixelCopy.request(window,rect,sample,{code->
            val empty=code==PixelCopy.SUCCESS && (0 until 320).all{sample.getPixel(it%20,it/20)==android.graphics.Color.WHITE}
            sample.recycle()
            if(empty&&w.isAttachedToWindow&&w.hasWindowFocus()&&m.page==Page.MAP&&!m.walk&&!m.classic&&!m.basic){
                Log.w("AtlasRender","Surface blanche, contrôle ${attempt+1}")
                if(attempt==1){
                    w.setLayerType(View.LAYER_TYPE_SOFTWARE,null)
                    w.evaluateJavascript("window.dispatchEvent(new Event('resize'))",null)
                    w.postInvalidateOnAnimation()
                }
                if(attempt<3)w.postDelayed({verifySurface(w,m,attempt+1)},2600)
                else m.basicMode(automatic=true)
            }
        },w.handler)
    }catch(_:IllegalArgumentException){sample.recycle()}
}
@Composable fun AtlasView(m:CarteModel,modifier:Modifier){
    val ctx=LocalContext.current
    val owner=LocalLifecycleOwner.current
    if(m.basic){
        BasicMap(m,modifier)
        return
    }
    if(m.mapFailed)return
    val w=remember(m.mapVersion){
        runCatching{
            val version=WebView.getCurrentWebViewPackage()?.versionName?.substringBefore('.')?.toIntOrNull()?:0
            require(version>=105)
            web(ctx,m)
        }.getOrNull()
    }
    if(w==null){LaunchedEffect(m.mapVersion){m.basicMode(automatic=true)};return}
    val gpu=remember(w){GpuAtlas.attach(w,m)}
    Feed(m)
    LaunchedEffect(w,m.mapReady){
        if(!m.mapReady){delay(30000);if(!m.mapReady)m.basicMode(automatic=true)}
        else {delay(3500);verifySurface(w,m)}
    }
    DisposableEffect(w,owner){
        val obs=LifecycleEventObserver{_,e->when(e){
            Lifecycle.Event.ON_RESUME->w.onResume()
            Lifecycle.Event.ON_PAUSE->w.onPause()
            else->Unit
        }}
        owner.lifecycle.addObserver(obs)
        onDispose{owner.lifecycle.removeObserver(obs);gpu?.close();w.removeJavascriptInterface("Angers");w.destroy()}
    }
    key(w){
        AndroidView(factory={SurfaceAtlas(w,gpu)},modifier=modifier,update={
            it.showStreet(m.walk)
            it.importantForAccessibility=if(m.page==Page.MAP)View.IMPORTANT_FOR_ACCESSIBILITY_YES else View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
        })
    }
}

@Composable private fun BasicMap(m:CarteModel,modifier:Modifier){
    val app=LocalContext.current.applicationContext
    var data by remember { mutableStateOf<Atlas?>(null) }
    LaunchedEffect(Unit){
        data=withContext(Dispatchers.IO){runCatching{ LocalData.open(app) }.getOrNull()}
        if(data==null)m.mapFailed=true else m.ready()
    }
    val atlas=data?:return
    var plan by remember{mutableStateOf<Plan?>(null)}
    DisposableEffect(Unit){onDispose{plan?.close()}}
    AndroidView(modifier=modifier,factory={ctx->
        Plan(ctx,atlas,{m.tapped(it,null)},{point,scale,heading->
            if(m.basic){
                if(m.center!=point){
                    m.center=point
                    m.city=atlas.cities.minByOrNull{distance(point,it.point)}?.name?:"Angers"
                }
                m.scale=scale;m.angle=heading
            }
        },{m.follow=false}).also{plan=it}
    }, update={v->
        v.importantForAccessibility=if(m.page==Page.MAP)View.IMPORTANT_FOR_ACCESSIBILITY_YES else View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
        v.dark=m.dark
        v.sync(m.pin?.point?:m.destination?.point?.takeIf{m.journey!=null},m.fix,m.journey,m.tilt,m.follow,m.camera)
    })
}
