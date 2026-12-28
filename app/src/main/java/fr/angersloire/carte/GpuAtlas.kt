package fr.angersloire.carte

import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.Surface
import android.webkit.WebView
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.concurrent.Executors

/**
 * La page locale possède la caméra. Le thread Vulkan possède toutes les ressources
 * natives de cette WebView. Le canal binaire n'est jamais installé dans les
 * documents annexes. Une commande et un seul fragment en vol.
 */
internal class GpuAtlas private constructor(
    private val view: WebView, private val model: CarteModel
) : AutoCloseable {
    private val ui = Handler(Looper.getMainLooper())
    private val executor = Executors.newSingleThreadExecutor { r -> Thread(r, "Carte-Vulkan") }
    private var handle = 0L // accès sur le seul thread Vulkan
    private var closed = false
    private var disposed = false
    private val deferred=mutableListOf<()->Unit>()
    private var busy = false
    private val measured = mutableSetOf<Int>()

    var screen:SurfaceAtlas?=null
    private external fun window(handle:Long,surface:Surface?)
    private var target:Surface?=null // thread de rendu

    fun replace(surface:Surface?,after:()->Unit={}){
        if(closed){
            if(disposed)after() else deferred.add(after)
            return
        }
        executor.execute {
            try{
                target=surface
                if(handle!=0L)window(handle,surface)
            }finally{ui.post{after()}}
        }
    }

    private external fun create(): Long
    private external fun receive(handle: Long, bytes: ByteArray): ByteArray?
    private external fun dispose(handle: Long)

    private fun connect() {
        WebViewCompat.addWebMessageListener(view, "AtlasGPU", setOf(ORIGIN)) { _, message, origin, main, reply ->
            if (closed || !main || origin.toString().trimEnd('/') != ORIGIN ||
                message.type != WebMessageCompat.TYPE_ARRAY_BUFFER) return@addWebMessageListener
            val bytes = message.arrayBuffer
            if (busy || bytes.size !in 17..(1024 * 1024 + 16)) {
                respond(reply, null)
                return@addWebMessageListener
            }
            val header = ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN)
            val action = header.int
            val offset = header.getInt(12)
            if(action==9){
                val capture=if(offset==0 && bytes.size==20 && model.laboDisponible)
                    runCatching{screen?.readback()}.getOrNull() else null
                respond(reply,capture)
                return@addWebMessageListener
            }
            if(action==1&&model.laboDisponible){
                val total=header.getInt(8)
                if(offset==0)Log.i("AtlasVulkan","Chargement de la rue · $total octets")
                else if(offset%(16*1024*1024)==0 || offset+bytes.size-16==total)
                    Log.i("AtlasVulkan","Rue reçue · ${offset+bytes.size-16} / $total octets")
            }
            if(action==8&&screen?.available!=true){
                if(measured.add(81))Log.w("AtlasVulkan","Surface directe indisponible")
                respond(reply,null)
                return@addWebMessageListener
            }
            if(action==8&&offset==0&&bytes.size>=40)
                before=screen?.prepare(header.getFloat(36))?:0L
            if (offset == 0) started = System.nanoTime()
            busy = true
            executor.execute {
                val result = runCatching {
                    if (handle == 0L) {
                        System.loadLibrary("carte")
                        handle = create()
                        if(handle!=0L&&target!=null)window(handle,target)
                    }
                    if (handle == 0L) null else receive(handle, bytes)
                }.getOrNull()
                ui.post {
                    busy = false
                    if (!closed) {
                        if (result == null) {
                            model.gpuStatus = "Calcul indisponible · reprise avec le rendu classique"
                            Log.w("AtlasVulkan", "Repli du calcul $action")
                        } else if (result.isNotEmpty() && action==1 && measured.add(1)){
                            Log.i("AtlasVulkan","Rue chargée sur le GPU")
                        } else if (result.isNotEmpty() && action in 2..8 && action!=5 && measured.add(action)) {
                            val label = when (action) {
                                2 -> "Promenade"
                                3 -> "Survol 3D"
                                6 -> "Relief LiDAR"
                                7 -> "Survol C++"
                                8 -> "Promenade directe"
                                else -> "Déplacement"
                            }
                            val ms = (System.nanoTime() - started) / 1000000
                            val moteur=if(action==7) "Processeur" else "Vulkan"
                            model.gpuStatus = "$moteur · $label · premier calcul $ms ms"
                            Log.i("AtlasVulkan", "Calcul $action · ${result.size} octets · $ms ms")
                        }
                        val active=screen
                        if(action==8 && result?.size==4 && active!=null){
                            busy=true
                            active.afterUpdate(before){shown->
                                busy=false
                                if(!closed){
                                    if(shown&&measured.add(80))Log.i("AtlasVulkan","Image directe présentée sur la texture Android")
                                    respond(reply,if(shown)result else null)
                                }
                            }
                        }else respond(reply, result)
                    }
                }
            }
        }
        model.gpuStatus = "Vulkan en attente du premier calcul"
        Log.i("AtlasVulkan", "Canal binaire installé")
    }

    private var before=0L
    private var started = 0L
    private fun respond(reply: JavaScriptReplyProxy, data: ByteArray?) {
        // La trame d'origine peut avoir été fermée pendant un changement de vue.
        runCatching {
            when {
                data == null -> reply.postMessage("erreur")
                data.isEmpty() -> reply.postMessage("suite")
                else -> reply.postMessage(data)
            }
        }
    }

    override fun close() {
        if (closed) return
        closed = true
        runCatching { WebViewCompat.removeWebMessageListener(view, "AtlasGPU") }
        executor.execute {
            try{if (handle != 0L) dispose(handle)}
            finally{ui.post{
                disposed=true
                deferred.forEach{it()}
                deferred.clear()
            }}
        }
        executor.shutdown()
    }

    companion object {
        private const val ORIGIN = "https://appassets.androidplatform.net"
        fun attach(view: WebView, model: CarteModel, laboratoire: Boolean = false): GpuAtlas? {
            if (!model.vulkan && !(laboratoire && model.laboDisponible)) return null
            return runCatching {
                check(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))
                check(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_ARRAY_BUFFER))
                GpuAtlas(view, model).also { it.connect() }
            }.getOrElse {
                model.gpuStatus = "WebView incompatible · rendu classique"
                Log.w("AtlasVulkan", model.gpuStatus)
                null
            }
        }
    }
}
