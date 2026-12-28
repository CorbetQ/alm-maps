package fr.angersloire.carte

import java.time.Instant
import org.json.JSONObject
import org.json.JSONArray
import org.junit.Assert.*
import org.junit.Test

class LacTest {
    @Test fun editions(){
        val repo="CorbetQ/alm-maps"
        val names=listOf("ALC-Legere-3.0.0.apk","Angers-Loire-Carte-3.0.0.apk")
        val publication=JSONObject().put("tag_name","v3.0.0").put("draft",false).put("prerelease",false)
        val assets=JSONArray()
        for(name in names)assets.put(JSONObject().put("name",name).put("state","uploaded")
            .put("browser_download_url","https://github.com/$repo/releases/download/v3.0.0/$name").put("size",456789012))
        publication.put("assets",assets)
        assertTrue(Updater.parse(publication,repo,"2.9.0")!!.url.endsWith(names.last()))
        assertTrue(Updater.parse(publication,repo,"2.9.0",true)!!.url.endsWith(names.first()))
        assertNull(Updater.parse(publication,repo,"3.0.0",true))
    }
    @Test fun fermeture(){
        val t=Instant.parse("2026-12-28T15:00:00Z")
        val p=Place("t","Rue",centre,"Travaux",info="Circulation interdite")
        val e=Evenement(p,true,t,t.plusSeconds(60))
        assertTrue(e.barre(t))
        assertFalse(e.barre(t.plusSeconds(60)))
        assertFalse(e.barre(t.minusSeconds(1)))
        assertFalse(e.copy(chantier=false).barre(t))
        assertFalse(e.copy(lieu=p.copy(info="Circulation interdite sauf riverains")).barre(t))
        assertFalse(e.copy(lieu=p.copy(info="Circulation alternée")).barre(t))
    }
    @Test fun geoportail(){
        assertEquals(6,series.map{it.id}.distinct().size)
        for(e in series){
            val url=e.lien(15,16333,11462)
            assertTrue(url.endsWith("&TILEMATRIX=15&TILEROW=11462&TILECOL=16333"))
            assertTrue(url.startsWith("https://data.geopf.fr/wmts?"))
        }
        assertTrue(series[1].lien(15,16333,11462).contains("STYLE=BDORTHOHISTORIQUE&FORMAT=image/png"))
    }
}
