package fr.angersloire.carte

import android.annotation.SuppressLint
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.webkit.*
import org.json.JSONObject
import org.json.JSONArray
import java.io.ByteArrayInputStream
import java.io.File
import java.nio.file.Files
import java.nio.file.StandardCopyOption
import java.util.zip.GZIPInputStream

class Atlas(private val app:Context) {
    val places=app.assets.open("lieux.bin").use(::Places)
    val routes=app.assets.open("routes.bin").use(::Routes)
    val irigo=app.assets.open("irigo.bin").use(::Irigo)
    val cities=app.assets.open("atlas/data/territoire.json").bufferedReader().use {
        val c=JSONObject(it.readText()).getJSONArray("cities")
        List(c.length()) { i->
            val o=c.getJSONObject(i)
            val a=o.getJSONArray("center")
            Place("commune:"+o.getString("code"),o.getString("name"),Geo(a.getDouble(1),a.getDouble(0)),"Commune")
        }.sortedBy{it.name}
    }
    private val db:SQLiteDatabase
    init {
        val dir=app.noBackupFilesDir
        val path=File(dir,"angers-"+BuildConfig.VERSION_CODE+".mbtiles")
        if(!path.exists()){
            val tmp=File(dir,"angers.tmp")
            app.assets.open("carte/angers.mbtiles").use { src->tmp.outputStream().use { src.copyTo(it) } }
            Files.move(tmp.toPath(),path.toPath(),StandardCopyOption.REPLACE_EXISTING)
            dir.listFiles()?.filter{it!=path && it.name.endsWith(".mbtiles")}?.forEach{it.delete()}
        }
        db=SQLiteDatabase.openDatabase(path.path,null,SQLiteDatabase.OPEN_READONLY or SQLiteDatabase.NO_LOCALIZED_COLLATORS)
    }
    fun getTile(z:Int,x:Int,y:Int):ByteArray {
        if(z !in 10..16) return byteArrayOf()
        val args=arrayOf(z.toString(),x.toString(),((1 shl z)-y-1).toString())
        return db.rawQuery("SELECT tile_data FROM tiles WHERE zoom_level=? AND tile_column=? AND tile_row=?", args).use {
            if(it.moveToFirst())it.getBlob(0) else byteArrayOf()
        }
    }
}

object LocalData {
    @Volatile private var instance:Atlas?=null
    @Synchronized fun open(context:Context):Atlas = instance?:Atlas(context.applicationContext).also{ instance=it }
}

private fun response(type:String,data:ByteArray):WebResourceResponse {
    val stream=ByteArrayInputStream(data)
    val gzip=data.size>1 && data[0]==31.toByte() && data[1]==139.toByte()
    return WebResourceResponse(type,if(type.startsWith("text/")) "UTF-8" else null,
        if(gzip)GZIPInputStream(stream) else stream)
}

@SuppressLint("SetJavaScriptEnabled")
class CarteView(context:Context, private val data:Atlas, val onPoint:(Geo)->Unit,
    val onCenter:(Geo)->Unit, val onDetach:()->Unit, val onReady:(Boolean)->Unit):WebView(context) {
    private var ready=false
    private var previous:Journey?=null
    private var oldTilt:Boolean?=null
    private var oldDest:Geo?=null
    private var oldFix:Fix?=null
    private var lastAction:Camera?=null
    private var wasFollowing=false
    private val staticFiles=mapOf("index.html" to "text/html","carte.js" to "text/javascript",
        "maplibre-gl.js" to "text/javascript","maplibre-gl.css" to "text/css",
        "0-255.pbf" to "application/x-protobuf","256-511.pbf" to "application/x-protobuf","8192-8447.pbf" to "application/x-protobuf")
    init {
        settings.javaScriptEnabled=true
        settings.allowContentAccess=false
        settings.allowFileAccess=false
        settings.domStorageEnabled=false
        settings.mixedContentMode=WebSettings.MIXED_CONTENT_NEVER_ALLOW
        contentDescription="Carte interactive. Touchez un point pour le choisir ou utilisez la recherche."
        webViewClient=object:WebViewClient(){
            override fun shouldOverrideUrlLoading(v:WebView,r:WebResourceRequest)=true
            override fun shouldInterceptRequest(v:WebView,r:WebResourceRequest):WebResourceResponse {
                val u=r.url
                fun reject()=WebResourceResponse("text/plain","utf-8",404,"Absent",emptyMap(),ByteArrayInputStream(byteArrayOf()))
                if(u.host!="atlas.local"||u.scheme!="https")return reject()
                val p=u.pathSegments
                return try {
                    if(p.size==4&&p[0]=="tiles"){
                        response("application/x-protobuf",data.getTile(p[1].toInt(),p[2].toInt(),p[3].toInt()))
                    }else if(p.firstOrNull()=="carte"){
                        val name=p.last()
                        val mime=staticFiles[name]?:return reject()
                        WebResourceResponse(mime,if(mime.startsWith("text/")) "UTF-8" else null,
                            context.assets.open("carte/"+name))
                    }else reject()
                } catch(_:Exception){reject()}
            }
        }
        addJavascriptInterface(object {
            @JavascriptInterface fun touch(lat:Double,lon:Double){post{onPoint(Geo(lat,lon))}}
            @JavascriptInterface fun center(lat:Double,lon:Double){post{onCenter(Geo(lat,lon))}}
            @JavascriptInterface fun detached(){post{onDetach()}}
            @JavascriptInterface fun ready(){post{this@CarteView.ready=true;onReady(true)}}
            @JavascriptInterface fun failed(){post{onReady(false)}}
        },"Mobile")
        loadUrl("https://atlas.local/carte/index.html")
    }
    fun sync(dest:Geo?, fix:Fix?, route:Journey?, tilt:Boolean, follow:Boolean, action:Camera?) {
        if(!ready)return
        val changed=previous!==route
        if(!changed && oldTilt==tilt && oldDest==dest && oldFix==fix && wasFollowing==follow && lastAction===action)return
        val cmd=JSONObject()
        if(changed){
            cmd.put("line",JSONArray(route?.points?.map{ it.pair() }?:emptyList<List<Double>>()))
            cmd.put("overview",route!=null && !follow)
        }
        if(oldTilt!=tilt)cmd.put("tilt",tilt)
        if(dest!=null)cmd.put("destination",JSONArray(dest.pair()))
        if(fix!=null && fix.point.inRegion()){
            cmd.put("gps",JSONArray(fix.point.pair()))
            if(tilt&&route!=null&&fix.bearing!=null)cmd.put("bearing",fix.bearing)
            cmd.put("follow",follow&&(oldFix!=fix||!wasFollowing))
        }
        if(action!=null && lastAction!==action){
            if(action.point!=null)cmd.put("focus",JSONArray(action.point.pair())).put("zoom",action.zoom)
            if(action.delta!=0)cmd.put("delta",action.delta)
            if(action.north)cmd.put("north",true)
        }
        previous=route;oldDest=dest;oldFix=fix;oldTilt=tilt;lastAction=action;wasFollowing=follow
        evaluateJavascript("window.showMap($cmd)",null)
    }
}
class Camera(val point:Geo?=null,val zoom:Double=17.0,val delta:Int=0,val north:Boolean=false)
