package fr.angersloire.carte

import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.*
import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.Test

/** Projection JNI réelle, sans contexte Android et sans connexion au réseau. */
class ChronoIndexTest {
    @Before fun init() { assumeTrue(java.lang.Boolean.getBoolean("alm.services")) }

    private fun direct(size:Int) = ByteBuffer.allocateDirect(size).order(ByteOrder.LITTLE_ENDIAN)

    private fun projeter(index:ByteBuffer, sortie:ByteBuffer, cam:Chambre, gauche:Int, droite:Int):Int {
        val s=cam.echelle(1.0)
        return ChronoNative.projeter(index,sortie,cam.centre.x,cam.centre.y,
            s*cos(cam.angle),s*sin(cam.angle),cam.pente,cam.hauteur(1.0),2048,2048,gauche,droite)
    }

    @Test fun atlasEntierEtMasquesDesDeuxVues() {
        val contenu=File("src/main/assets/chrono/bati.bin").readBytes()
        val index=checkNotNull(ChronoNative.indexer(direct(contenu.size).put(contenu)))
        // À ce niveau l'intégralité des 29 communes tient dans le cadre.
        val cam=Chambre(centre,niveau=10.0,volumes=true)
        val sortie=direct(16*1024*1024).order(ByteOrder.nativeOrder())
        val data=sortie.asFloatBuffer()
        val attendus=mapOf(1900 to 19140,1950 to 27134,1965 to 34623,1980 to 52433,
            2000 to 74363,2010 to 83973,0 to 151170)
        for ((gauche,droite) in listOf(1900 to 1900,1950 to 1965,1980 to 1950,
            2000 to 2010,2010 to 2000,1900 to 0,0 to 1965)) {
            val taille=projeter(index,sortie,cam,gauche,droite)
            assertTrue(taille in 1..data.capacity())
            var i=0
            var total=0
            var nGauche=0
            var nDroite=0
            var sansDate=0
            var sansHauteur=0
            var interieur=0
            var sommets=0
            var precedent=Float.NEGATIVE_INFINITY
            while (i<taille) {
                val suivant=i+data[i].toInt()
                val debut=data[i+1].toInt()
                val fin=data[i+2].toInt()
                val hauteur=data[i+3]
                val anneaux=data[i+4].toInt()
                assertTrue(suivant in i+12..taille)
                assertTrue(hauteur in 0f..52.51f)
                assertTrue(anneaux in 1..15)
                assertTrue(debut in 0..fin && fin<=2026)
                if (fin==0) sansDate++
                if (hauteur==0f) sansHauteur++
                interieur+=anneaux-1
                val visibleG=gauche==0 || fin in 1..gauche
                val visibleD=droite==0 || fin in 1..droite
                assertTrue(visibleG || visibleD)
                if (visibleG) nGauche++
                if (visibleD) nDroite++
                total++
                i+=5
                var profondeur=Float.NEGATIVE_INFINITY
                repeat(anneaux) {
                    val n=data[i++].toInt()
                    assertTrue(n in 3..206 && i+2*n<=suivant)
                    sommets+=n
                    repeat(n) {
                        val x=data[i++]
                        val y=data[i++]
                        assertTrue(x in 0f..2048f && y in 0f..2048f)
                        profondeur=max(profondeur,y)
                    }
                }
                // Sans rotation, l'ordre de dessin est celui du point le plus bas.
                assertTrue(profondeur+.002f>=precedent)
                precedent=profondeur
                assertEquals(suivant,i)
            }
            assertEquals(taille,i)
            assertEquals(attendus.getValue(gauche),nGauche)
            assertEquals(attendus.getValue(droite),nDroite)
            assertEquals(max(nGauche,nDroite),total)
            if (gauche==0 || droite==0) {
                assertEquals(52687,sansDate)
                assertEquals(4419,sansHauteur)
                assertEquals(355,interieur)
                assertEquals(1172825,sommets)
            } else assertEquals(0,sansDate)
        }
    }

    private fun triangle():ByteBuffer = direct(42).apply {
        put("ALM1".toByteArray())
        putInt(1)
        putShort(0);putShort(1947);putShort(113);putShort(1);putShort(3)
        for ((lon,lat) in listOf(-5597000 to 474709100,-5596000 to 474709100,-5597000 to 474710100)) {
            putInt(lon);putInt(lat)
        }
    }

    @Test fun periodeOuverteRotationEtFiltrageSpatial() {
        val index=checkNotNull(ChronoNative.indexer(triangle()))
        val sortie=direct(12*4).order(ByteOrder.nativeOrder())
        val data=sortie.asFloatBuffer()
        val cam=Chambre(centre,niveau=19.0,angle=.73,volumes=true)
        assertEquals(0,projeter(index,sortie,cam,1900,1946))
        assertEquals(12,projeter(index,sortie,cam,1900,1947))
        assertEquals(1947f,data[2],0f)
        assertEquals(11.3f,data[3],.0001f)
        for ((i,p) in listOf(centre,Geo(centre.lat,-.5596),Geo(47.47101,centre.lon)).withIndex()) {
            val xy=cam.versEcran(p.projeterAncien(),1.0)
            assertEquals(1024+xy.x,data[6+i*2].toDouble(),.02)
            assertEquals(1024+xy.y,data[7+i*2].toDouble(),.02)
        }
        assertEquals(0,projeter(index,sortie,cam.copy(cible=Geo(47.6,-.4)),0,0))
    }

    @Test fun refuseLesTamponsInvalides() {
        assertNull(ChronoNative.indexer(ByteBuffer.allocate(42)))
        assertNull(ChronoNative.indexer(direct(7)))
        assertNull(ChronoNative.indexer(triangle().putInt(0,0)))
        assertNull(ChronoNative.indexer(triangle().putInt(4,2)))
        assertNull(ChronoNative.indexer(triangle().putShort(8,1950)))
        assertNull(ChronoNative.indexer(triangle().putShort(14,0)))
        assertNull(ChronoNative.indexer(triangle().putShort(16,2)))
        assertNull(ChronoNative.indexer(triangle().putInt(18,900000000)))
        val index=checkNotNull(ChronoNative.indexer(triangle()))
        val cam=Chambre(centre)
        assertEquals(-1,projeter(direct(12),direct(48),cam,0,0))
        assertEquals(-1,projeter(index,direct(0),cam,0,0))
        assertEquals(-1,projeter(index,ByteBuffer.allocate(48),cam,0,0))
        assertEquals(-1,projeter(index,direct(48),cam.copy(angle=Double.NaN),0,0))
        val court=direct(44).putInt(0,12345)
        assertEquals(-2,projeter(index,court,cam,0,0))
        assertEquals(12345,court.getInt(0))
    }
}
