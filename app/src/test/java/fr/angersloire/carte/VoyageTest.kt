package fr.angersloire.carte

import java.io.File
import kotlin.math.*
import org.junit.Assert.*
import org.junit.Test
import org.json.JSONArray

class VoyageTest {
    @Test fun ancrageDuGestePartage(){
        for(v in listOf(false,true))for(angle in listOf(0.0,1.3,-1.7))for(z in listOf(11.0,16.0,20.0)){
            val c=Chambre(centre,z,angle,v)
            val origine=c.versPlan(70.0,-117.0,2.4)
            for(zoom in listOf(.75,1.0,2.0)){
                val n=c.geste(70.0,-117.0,12.0,39.0,zoom,.41,2.4)
                val p=n.versEcran(origine,2.4)
                assertEquals(82.0,p.x,1e-5);assertEquals(-78.0,p.y,1e-5)
                assertTrue(n.niveau in 11.0..20.0)
            }
            assertEquals(c,c.geste(0.0,0.0,0.0,0.0,Double.NaN,0.0,2.0))
        }
    }

    @Test fun toutesLesPaires(){
        for(a in series)for(b in series)if(a!=b){
            val p=PaireTemps(a.an,b.an,true)
            assertEquals(p,p.inverser().inverser())
            assertEquals(p.inverser(),p.changer(b.an,false))
            assertEquals(p.inverser(),p.changer(a.an,true))
            assertTrue(p.visible(a.an)&&p.visible(b.an))
            assertFalse(p.copy(comparer=false).visible(b.an))
        }
    }

    @Test fun tuilesAuxQuatreCoins(){
        for(e in series)for(v in listOf(false,true))for(z in listOf(11.0,14.4,18.0,20.0)){
            val cam=Chambre(centre,z,.84,v)
            val liste=cam.tuiles(e,1080,2170,2.625)
            val niveau=liste.first().z
            val cote=coteTuile(niveau)
            assertTrue(liste.size<=54)
            assertTrue(niveau in e.minZoom..e.maxZoom)
            for(x in listOf(-540.0,540.0))for(y in listOf(-1085.0,1085.0)){
                val p=cam.versPlan(x,y,2.625)
                assertTrue(CleAncienne(e.an,niveau,(p.x/cote).toInt(),(p.y/cote).toInt()) in liste)
            }
        }
    }

    private fun document(nom:String)=File("src/main/assets/chrono/$nom.json").readText()
    @Test fun notices(){
        val docs=JSONArray(document("reperes"))
        assertEquals(56,docs.length())
        repeat(docs.length()){i->
            val r=docs.getJSONObject(i)
            val lien = java.net.URI(r.getString("url"))
            assertEquals("https",lien.scheme)
            assertTrue(lien.host in setOf("archives.angers.fr","musee-numerique.com","www.anciens-aerodromes.com","data.geopf.fr","remonterletemps.ign.fr"))
            assertTrue(Geo(r.getDouble("lat"),r.getDouble("lon")).inRegion())
            assertTrue(series.any{it.an in r.getInt("debut")..r.getInt("fin")})
        }
    }

    @Test fun disparitionDesMaquettes(){
        val docs=JSONArray(document("reperes"))
        assertEquals(23,Edifice.entries.size)
        for(e in Edifice.entries){
            val r=(0 until docs.length()).map{docs.getJSONObject(it)}.single{it.getString("nom")==e.lieu}
            assertEquals(e.centre,Geo(r.getDouble("lat"),r.getDouble("lon")))
            assertEquals(e.debut,r.getInt("debut"));assertEquals(e.fin,r.getInt("fin"))
            assertTrue(e.existe(e.annee))
            assertTrue(series.any{it.an==e.annee})
            assertFalse(e.existe(0))
            for(g in series)for(d in series)if(g!=d){
                val visite=e.epoque(PaireTemps(g.an,d.an,true))
                assertTrue(e.existe(visite))
                val ouvert=e.visite(PaireTemps(g.an,d.an,true))
                assertEquals(visite,ouvert.gauche)
                assertEquals(e.apres!=null,ouvert.comparer)
                assertNotEquals(ouvert.gauche,ouvert.droite)
                if(ouvert.comparer){
                    assertTrue(ouvert.droite>e.fin)
                    assertTrue(series.any{it.an==ouvert.droite})
                }
                if(e.existe(g.an))assertEquals(g.an,visite)
                else if(e.existe(d.an))assertEquals(d.an,visite)
            }
        }
        assertFalse(Edifice.BLITZ.existe(1900))
        assertTrue(Edifice.MOLL.existe(1900))
        assertTrue(Edifice.FILATURE.existe(1965))
        assertFalse(Edifice.FILATURE.existe(1980))
        assertTrue(Edifice.PISTE.existe(2000))
        assertFalse(Edifice.AVRILLE.existe(2010))
        assertTrue(Edifice.MONTHIBERT7.existe(2010))
        assertEquals(1980,Edifice.AVRILLE.epoque(PaireTemps(1900,1950,false)))
    }

    @Test fun huitLignesEtDeuxBranches(){
        val t=lireTram1900(document("tram1900"))
        assertEquals(9,t.size)
        val lignes=t.associateBy{it.id}
        assertEquals(setOf("I","I bis","II","III","IV","V","VI","T","É"),lignes.keys)
        val place=Geo(47.471181,-.551815).projeterAncien()
        // En 1900 deux terminus distincts de part et d'autre de la place.
        val tiroir=lignes.getValue("IV").points.first()
        val triangle=lignes.getValue("VI").points.first()
        assertEquals(tiroir,lignes.getValue("V").points.first())
        assertTrue(distance(tiroir.geo(),triangle.geo()) in 42.0..69.0)
        for(id in listOf("VI","T","É")){
            val l=lignes.getValue(id)
            assertEquals(triangle,l.points.first())
            assertEquals(2,l.aiguilles.size)
            assertTrue(l.aiguilles.first().first() in l.points)
        }
        for(id in listOf("I","I bis")){
            val ecart=lignes.getValue(id).points.minOf{distance(it.geo(),place.geo())}
            assertTrue(ecart in 18.0..55.0)
        }
        fun p(id:String)=lignes.getValue(id).points
        assertEquals(p("I").first(),p("I bis").first())
        assertNotEquals(p("I").last(),p("I bis").last())
        assertEquals(p("I bis").last(),p("II").last())
        assertEquals(p("II").first(),p("III").first())
        for(l in t){
            assertTrue(l.nom.contains(" – ")&&l.via.isNotBlank())
            assertEquals(l.points.first(),l.voiture(0.0).first)
            for((a,b) in l.points.zipWithNext())assertTrue(distance(a.geo(),b.geo()) in .01..1200.0)
            for(i in 0..100){
                val (position,direction)=l.voiture(13.71*i)
                assertTrue(position.geo().inRegion()&&direction.isFinite())
            }
        }
        for(choix in listOf(t)+t.map{listOf(it)}){
            val c=cadrer1900(choix,374.0,590.0)
            for(pt in choix.flatMap{it.points}){
                val q=c.versEcran(pt,1.0)
                assertTrue(abs(q.x)<187&&abs(q.y)<295)
            }
        }
    }
}
