package fr.angersloire.carte

import android.graphics.*
import android.view.*
import android.webkit.WebView
import android.widget.FrameLayout
import java.nio.ByteBuffer

/** Le WebView conserve les commandes accessibles, les panoramas et les précipitations.
 * La texture Android placée dessous reçoit les images Vulkan prémultipliées.
 */
internal class SurfaceAtlas(private val web:WebView,private val bridge:GpuAtlas?,
                            private val bench:Boolean=false):FrameLayout(web.context) {
    private val sky=object:View(context){
        var night=-1
        val brush=Paint()
        override fun onDraw(canvas:Canvas){
            val w=width.toFloat()
            val h=height.toFloat()
            if(w<=0f||h<=0f)return
            val colors=when(night){
                2->intArrayOf(0xff0b1737.toInt(),0xff2a416a.toInt(),0xff596781.toInt(),0xff283e57.toInt())
                1->intArrayOf(0xff536b99.toInt(),0xffefa57c.toInt(),0xfffad1a4.toInt(),0xff748698.toInt())
                else->intArrayOf(0xff66b8e4.toInt(),0xffbadff0.toInt(),0xffe0edf1.toInt(),0xffc2d2cd.toInt())
            }
            brush.shader=LinearGradient(0f,0f,0f,h,colors,floatArrayOf(0f,if(night==1).39f else .32f,if(night==2).55f else .53f,1f),Shader.TileMode.CLAMP)
            canvas.drawRect(0f,0f,w,h,brush)
            if(night==0){
                canvas.save()
                canvas.scale(w/h,1f)
                brush.shader=RadialGradient(h*.79f,h*.04f,h*.27f,0xccfff5ce.toInt(),0x00fff5ce,Shader.TileMode.CLAMP)
                canvas.drawRect(0f,0f,h,h,brush)
                canvas.restore()
            }
        }
    }
    private val texture=TextureView(context)
    private var count=0L
    private var waiting:(()->Unit)?=null
    private var surface:Surface?=null
    private var resize=false
    val available get()=surface?.isValid==true && texture.isAvailable
    init{
        if(bridge!=null){
            bridge.screen=this
            texture.isOpaque=false
            web.setBackgroundColor(Color.TRANSPARENT)
            texture.importantForAccessibility=IMPORTANT_FOR_ACCESSIBILITY_NO
            sky.importantForAccessibility=IMPORTANT_FOR_ACCESSIBILITY_NO
            addView(sky,LayoutParams(-1,-1))
            addView(texture,LayoutParams(-1,-1))
            texture.surfaceTextureListener=object:TextureView.SurfaceTextureListener{
                override fun onSurfaceTextureAvailable(st:SurfaceTexture,w:Int,h:Int){
                    if(bench)st.setDefaultBufferSize(720,450)
                    surface=Surface(st)
                    bridge.replace(surface)
                    if(resize&&!bench)requestFrame()
                    resize=true
                }
                override fun onSurfaceTextureSizeChanged(st:SurfaceTexture,w:Int,h:Int){
                    if(bench)st.setDefaultBufferSize(720,450) else requestFrame()
                }
                override fun onSurfaceTextureDestroyed(st:SurfaceTexture):Boolean{
                    val previous=surface
                    surface=null
                    bridge.replace(null){previous?.release();st.release()}
                    waiting?.invoke()
                    return false
                }
                override fun onSurfaceTextureUpdated(st:SurfaceTexture){
                    count++
                    waiting?.invoke()
                }
            }
        }
        showStreet(bench)
        addView(web,LayoutParams(-1,-1))
    }

    private fun requestFrame(){
        if(web.isAttachedToWindow)web.evaluateJavascript("window.dispatchEvent(new Event('resize'))",null)
    }

    fun showStreet(active:Boolean){
        val show=if(active) VISIBLE else GONE
        sky.visibility=show
        texture.visibility=show
    }

    fun prepare(night:Float):Long{
        val value=if(night>.65f)2 else if(night>.2f)1 else 0
        if(value!=sky.night){sky.night=value;sky.invalidate()}
        return count
    }

    // L'événement peut arriver avant le retour de vkQueuePresentKHR.
    fun afterUpdate(before:Long,done:(Boolean)->Unit){
        if(count>before||!available){done(count>before&&available);return}
        val timeout=Runnable{waiting?.invoke()}
        waiting={
            waiting=null
            removeCallbacks(timeout)
            done(count>before&&available)
        }
        postDelayed(timeout,2500)
    }

    // Capture uniquement pour les cinq poses de contrôle hors chronomètre.
    fun readback():ByteArray?{
        if(!bench||!available)return null
        val b=texture.getBitmap(720,450)?:return null
        return try{
            if(b.byteCount!=720*450*4||b.config!=Bitmap.Config.ARGB_8888)return null
            ByteArray(b.byteCount).also{b.copyPixelsToBuffer(ByteBuffer.wrap(it))}
        }finally{b.recycle()}
    }
}
