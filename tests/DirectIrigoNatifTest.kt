package fr.angersloire.carte

import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder

private const val now=1_798_472_542L
private fun variable(x:Long):ByteArray = if (x in 0..127) byteArrayOf(x.toByte()) else
    byteArrayOf(((x and 127) or 128).toByte()) + variable(x ushr 7)
private fun num(k:Int,x:Long) = variable(k*8L) + variable(x)
private fun block(k:Int,x:ByteArray) = variable(k*8L+2) + variable(x.size.toLong()) + x
private fun str(k:Int,x:String) = block(k,x.toByteArray())
private fun real(k:Int,x:Float) = variable(k*8L+5) + ByteBuffer.allocate(4).order(ByteOrder.LITTLE_ENDIAN).putFloat(x).array()
private fun course(line:String,status:Long=0) = block(1,str(1,"6950337")+str(5,line)+num(4,status))
private fun header(age:Long=0) = block(1, str(1,"2.0")+num(3,now-age))
private fun tram(age:Long,lat:Float=47.46f,status:Long=0,line:String="A") = block(2,block(4,
    course(line,status)+block(2,real(1,lat)+real(2,-.55f))+num(5,now-age)+str(7,"ÉCOLE")+block(8,str(1,"901"))))
private fun stop(time:Long,id:String,status:Long=0) = block(2,
    num(1,3)+str(4,id)+block(3,num(2,now+time))+num(5,status))

fun main(args:Array<String>) {
    fun comparer(bytes:ByteArray,time:Long,positions:Boolean):Any? {
        val avant = DirectIrigo.lecturesNatives
        val k = runCatching { if (positions) DirectIrigo.positionsKotlin(bytes,time) else DirectIrigo.passagesKotlin(bytes,time) }
        val c = runCatching { if (positions) DirectIrigo.positions(bytes,time) else DirectIrigo.passages(bytes,time) }
        check(DirectIrigo.lecturesNatives == avant+1) { "JNI non appelé" }
        check(k.isSuccess == c.isSuccess && k.getOrNull() == c.getOrNull()) { "Écart GTFS-RT pour ${bytes.size} octets" }
        return c.getOrNull()
    }
    val rows = header()+tram(70)+tram(3)+tram(4)+tram(0,12f)+tram(0,status=3)+tram(0,line="")+tram(-31)
    val result = comparer(rows,now,true) as List<*>
    check((result.single() as Vehicule).heure == now-3)
    val times = header()+block(2,block(3,course("04")+stop(348,"Z")+stop(4,"A")+stop(33,"B",1)+stop(50000,"X")))
    val arrivals = comparer(times,now,false) as Arrivees
    check(arrivals.courses.values.single().map { it.code } == listOf("A","Z"))
    for (bytes in listOf(header(91),header(-31),byteArrayOf(10,127),header()+byteArrayOf(15),ByteArray(12){-1})) {
        check(comparer(bytes,now,true)==null)
    }
    for (n in rows.indices.drop(1)) comparer(rows.copyOf(n),now,true)
    for (n in times.indices.drop(1)) comparer(times.copyOf(n),now,false)
    println("GTFS-RT · ${DirectIrigo.lecturesNatives} contrôles JNI de parité")
    // Captures locales facultatives, associées à leur heure d'édition.
    for ((file,stamp) in args.toList().chunked(2)) {
        val bytes=File(file).readBytes()
        val reading=comparer(bytes,stamp.toLong(),file.contains("vehicle-positions"))
        println(when(reading) {
            is List<*> -> "${reading.size} véhicules"
            is Arrivees -> "${reading.courses.size} courses et ${reading.courses.values.sumOf { it.size }} passages"
            else -> error("Flux de contrôle rejeté")
        })
    }
}
