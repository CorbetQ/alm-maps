package fr.angersloire.carte

import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import java.io.File

class FavorisTest {
    @Test fun ralliementVersLaDoutre(){
        val assets=File("src/main/assets")
        val dir=File(assets,"lieux.bin").inputStream().use{ Places(it) }
        val s=File(assets,"favoris-100.json").readText()
        val table=AnciensFavoris(s,dir)
        val rows=JSONObject(s)
        assertEquals(364,rows.length())
        for(old in rows.keys()){
            val p=checkNotNull(table.get(old))
            val v=rows.getJSONArray(old)
            val delta=distance(p.point,Geo(v.getDouble(1),v.getDouble(2)))
            if(v.getString(3).isNotBlank()) {
                assertEquals(v.getString(3),p.id)
                assertTrue(delta<81.0)
            } else {
                assertEquals(old,p.id)
                assertEquals(0.0,delta,.1)
            }
            val migrated=table.migrate(setOf(old,"@47.4,-0.5"))
            assertEquals(setOf(p.id,"@47.4,-0.5"),migrated)
            assertEquals(migrated,table.migrate(migrated))
        }
    }
}
