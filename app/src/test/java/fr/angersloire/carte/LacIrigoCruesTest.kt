package fr.angersloire.carte

import org.json.*
import org.junit.Assert.*
import org.junit.Test
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.time.ZonedDateTime

class LacIrigoCruesTest {
    private val now = 1798472542L
    private val assets = File("src/main/assets")
    private fun varint(n:Long):ByteArray = if(n<128)byteArrayOf(n.toByte())
        else byteArrayOf(((n and 127) or 128).toByte())+varint(n ushr 7)
    private fun integer(id:Int,n:Long)=varint(id*8L)+varint(n)
    private fun block(id:Int,b:ByteArray)=varint(id*8L+2)+varint(b.size.toLong())+b
    private fun string(id:Int,t:String)=block(id,t.toByteArray())
    private fun real(id:Int,v:Float)=varint(id*8L+5)+ByteBuffer.allocate(4).order(ByteOrder.LITTLE_ENDIAN).putFloat(v).array()
    private fun message(id:Int,b:ByteArray,age:Int=0)=block(1,string(1,"2.0")+integer(3,now-age))+block(2,block(id,b))
    private fun trip(line:String)=block(1,string(1,"6950337")+string(5,line))
    private fun vehicle(line:String,age:Int=0,lat:Float=47.47f)=trip(line)+
        block(2,real(1,lat)+real(2,-.55f))+integer(5,now-age)+string(7,"PAVILL-E")+block(8,string(1,"901"))
    @Test fun positionsFiltrees(){
        for(line in listOf("A","04")){
            val v=DirectIrigo.positions(message(4,vehicle(line)),now).single()
            assertEquals(line=="A",v.course.tram)
            assertEquals("901",v.numero)
        }
        assertTrue(DirectIrigo.positions(message(4,vehicle("04",91)),now).isEmpty())
        assertTrue(DirectIrigo.positions(message(4,vehicle("04",lat=12f)),now).isEmpty())
        assertTrue(runCatching{DirectIrigo.positions(message(4,vehicle("04"),91),now)}.isFailure)
        assertTrue(runCatching{DirectIrigo.positions(byteArrayOf(10,127),now)}.isFailure)
    }
    @Test fun arriveesEtArretsSautes(){
        val stop=integer(1,3)+string(4,"PAVILL-E")+block(2,integer(2,now+240))
        val data=message(3,trip("04")+block(2,stop)+block(2,stop+integer(5,1)))
        val course=Course("04","6950337")
        val times=DirectIrigo.passages(data,now)
        assertEquals(now,times.edition)
        assertEquals(Passage("PAVILL-E",3,now+240),times.courses.getValue(course).single())
        assertNull(times.courses[Course("A",course.id)])
    }
    @Test fun correspondanceGTFS(){
        val refs=assets.resolve("irigo-direct.bin").inputStream().use(::RepertoireIrigo)
        assertTrue(refs.arrets.size>1000)
        val c=Course("04","6950337")
        val p=Passage("PAVILL-E",3,1798472522)
        assertEquals(14,refs.decalage(c,p))
        assertNull(refs.decalage(c,p.copy(code="INCONNU")))
        assertNull(refs.decalage(c,p.copy(prevu=0)))
    }
    @Test fun transfertAuDepartDeLaGare(){
        val bus=assets.resolve("irigo.bin").inputStream().use(::Irigo)
        val routes=assets.resolve("routes.bin").inputStream().use{Routes(it)}
        val at=ZonedDateTime.parse("2027-01-12T08:00:00+01:00[Europe/Paris]")
        val point=Geo(47.4646,-.5570)
        val dep=bus.correspondances(point,at,routes)
        assertTrue(dep.isNotEmpty())
        assertTrue(dep.all{it.contains("à pied")||it.contains("sur place")})
        assertTrue(bus.correspondances(point,at.plusYears(5),routes).isEmpty())
    }
    @Test fun projectionHorodatee(){
        val ts=now*1000
        val s=JSONObject("""{"CdStationHydro":"L870001010","GrdSimul":"H","DtProdSimul":1798454036000,
            "Prevs":[[1798473600000,0.87,0.90,0.93],[1798491600000,0.89,0.80,0.91],[1798480000000,null,0.8,0.9]]}""")
        val f=lirePrevision(s,"L870001010",ts)!!
        assertEquals(Echeance(1798473600000,870,900,930),f.valeurs.single())
        assertTrue(f.valides(ts+3600000).isEmpty())
        assertNull(lirePrevision(s,"M410191050",ts))
        assertNull(lirePrevision(s.put("DtProdSimul",ts-37*3600000),"L870001010",ts))
        assertNull(lirePrevision(s.put("DtProdSimul",JSONArray()),"L870001010",ts))
    }
    @Test fun routesEtIlots(){
        val z=ZoneCrue(listOf(doubleArrayOf(0.0,0.0,10.0,0.0,10.0,10.0,0.0,10.0),
            doubleArrayOf(3.0,3.0,7.0,3.0,7.0,7.0,3.0,7.0)))
        assertTrue(z.contient(1.0,1.0))
        assertFalse(z.contient(5.0,5.0))
        assertTrue(z.traverse(-2.0,5.0,12.0,5.0))
        assertFalse(z.traverse(4.0,4.0,6.0,6.0))
        assertFalse(z.traverse(-3.0,5.0,-1.0,5.0))
    }
    @Test fun reperesHistoriquesEtPolygones(){
        val root=assets.resolve("atlas/crues")
        val scenarios=stages(JSONArray(root.resolve("index.json").readText()))
        episodes.forEach{e->assertEquals(e.hauteurs.keys,e.rapprochement(scenarios)?.limits?.keys)}
        scenarios.forEach{stage->assertTrue(root.resolve("${stage.id}.bin").inputStream().use(::lireZones).isNotEmpty())}
    }
}
