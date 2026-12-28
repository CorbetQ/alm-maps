package fr.angersloire.carte

import java.io.DataInputStream
import java.io.InputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.time.*
import java.time.format.DateTimeFormatter
import java.util.zip.GZIPInputStream
import java.util.concurrent.atomic.AtomicInteger
import kotlin.math.abs

internal data class Course(val ligne:String,val id:String){
    val tram get()=ligne in listOf("A","B","C")
    val numero get()=ligne.trimStart('0').ifEmpty{ligne}
}
internal data class Vehicule(val numero:String,val course:Course,val point:Geo,val heure:Long,val arret:String,val aQuai:Boolean){
    val titre get()=(if(course.tram)"Tram " else "Bus ")+course.numero+" · n° "+numero
}
internal data class Passage(val code:String,val ordre:Int,val prevu:Long)
internal data class Arrivees(val edition:Long,val courses:Map<Course,List<Passage>>)
internal data class Quai(val nom:String,val point:Geo)
internal fun fraisIrigo(stamp:Long,now:Long)=stamp>0 && stamp in now-90..now+30

/** Petit décodeur borné du format public GTFS Realtime. Les messages inconnus restent opaques. */
internal object DirectIrigo {
    private val charge by lazy { runCatching { System.loadLibrary("services") }.isSuccess }
    private val compteur = AtomicInteger()
    internal val lecturesNatives get() = compteur.get()
    private external fun extraire(data: ByteArray, now: Long, tag: Int): IntArray?

    // Les indices pointent dans le flux de cet appel. Le décodage de texte
    // suit exactement les règles UTF-8 d'Android, y compris les contrôles.
    private fun texte(data: ByteArray, ref: Int): String =
        String(data, ref ushr 8, ref and 255, Charsets.UTF_8).filter { !it.isISOControl() }

    private fun lire(data: ByteArray, now: Long, tag: Int): IntArray? {
        require(data.size in 1..1_048_576)
        if (!charge) return null
        val packet = try { extraire(data, now, tag) } catch (_: LinkageError) { null } ?: return null
        compteur.incrementAndGet()
        require(packet.isNotEmpty()) { "Flux GTFS-RT invalide ou périmé" }
        return packet
    }

    fun positions(data: ByteArray, now: Long): List<Vehicule> {
        val p = lire(data, now, 4) ?: return positionsKotlin(data, now)
        val out = LinkedHashMap<String, Vehicule>()
        for (i in 1 until p.size step 8) {
            val line = texte(data, p[i])
            val trip = texte(data, p[i+1])
            val id = texte(data, p[i+2])
            val time = now + p[i+4]
            if (id.isBlank() || line.isBlank() || trip.isBlank() || (out[id]?.heure ?: 0L) >= time) continue
            val point = Geo(Float.fromBits(p[i+5]).toDouble(), Float.fromBits(p[i+6]).toDouble())
            out[id] = Vehicule(id, Course(line, trip), point, time, texte(data, p[i+3]), p[i+7] != 0)
        }
        return out.values.toList()
    }

    fun passages(data: ByteArray, now: Long): Arrivees {
        val p = lire(data, now, 3) ?: return passagesKotlin(data, now)
        val out = LinkedHashMap<Course, List<Passage>>()
        var i = 1
        while (i < p.size) {
            val line = texte(data, p[i++])
            val trip = texte(data, p[i++])
            val rows = ArrayList<Passage>()
            repeat(p[i++]) {
                val code = texte(data, p[i++])
                val order = p[i++]
                val time = now + p[i++]
                if (code.isNotBlank()) rows.add(Passage(code, order, time))
            }
            if (line.isNotBlank() && trip.isNotBlank() && rows.isNotEmpty()) out[Course(line, trip)] = rows
        }
        return Arrivees(now + p[0], out)
    }

