package fr.angersloire.carte

import java.io.DataInputStream
import java.io.File
import java.lang.management.ManagementFactory
import java.util.zip.GZIPInputStream
import kotlin.random.Random

private fun compare(bytes:ByteArray,label:String):Pair<Int,Int> {
    val reference=decodeTileJvm(bytes)
    val actual=decodeTile(bytes)
    check(TuileNative.disponible) { "Décodage natif non activé" }
    check(reference.size==actual.size) { "$label objets ${reference.size} != ${actual.size}" }
    var points=0
    for (i in reference.indices) {
        val x=reference[i]
        val y=actual[i]
        check(x.layer==y.layer && x.name==y.name && x.kind==y.kind &&
                x.height.toRawBits()==y.height.toRawBits() && x.bridge==y.bridge &&
                x.tunnel==y.tunnel && x.parts.size==y.parts.size) {
            "$label #$i ${x.copy(parts=emptyList())} != ${y.copy(parts=emptyList())}"
        }
        x.parts.forEachIndexed {j,part->
            check(part.contentEquals(y.parts[j])) { "$label #$i partie $j" }
            points+=part.size/2
        }
    }
    return reference.size to points
}

fun main(args:Array<String>) {
    var count=0
    var features=0
    var points=0
    val bench=mutableListOf<ByteArray>()
    DataInputStream(File(args.single()).inputStream().buffered()).use { f->
        while (true) {
            val n=f.readInt()
            if(n==0)break
            val data=ByteArray(n)
            f.readFully(data)
            val (objects,vertices)=compare(data,"tuile $count")
            features+=objects
            points+=vertices
            if (count%7==0) {
                val raw=GZIPInputStream(data.inputStream()).readBytes()
                compare(raw,"non compressée $count")
                compare(data.copyOf(data.size-3),"gzip tronqué $count")
                compare(raw.copyOf(raw.size/2),"MVT tronqué $count")
            }
            if(count%3==2)bench.add(data)
            count++
        }
    }
    val sample=byteArrayOf(26,14,10,1,65,18,9,24,1,34,5,17,1,4,2,3)
    check(compare(sample,"deux points avec débord")==1 to 2)
    for (i in sample.indices) for (value in listOf(0,7,10,127,128,255)) {
        compare(sample.copyOf().also{it[i]=value.toByte()},"variation $i valeur $value")
    }
    val rand=Random(311)
    repeat(200){compare(rand.nextBytes(2+rand.nextInt(220)),"bruit $it")}
    println("Parité stricte pour $count tuiles, $features objets, $points sommets")
    val clock=ManagementFactory.getThreadMXBean()
    fun time(native:Boolean):Double {
        val start=clock.currentThreadCpuTime
        var checkSum=0
        for(bytes in bench) checkSum+=(if(native)decodeTile(bytes) else decodeTileJvm(bytes)).size
        check(checkSum>0)
        return (clock.currentThreadCpuTime-start)/1e6
    }
    time(false)
    time(true)
    val classic=mutableListOf<Double>()
    val cpp=mutableListOf<Double>()
    repeat(5) {
        if(it%2==0){classic.add(time(false));cpp.add(time(true))}
        else{cpp.add(time(true));classic.add(time(false))}
    }
    println("Médiane CPU en ms, 5 passages sur ${bench.size} tuiles. JVM ${classic.sorted()[2]} · C++ ${cpp.sorted()[2]}")
}
