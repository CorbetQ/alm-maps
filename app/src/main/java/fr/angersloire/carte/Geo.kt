package fr.angersloire.carte

import kotlin.math.*
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.Locale

data class Geo(val lat: Double, val lon: Double) {
    fun inRegion() = lat in 47.15..47.8 && lon in -1.05..-0.09
}
val centre = Geo(47.47091,-0.5597)
enum class Mode(val label:String) { WALK("À pied"), BIKE("Vélo"), CAR("Voiture"), TRANSIT("Irigo") }
data class Step(
    val at:Int,val instruction:String,
    val lanes:String="", val maneuver:String="", val sign:String="", val exitNumber:String=""
)
data class Journey(val points:List<Geo>, val meters:Double, val seconds:Int, val steps:List<Step>,val note:String="")
data class Fix(val point:Geo,val accuracy:Double,val bearing:Double?,val timeMs:Long)
data class Progress(val index:Int, val gap:Double,val remaining:Double,val step:Int,val nextMeters:Double,val snapped:Geo)
fun distance(a:Geo,b:Geo):Double {
    val dx=(a.lon-b.lon)*cos(Math.toRadians((a.lat+b.lat)*.5))
    return hypot(dx,a.lat-b.lat)*111195.08
}
fun metres(m:Double):String = if(m < 999.5) "${m.roundToInt()} m" else String.format(Locale.FRANCE,"%.1f km",m/1000)
fun duration(seconds:Int):String {
    val mins=max(1,(seconds+30)/60)
    return if(mins<60) "$mins min" else if(mins%60==0) "${mins/60} h" else "${mins/60} h ${mins%60}"
}
private object GuidageNatif {
    val charge by lazy { runCatching { System.loadLibrary("services") }.isSuccess }
    external fun projeter(path:ByteBuffer,lat:Double,lon:Double,scale:Double,previous:Double,
                          permitted:Double):DoubleArray?
}
class Guidance(private val path:Journey,natif:Boolean=true) {
    private var trace:ByteBuffer?=null
    internal var projectionsNatives=0
        private set
    private val p=path.points
    private val cum=DoubleArray(p.size)
    private var last:Double?=null
    private var lastTime=0L
    private var outside=0
    init {
        require(p.isNotEmpty())
        for(i in 1 until p.size) cum[i]=cum[i-1]+distance(p[i-1],p[i])
        if(natif&&p.size<=1_000_000&&GuidageNatif.charge){
            trace=try {
                ByteBuffer.allocateDirect(24*p.size).order(ByteOrder.nativeOrder()).also {
                    val out=it.asDoubleBuffer()
                    for(i in p.indices)out.put(p[i].lat).put(p[i].lon).put(cum[i])
                }
            }catch(_:OutOfMemoryError){null}
        }
    }
    fun locate(fix:Fix):Progress {
        val x=fix.point
        var best=Double.POSITIVE_INFINITY
        var at=0
        var snap=p.first()
        var along=0.0
        val scale=cos(Math.toRadians(x.lat))
        val permitted=max(55.0,(fix.timeMs-lastTime)*.047)
        val native=trace?.let {
            try { GuidageNatif.projeter(it,x.lat,x.lon,scale,last?:-1.0,permitted) }
            catch(_:LinkageError){trace=null;null}
        }
        if(native!=null){
            at=native[0].toInt()
            snap=Geo(native[1],native[2])
            along=native[3]
            projectionsNatives++
        }else for(i in 0 until p.lastIndex) {
            val a=p[i]; val b=p[i+1]
            val dx=(b.lon-a.lon)*scale
            val dy=b.lat-a.lat
            val r=((dx*(x.lon-a.lon)*scale+dy*(x.lat-a.lat))/max(1e-20,dx*dx+dy*dy)).coerceIn(0.0,1.0)
            val h=Geo(a.lat+r*dy,a.lon+r*(b.lon-a.lon))
            val m=cum[i]+r*(cum[i+1]-cum[i])
            val skipped=last?.let{max(0.0,abs(m-it)-permitted)}?:0.0
            val score=distance(h,x)+min(42.0,.38*skipped)
            if(score<best){ best=score;at=i;snap=h;along=m }
        }
        val gap=distance(snap,x)
        if(fix.accuracy<=40&&gap<=max(30.0,fix.accuracy*1.6)){last=along;lastTime=fix.timeMs}
        val idx=path.steps.indexOfFirst { cum[it.at.coerceIn(cum.indices)]>=along-1.0 }
        val n=if(idx<0) max(0,path.steps.lastIndex) else idx
        val next=path.steps.getOrNull(n)?.let{cum[it.at.coerceIn(cum.indices)]}?:cum.last()
        return Progress(at,gap,max(0.0,cum.last()-along),n,max(0.0,next-along),snap)
    }
    fun needsReroute(fix:Fix,progress:Progress,mode:Mode):Boolean {
        outside=if(fix.accuracy<=32 && progress.gap>max(if(mode==Mode.CAR) 38.0 else 24.0,fix.accuracy*1.8)) outside+1 else 0
        return outside>=3 && mode!=Mode.TRANSIT
    }
}
fun coordinates(f:Geo)=String.format(Locale.US,"%.5f, %.5f",f.lat,f.lon)
fun Geo.pair()=listOf(lon,lat)