    private class Field(val id:Int,val n:Long=0,val data:ByteBuffer?=null)
    private fun ByteBuffer.varint():Long{
        var v=0L
        for(i in 0..9){
            val next=get().toInt() and 255
            require(i<9||next<=1)
            v=v or ((next and 127).toLong() shl (i*7))
            if(next<128)return v
        }
        error("Entier GTFS-RT invalide")
    }
    private fun fields(src:ByteBuffer?):List<Field>{
        val out=ArrayList<Field>()
        val b=src?.duplicate()?.order(ByteOrder.LITTLE_ENDIAN)?:return emptyList()
        while(b.hasRemaining()){
            val key=b.varint()
            require(key in 8..0xffffffffL&&out.size<8192)
            val id=(key ushr 3).toInt()
            when((key and 7).toInt()){
                0->out.add(Field(id,b.varint()))
                1->b.long
                2->{
                    val n=b.varint()
                    require(n in 0..b.remaining().toLong())
                    val sub=b.slice()
                    sub.limit(n.toInt())
                    out.add(Field(id,data=sub))
                    b.position(b.position()+n.toInt())
                }
                5->out.add(Field(id,b.int.toLong()))
                else->error("Champ GTFS-RT non pris en charge")
            }
        }
        return out
    }
    private fun List<Field>.block(id:Int)=fields(firstOrNull{it.id==id}?.data)
    private fun List<Field>.n(id:Int)=firstOrNull{it.id==id}?.n?:0L
    private fun List<Field>.str(id:Int):String{
        val value=firstOrNull{it.id==id}?.data?:return ""
        if(value.remaining()>128)return ""
        return Charsets.UTF_8.decode(value.duplicate()).toString().filter{!it.isISOControl()}
    }
    private fun List<Field>.course():Course?{
        val trip=block(1)
        if(trip.n(4) !in 0L..1L)return null // courses supprimées ou annulées exclues
        return Course(trip.str(5),trip.str(1)).takeIf{it.id.isNotBlank()&&it.ligne.isNotBlank()}
    }
    private fun feed(data:ByteArray,now:Long,tag:Int,use:(List<Field>)->Unit):Long{
        require(data.size in 1..1_048_576)
        val rows=fields(ByteBuffer.wrap(data))
        val head=rows.block(1)
        val stamp=head.n(3)
        require(head.n(2)==0L&&fraisIrigo(stamp,now))
        for(field in rows)if(field.id==2){
            val entity=fields(field.data)
            if(entity.n(2)==0L)use(entity.block(tag))
        }
        return stamp
    }
    internal fun positionsKotlin(data:ByteArray,now:Long):List<Vehicule>{
        val out=mutableMapOf<String,Vehicule>()
        feed(data,now,4){row->
            val course=row.course()?:return@feed
            val t=row.n(5)
            val id=row.block(8).str(1)
            if(id.isBlank()||!fraisIrigo(t,now)||(out[id]?.heure?:0)>=t)return@feed
            val p=row.block(2)
            val pt=Geo(Float.fromBits(p.n(1).toInt()).toDouble(),Float.fromBits(p.n(2).toInt()).toDouble())
            if(pt.inRegion())out[id]=Vehicule(id,course,pt,t,row.str(7),row.n(4)==1L)
        }
        return out.values.toList()
    }
    internal fun passagesKotlin(data:ByteArray,now:Long):Arrivees{
        val out=mutableMapOf<Course,List<Passage>>()
        val stamp=feed(data,now,3){row->
            val course=row.course()?:return@feed
            if(row.n(4)!=0L&&!fraisIrigo(row.n(4),now))return@feed
            val list=row.mapNotNull{field->
                if(field.id!=2)return@mapNotNull null
                val at=fields(field.data)
                if(at.n(5)!=0L)return@mapNotNull null // arrêt sauté ou information manquante
                val code=at.str(4)
                val t=at.block(2).n(2).takeIf{it!=0L}?:at.block(3).n(2)
                if(code.isBlank()||t !in now-30..now+6*3600)return@mapNotNull null
                Passage(code,at.n(1).toInt(),t)
            }.sortedBy{it.prevu}
            if(list.isNotEmpty())out[course]=list
        }
        return Arrivees(stamp,out)
    }
}

/** Annexe du GTFS pour joindre les identifiants, jamais la seule proximité spatiale. */
internal class RepertoireIrigo(source:InputStream){
    private class Service(val sens:String,val heures:IntArray)
    val arrets=mutableMapOf<String,Quai>()
    private val codes=ArrayList<String>()
    private val services=mutableMapOf<Course,Service>()
    private val debut:LocalDate
    private val fin:LocalDate
    init{
        DataInputStream(GZIPInputStream(source).buffered()).use{input->
            fun text()=ByteArray(input.readUnsignedShort()).also{input.readFully(it)}.toString(Charsets.UTF_8)
            debut=LocalDate.parse(text(),DateTimeFormatter.BASIC_ISO_DATE)
            fin=LocalDate.parse(text(),DateTimeFormatter.BASIC_ISO_DATE)
            repeat(input.readUnsignedShort()){
                val code=text()
                codes.add(code)
                arrets[code]=Quai(text(),Geo(input.readInt()/1e6,input.readInt()/1e6))
            }
            repeat(input.readUnsignedShort()){
                val id=text()
                val course=Course(text(),id)
                val sens=text()
                val tab=IntArray(input.readUnsignedShort()*3){if(it%3==2)input.readInt() else input.readUnsignedShort()}
                services[course]=Service(sens,tab)
            }
            check(input.read()==-1)
        }
    }
    fun sens(c:Course)=services[c]?.sens.orEmpty()
    fun decalage(c:Course,p:Passage):Int?{
        val data=services[c]?.heures?:return null
        val day=Instant.ofEpochSecond(p.prevu).atZone(ZoneId.of("Europe/Paris"))
        if(day.toLocalDate() !in debut..fin)return null
        // Une seule occurrence ou un numéro de séquence exact, pour les lignes en boucle.
        var found=-1
        for(i in data.indices step 3)if(codes[data[i+1]]==p.code){
            if(data[i]==p.ordre){found=data[i+2];break}
            found=if(found == -1)data[i+2] else -2
        }
        if(found<0)return null
        val diff=day.toLocalTime().toSecondOfDay()-found
        return listOf(diff,diff+86400,diff-86400).minBy{abs(it)}.takeIf{abs(it)<=7200}
    }
}
