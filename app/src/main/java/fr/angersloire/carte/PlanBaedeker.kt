package fr.angersloire.carte

import android.content.Context
import androidx.compose.ui.unit.IntSize
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Matrix
import android.graphics.Paint

/** Deux calages indépendants. Les blancs du pli sont laissés à l'état-major. */
internal class PlanBaedeker(ctx:Context){
    private class Feuillet(ctx:Context,page:Int,coin:Geo,est:Geo,sud:Geo){
        private val document=ctx.assets.open("chrono/plan$page.png").use{
            BitmapFactory.decodeStream(it,null,BitmapFactory.Options().apply{inSampleSize=2;inPreferredConfig=android.graphics.Bitmap.Config.RGB_565})!!
        }
        private val base=floatArrayOf(0f,0f,document.width.toFloat(),0f,0f,document.height.toFloat())
        private val points=listOf(coin,est,sud).map{it.projeterAncien()}
        private val m=Matrix()
        private val espace=FloatArray(6)
        private val p=Paint(Paint.FILTER_BITMAP_FLAG)
        private val ouest=if(page==358).071f else .004f
        private val estLimite=if(page==358).996f else .92f
        fun contient(pt:PlanAncien):Boolean{
            val dx=pt.x-points[0].x;val dy=pt.y-points[0].y
            val a=points[1].x-points[0].x;val b=points[1].y-points[0].y
            val c=points[2].x-points[0].x;val d=points[2].y-points[0].y
            val u=(dx*d-dy*c)/(a*d-b*c);val v=(a*dy-b*dx)/(a*d-b*c)
            return u in ouest.toDouble()..estLimite.toDouble() && v in .04.. .944
        }
        fun dessiner(c:Canvas,zone:IntSize,cam:Chambre,densite:Double){
            for(i in points.indices){
                val p=cam.versEcran(points[i],densite)
                espace[2*i]=(p.x+zone.width*.5).toFloat();espace[2*i+1]=(p.y+zone.height*.5).toFloat()
            }
            if(!m.setPolyToPoly(base,0,espace,0,3))return
            c.save()
            c.concat(m)
            c.clipRect(document.width*ouest,document.height*.04f,document.width*estLimite,document.height*.944f)
            c.drawBitmap(document,0f,0f,p)
            c.restore()
        }
    }
    private val feuilles=listOf(
        Feuillet(ctx,358,Geo(47.4849033,-.5631146),Geo(47.4793813,-.5492863),Geo(47.4706562,-.5755537)),
        Feuillet(ctx,359,Geo(47.4785787,-.5488657),Geo(47.47323,-.5349145),Geo(47.4649264,-.5599343))
    )
    fun contient(pt:Geo)=feuilles.any{it.contient(pt.projeterAncien())}
    fun dessiner(c:Canvas,zone:IntSize,cam:Chambre,densite:Double)=feuilles.forEach{it.dessiner(c,zone,cam,densite)}
}
