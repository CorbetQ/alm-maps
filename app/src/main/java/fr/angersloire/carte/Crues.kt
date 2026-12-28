package fr.angersloire.carte

import org.json.JSONArray
import org.json.JSONObject
import java.io.InputStream
import java.util.zip.GZIPInputStream
import kotlin.math.*

internal data class Echeance(val date:Long,val bas:Int,val central:Int,val haut:Int)
internal data class Prevision(val edition:Long,val valeurs:List<Echeance>){
    fun valides(now:Long)=if(edition in now-36*60*MINUTE..now+2*MINUTE)valeurs.filter{it.date>now} else emptyList()
    fun repères(now:Long):List<Echeance>{
        val demain=valides(now)
        if(demain.isEmpty())return emptyList()
        return listOfNotNull(demain.first(),demain.firstOrNull{it.date>=now+6*60*MINUTE},
            demain.firstOrNull{it.date>=now+24*60*MINUTE},demain.maxByOrNull{it.central},demain.last())
            .distinctBy{it.date}.sortedBy{it.date}
    }
}
internal fun lirePrevision(obj:JSONObject,id:String,now:Long):Prevision?{
    if(obj.optString("CdStationHydro")!=id||obj.optString("GrdSimul")!="H")return null
    val premiere=obj.optLong("DtProdSimul")
    if(premiere !in now-36*60*MINUTE..now+2*MINUTE)return null
    val data=obj.optJSONArray("Prevs")?:return null
    val valeurs=sortedMapOf<Long,Echeance>()
    for(i in 0 until data.length()){
        val row=data.optJSONArray(i)?:continue
        val t=row.optLong(0)
        if(t<=now||t>now+10*24*60*MINUTE)continue
        val a=row.optDouble(1);val b=row.optDouble(2);val c=row.optDouble(3)
        if(a in -10.0..30.0&&c in a..30.0&&b in a..c)
            valeurs[t]=Echeance(t,(1000*a).roundToInt(),(1000*b).roundToInt(),(1000*c).roundToInt())
    }
    return if(valeurs.isEmpty())null else Prevision(premiere,valeurs.values.toList())
}
internal data class Episode(val mois:String,val hauteurs:Map<String,Int>){
    fun rapprochement(list:List<Stage>)=list.filter{it.limits.keys==hauteurs.keys}.minByOrNull{s->
        hauteurs.entries.sumOf{(k,v)->abs(s.limits.getValue(k)-v)}
    }
}
// Repères Vigicrues, station.json / VigilanceCrues.CruesHistoriques, lus le 28/12/2026.
// Les maxima mensuels ne sont pas nécessairement simultanés.
internal val episodes=listOf(
    Episode("Janvier 1995",mapOf("M410191050" to 6540,"M073061010" to 7380)),
    Episode("Février 2021",mapOf("M410191050" to 5370,"M073061010" to 5590)),
    Episode("Décembre 1982",mapOf("L800001020" to 6050,"L870001010" to 5700)),
    Episode("Février 2014",mapOf("L800001020" to 3550,"L870001010" to 4160)),
    Episode("Décembre 1982",mapOf("M530001010" to 6450,"M612001010" to 6060)),
    Episode("Janvier 1995",mapOf("M530001010" to 5890,"M612001010" to 5460))
)

private val echelle=6378137*cos(Math.toRadians(47.47))
private val y0=asinh(tan(Math.toRadians(47.47)))
private data class XY(val x:Double,val y:Double){
    constructor(p:Geo):this(echelle*Math.toRadians(p.lon+.555),echelle*(y0-asinh(tan(Math.toRadians(p.lat)))))
}

/** Test pair-impair comme le dessin, y compris les îlots. Intersection en plan uniquement. */
internal class ZoneCrue(private val anneaux:List<DoubleArray>){
    private val x1=anneaux.minOf{a->a.indices.step(2).minOf{a[it]}}
    private val x2=anneaux.maxOf{a->a.indices.step(2).maxOf{a[it]}}
    private val y1=anneaux.minOf{a->(1 until a.size step 2).minOf{a[it]}}
    private val y2=anneaux.maxOf{a->(1 until a.size step 2).maxOf{a[it]}}
    internal fun contient(x:Double,y:Double):Boolean{
        if(x !in x1..x2||y !in y1..y2)return false
        var ded= false
        for(a in anneaux){
            var i=a.size-2
            for(j in a.indices step 2){
                if((a[i+1]>y)!=(a[j+1]>y)&&x<(a[j]-a[i])*(y-a[i+1])/(a[j+1]-a[i+1])+a[i])ded=!ded
                i=j
            }
        }
        return ded
    }
    internal fun traverse(x:Double,y:Double,u:Double,v:Double):Boolean{
        if(min(x,u)>x2||max(x,u)<x1||min(y,v)>y2||max(y,v)<y1)return false
        val dx=u-x;val dy=v-y
        for(a in anneaux){
            var i=a.size-2
            for(j in a.indices step 2){
                val ex=a[j]-a[i];val ey=a[j+1]-a[i+1]
                val det=dx*ey-dy*ex
                if(det!=0.0){
                    val px=a[i]-x;val py=a[i+1]-y
                    val t=(px*ey-py*ex)/det
                    if(t in 0.0..1.0&&(px*dy-py*dx)/det in 0.0..1.0)return true
                }
                i=j
            }
        }
        return false
    }
    fun contient(p:Geo)=XY(p).let{contient(it.x,it.y)}
    fun croise(path:List<Geo>):Boolean{
        if(path.isEmpty())return false
        var a=XY(path.first())
        if(contient(a.x,a.y))return true
        for(i in 1 until path.size){
            val b=XY(path[i])
            if(traverse(a.x,a.y,b.x,b.y))return true
            a=b
        }
        return false
    }
}
internal fun lireZones(src:InputStream):List<ZoneCrue>{
    val zones=GZIPInputStream(src).bufferedReader().use{JSONArray(it.readText())}
    return List(zones.length()){i->
        val rings=zones.getJSONObject(i).getJSONArray("rings")
        ZoneCrue(List(rings.length()){j->
            val row=rings.getJSONArray(j)
            require(row.length()>=6&&row.length()%2==0)
            DoubleArray(row.length()){row.getDouble(it)}
        })
    }
}
internal data class Exposition(val route:Boolean,val favoris:List<String>,val erreur:Boolean=false)
