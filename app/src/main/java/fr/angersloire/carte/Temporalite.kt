package fr.angersloire.carte

import java.nio.ByteBuffer
import kotlin.math.*

internal object ChronoNative {
    init { System.loadLibrary("services") }
    external fun indexer(source:ByteBuffer):ByteBuffer?
    external fun projeter(index:ByteBuffer,sortie:ByteBuffer,x:Double,y:Double,
        sx:Double,sy:Double,tilt:Double,hauteur:Double,largeur:Int,taille:Int,an:Int,autre:Int):Int
}

private const val MONDE=16777216.0
internal data class PlanAncien(val x:Double,val y:Double){
    fun geo()=Geo(Math.toDegrees(atan(sinh(PI*(1-2*y/MONDE)))),360*x/MONDE-180)
}
internal fun Geo.projeterAncien()=PlanAncien((lon+180)*MONDE/360,(1-asinh(tan(Math.toRadians(lat)))/PI)*MONDE*.5)
internal fun coteTuile(z:Int)=256.0*2.0.pow(16-z)
internal data class CleAncienne(val an:Int,val z:Int,val x:Int,val y:Int){
    fun parent(niveau:Int):CleAncienne {
        require(niveau in 0..z)
        return CleAncienne(an,niveau,x shr (z-niveau),y shr (z-niveau))
    }
    val anFond get()=if(an==1925)1950 else an
    val chemin get()="chrono/fonds/${anFond}/$z/$x/$y.img"
}

internal data class Chambre(val cible:Geo,val niveau:Double=16.0,val angle:Double=0.0,val volumes:Boolean=false) {
    val centre=cible.projeterAncien()
    val pente=if(volumes).62 else 1.0
    fun echelle(densite:Double)=densite*2.0.pow(niveau-16)
    fun hauteur(densite:Double)=sqrt(1-pente*pente)*echelle(densite)*MONDE/(40075016.69*cos(Math.toRadians(cible.lat)))
    fun versPlan(dx:Double,dy:Double,densite:Double):PlanAncien{
        val s=echelle(densite)
        return PlanAncien(centre.x+(cos(angle)*dx+sin(angle)*dy/pente)/s,
            centre.y+(cos(angle)*dy/pente-sin(angle)*dx)/s)
    }
    fun versEcran(p:PlanAncien,densite:Double):PlanAncien{
        val dx=p.x-centre.x;val dy=p.y-centre.y;val s=echelle(densite)
        return PlanAncien((dx*cos(angle)-dy*sin(angle))*s,(dy*cos(angle)+dx*sin(angle))*s*pente)
    }
    /** Conserve le lieu sous les doigts, y compris au niveau de zoom limite. */
    fun geste(x:Double,y:Double,dx:Double,dy:Double,zoom:Double,tour:Double,densite:Double):Chambre{
        if(!zoom.isFinite()||zoom<=0||!tour.isFinite()||!dx.isFinite()||!dy.isFinite()||
            !x.isFinite()||!y.isFinite()||densite<=0||!densite.isFinite())return this
        val point=versPlan(x,y,densite)
        val vue=copy(niveau=(niveau+log2(zoom)).coerceIn(11.0,20.0),
            angle=atan2(sin(angle+tour),cos(angle+tour)))
        val decalage=vue.versPlan(x+dx,y+dy,densite)
        val p=PlanAncien(centre.x+point.x-decalage.x,centre.y+point.y-decalage.y).geo()
        return vue.copy(cible=Geo(p.lat.coerceIn(47.15,47.8),p.lon.coerceIn(-1.05,-.09)))
    }
    fun tuiles(epoque:Epoque,w:Int,h:Int,densite:Double):List<CleAncienne>{
        if(w<=0||h<=0||densite<=0)return emptyList()
        var z=niveau.roundToInt().coerceIn(epoque.minZoom,epoque.maxZoom)
        val rx=(abs(cos(angle))*w+abs(sin(angle))*h/pente)/echelle(densite)*.5
        val ry=(abs(sin(angle))*w+abs(cos(angle))*h/pente)/echelle(densite)*.5
        while(z>epoque.minZoom&&(2*rx/coteTuile(z)+2)*(2*ry/coteTuile(z)+2)>54)z--
        // Les calages de l’entre-deux-guerres sont disponibles à ces trois niveaux.
        if(epoque.an==1925)z=when{z>=15->15;z>=13->13;else->11}
        val step=coteTuile(z)
        val cx=centre.x/step;val cy=centre.y/step
        return buildList{
            for(i in floor(cx-rx/step).toInt()..floor(cx+rx/step).toInt())
                for(j in floor(cy-ry/step).toInt()..floor(cy+ry/step).toInt())
                    add(CleAncienne(epoque.an,z,i,j))
        }.sortedBy{(it.x+.5-cx).pow(2)+(it.y+.5-cy).pow(2)}
    }
}

internal data class Reperage(val nom:String,val point:Geo,val debut:Int,val fin:Int,
    val texte:String,val source:String,val url:String){
    val periode get()=if(debut==fin)debut.toString() else "$debut–$fin"
    fun couvre(an:Int)=an!=0 && an in debut..fin
}
internal data class PaireTemps(val gauche:Int=1950,val droite:Int=0,val comparer:Boolean=false){
    fun changer(an:Int,aDroite:Boolean):PaireTemps=when{
        aDroite&&an==gauche || !aDroite&&an==droite -> inverser()
        aDroite -> copy(droite=an)
        else -> copy(gauche=an)
    }
    fun inverser()=copy(gauche=droite,droite=gauche)
    fun visible(an:Int)=an==gauche||(comparer&&an==droite)
}
