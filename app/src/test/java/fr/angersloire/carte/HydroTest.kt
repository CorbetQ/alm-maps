package fr.angersloire.carte

import java.io.File
import org.json.*
import org.junit.Assert.*
import org.junit.Test

class HydroTest{
    private val now=1_798_460_400_000L
    private val stationsFile=File("src/main/assets/atlas/crues/index.json")
    private fun series(input:String)=JSONObject("""{"CdStationHydro":"M612001010","GrdSerie":"H","ObssHydro":[$input]}""")
    private fun sample(mm:Int,t:Long=now)=Level(t,mm,null,emptyList())
    @Test fun echelleLocale(){
        val s=series("[1798460400000,-0.64],[1798456800000,-0.62],[1798460400001,null],[1798460400002,9999],[1798760400000,6]")
        val level=readGauge(s,"M612001010",now)!!
        assertEquals(-640,level.mm)
        assertEquals(-20,level.hour)
        assertEquals(25,level.curve.size)
        assertNull(level.curve.first())
        assertNull(readGauge(s,"M410191050",now))
        assertNull(readGauge(s.put("GrdSerie","Q"),"M612001010",now))
        assertNull(readGauge(series(""),"M612001010",now))
    }
    @Test fun uniteDuServiceDeSecours(){
        val data=JSONArray("""[
            {"code_station":"M410191050","grandeur_hydro":"H","date_obs":"2026-12-28T12:00:00Z","resultat_obs":827.0},
            {"code_station":"M612001010","grandeur_hydro":"H","date_obs":"2026-12-28T12:00:00Z","resultat_obs":-646.0},
            {"code_station":"L870001010","grandeur_hydro":"Q","date_obs":"2026-12-28T12:00:00Z","resultat_obs":7888.0}
        ]""")
        val h=hubLevels(data,now)
        assertEquals(2,h.size)
        assertEquals(827,h.getValue("M410191050").mm)
        assertEquals(-646,h.getValue("M612001010").mm)
        assertTrue(h.getValue("M612001010").hub)
    }
    @Test fun emprisesOfficielles(){
        val all=stages(JSONArray(stationsFile.readText()))
        assertEquals(23,all.size)
        assertTrue(flooded(all,emptyMap(),now).isEmpty())
        for(s in all){
            val values=s.limits.mapValues{sample(it.value)}
            assertEquals(s,flooded(all.reversed(),values,now).single())
            for(k in s.limits.keys){
                fun match(a:Level)=s in flooded(all,values+(k to a),now)
                val limit=s.limits.getValue(k)
                assertFalse(match(sample(limit-1)))
                assertFalse(match(sample(limit,now-31*MINUTE)))
                assertFalse(match(sample(limit,now-91*MINUTE)))
                assertFalse(match(sample(limit,now+3*MINUTE)))
                assertFalse(s in flooded(all,values-k,now))
            }
            assertTrue(flooded(all,values,now+91*MINUTE).isEmpty())
        }
        assertEquals(3,flooded(all,stations.mapValues{sample(8000)},now).size)
    }
}
