package fr.angersloire.carte

import org.json.JSONObject
import org.junit.Test
import org.junit.Assert.*

class ConfluencesTest {
    private val current="""{"current":{"time":1700000000,"temperature_2m":9.2,"weather_code":61,
        "precipitation":1.1,"wind_speed_10m":11.8,"cloud_cover":90}}"""
    @Test fun tempsEtHeureLocale(){
        val w=weatherAt("Angers",current,1700000010)
        assertEquals("Pluie",w.label)
        assertEquals("23:13",localHour(w.stamp))
        assertEquals("Neige",w.copy(code=85).label)
        assertEquals("Orage",w.copy(code=99).label)
    }
    @Test fun cacheEtDateInvalides(){
        for(age in listOf(-901L,5401L,10000L))assertThrows(IllegalArgumentException::class.java){
            weatherAt("Angers",current,1700000000+age)
        }
        assertThrows(IllegalArgumentException::class.java){weatherAt("Angers",current.replace(":90}",":190}"),1700000020)}
    }
    @Test fun requeteCommunale(){
        val url=weatherUrl(Geo(47.47,-.55))
        assertTrue(url.startsWith("https://api.open-meteo.com/v1/forecast?latitude=47.47&longitude=-0.55"))
        assertThrows(IllegalArgumentException::class.java){weatherUrl(Geo(0.0,0.0))}
    }
    @Test fun positionSansVitesse(){
        val car=parseCars(JSONObject("""{"trains":[{"id":"2010","line":"B","model":"Citadis","status":"live","timestamp":1700000000,"speed":null}]}""")).single()
        assertTrue("Relevé" in car.details)
        assertFalse("km/h" in car.details)
        assertFalse("Simulation" in car.details)
    }
    @Test fun vitesseSimulee(){
        val car=parseCars(JSONObject("""{"trains":[{"id":"1001","line":"A","model":"Citadis","status":"service","speed":14.8,"limit":15}]}""")).single()
        assertEquals(15,car.speed)
        assertTrue("Simulation" in car.details)
        assertTrue("Limite 15" in car.details)
    }
    @Test fun arretDirectEtRecherche(){
        val cars=parseCars(JSONObject("""{"trains":[
            {"id":"2012","line":"A","destination":"Avrillé-Ardenne","status":"live","stop":"Foch-Maison Bleue","timestamp":1700000000},
            {"id":"1004","line":"B","destination":"Belle-Beille Campus","status":"service","nextStop":"Molière"},
            {"id":"1008","line":"B","destination":"Monplaisir","status":"service","nextStop":"Patton"}]}"""))
        assertEquals("Ligne A · 2012 → Avrillé-Ardenne",cars.first().heading)
        assertEquals("À quai · Foch-Maison Bleue",cars.first().station)
        assertEquals("Prochain arrêt · Molière",cars[1].station)
        assertEquals("2012",filtreRames(cars,"","AVRILLE",null).single().id)
        assertEquals("2012",filtreRames(cars,"A","Foch Maison",null).single().id)
        assertEquals("1004",filtreRames(cars,"B","moliere",null).single().id)
        assertEquals("1008",filtreRames(cars,"","1008",null).single().id)
        assertTrue(filtreRames(cars,"C","1008",null).isEmpty())
        assertEquals("1008",filtreRames(cars,"B","","1008").first().id)
    }
}
