package fr.angersloire.carte

import java.io.DataInputStream
import java.io.File
import kotlin.math.*

/** Contrôles différentiels sur les données effectivement embarquées.
 * Les temps incluent JNI, rattachement, calcul et description du trajet.
 * Le chrono sert au diagnostic local, jamais de seuil absolu sur matériel partagé. */
fun main(){
    val main=File("app/src/main/assets/routes.bin")
    val extra=File("app/src/main/assets/mobilite.bin")
    val reference=Routes(main.inputStream(),extra.inputStream(),natif=false)
    val engine=Routes(main.inputStream(),extra.inputStream())
    val gare=Geo(47.46445,-.55685)
    val towns=File("tests/RoutesCentres.tsv").readLines().map{
        val (_,lat,lon)=it.split('\t')
        Geo(lat.toDouble(),lon.toDouble())
    }
    check(towns.size==29)
    var requests=0
    var matched=0
    var gps=0
    val times=Array(2){mutableListOf<Long>()}
    fun compare(from:Geo,to:Geo,m:Mode,p:RouteProfile=RouteProfile(),cuts:List<Geo> = emptyList(),
                measure:Boolean=false):Journey? {
        val calls=engine.recherchesNatives
        fun route(i:Int):Journey? {
            val t=System.nanoTime()
            val j=(if(i==0)reference else engine).route(from,to,m,p,cuts)
            if(measure)times[i].add(System.nanoTime()-t)
            return j
        }
        val a=route(requests and 1)
        val b=route(1-(requests and 1))
        requests++
        check(a==b){"Divergence $m $p $from → $to, distances ${a?.meters} et ${b?.meters}"}
        if(a!=null){
            check(engine.recherchesNatives==calls+1){"Repli Kotlin inattendu $m $p"}
            matched++
        }
        return a
    }
    fun track(j:Journey){
        val a=Guidance(j,false)
        val b=Guidance(j)
        var count=0
        for(i in j.points.indices step max(1,j.points.size/16)){
            val point=j.points[i]
            val x=point.copy(lat=point.lat+(i%7-3)*.00001)
            val fix=Fix(x,if(i%5==1)65.0 else 4.0,null,1000L*count++)
            val u=a.locate(fix)
            val v=b.locate(fix)
            check(u==v){"Projection divergente $u $v"}
            check(a.needsReroute(fix,u,Mode.CAR)==b.needsReroute(fix,v,Mode.CAR))
        }
        check(b.projectionsNatives==count)
        gps+=count
    }
    val east=Geo(47.47433,-.55268)
    val west=Geo(47.47423,-.55319)
    for(m in listOf(Mode.WALK,Mode.BIKE,Mode.CAR)){
        compare(east,west,m)
        compare(west,east,m)
        compare(gare,gare,m)
        compare(Geo(47.473837,-.57567),Geo(47.47386,-.575472),m)
        compare(gare,Geo(0.0,0.0),m)
        compare(gare,Geo(Double.NaN,0.0),m)
    }
    compare(gare,east,Mode.TRANSIT)
    compare(gare,east,Mode.BIKE,RouteProfile(TravelStyle.CHAIR))
    println("Sens uniques, virages, distances nulles, refus hors graphe validés")
    for(m in listOf(Mode.CAR,Mode.BIKE,Mode.WALK)){
        val profiles=TravelStyle.entries.map{RouteProfile(it)}.filter{it.supports(m)}+when(m){
            Mode.CAR->listOf(RouteProfile(avoidTolls=true),RouteProfile(avoidFast=true),
                             RouteProfile(avoidTolls=true,avoidFast=true))
            Mode.WALK->listOf(RouteProfile(avoidSteps=true))
            else->emptyList()
        }
        for(profile in profiles){
            for(town in towns){
                val j=compare(gare,town,m,profile,measure=true)
                if(profile==RouteProfile()){
                    checkNotNull(j)
                    track(j)
                    compare(gare,town,m,cuts=listOf(j.points[j.points.size/2]))
                }
            }
            println("$m $profile, contrôles cumulés $requests")
        }
    }
    println("Médianes des ${times[0].size} recherches vers les 29 communes, Kotlin puis C++ (ms) "+
        times.map{it.sorted()[it.size/2]/1_000_000.0})
    // Une requête par relation et par mode réellement interdit, aux points
    // intérieurs des deux tronçons d'extrémité, pour exercer les chaînes.
    var rules=0
    var attempts=0
    DataInputStream(main.inputStream().buffered()).use { data->
        check(data.readInt()==0x414c4331)
        val nodes=data.readInt()
        val n=data.readInt()
        val points=data.readInt()
        val names=data.readInt()
        rules=data.readInt()
        repeat(5){data.readInt()}
        repeat(names){data.skipNBytes(data.readUnsignedShort().toLong())}
        data.skipNBytes(nodes.toLong())
        val offset=IntArray(n+1)
        for(i in 0 until n){
            data.skipNBytes(8)
            offset[i+1]=offset[i]+data.readUnsignedShort()
            data.skipNBytes(14)
        }
        check(offset.last()==points)
        val xy=FloatArray(points*2){data.readFloat()}
        val sy=Math.PI*6371008.8/180.0
        val sx=sy*cos(Math.toRadians(47.47))
        fun near(arc:Int,incoming:Boolean):Geo{
            val last=(arc and 1==0)==incoming
            val i=if(last)offset[arc/2+1]-2 else offset[arc/2]
            return Geo(47.47+(xy[2*i+1].toDouble()+xy[2*i+3])*.5/sy,
                       -.555+(xy[2*i].toDouble()+xy[2*i+2])*.5/sx)
        }
        repeat(rules){
            val mask=data.readUnsignedByte()
            val chain=IntArray(data.readUnsignedByte()){data.readInt()}
            for((bit,mode) in listOf(2 to Mode.BIKE,4 to Mode.CAR))if(mask and bit!=0){
                compare(near(chain.first(),true),near(chain.last(),false),mode)
                attempts++
            }
        }
    }
    check(attempts>=rules && reference.recherchesNatives==0)
    println("$rules chaînes de restriction, $attempts requêtes de proximité")
    println("$requests comparaisons, $matched trajets identiques, ${engine.recherchesNatives} calculs natifs, $gps projections GPS identiques")
}
