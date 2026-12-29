package fr.angersloire.carte

import java.io.File
import org.junit.Assert.*
import org.junit.Test

class VisitesTempsTest{
    private val visites=lireVisites(File("src/main/assets/chrono/visites-temps.json").readText())
    @Test fun communes(){
        val sites=visites.filter{it.commune.isNotEmpty()}.groupBy{it.commune}
        assertEquals(29,sites.size)
        val dates=series.map{it.an}.filter{it!=0}
        assertEquals(7,dates.size)
        val temoins=sites.values.map{lieux->lieux.single{it.temoin.isNotEmpty()}}
        assertEquals(29,temoins.map{it.temoin}.distinct().size)
        for(v in temoins)for(an in dates)assertEquals(PaireTemps(an,0,true),v.copy(an=an).dates())
        assertTrue(sites.values.all{v->v.size>=3&&v.all{it.dates().comparer&&it.dates().droite==0}})
        assertTrue(visites.all{it.zoom in 11.0..20.0&&it.point.lat in 47.15..47.8&&it.point.lon in -1.05..-.09})
    }
    @Test fun lignes(){
        val axes=visites.filter{it.commune.isEmpty()}
        assertEquals(listOf(1900,1925,1950,1965,1980,2000,2010),axes.filter{it.titre.startsWith("Train")}.map{it.an}.distinct())
        assertEquals(series.map{it.an}.filter{it!=0}.toSet(),axes.filter{it.titre.startsWith("Gare")}.map{it.an}.toSet())
        assertTrue(axes.count{it.an==1925&&it.titre.startsWith("Gare")}>=10)
        val tram=lireTram1900(File("src/main/assets/chrono/tram1925.json").readText())
        assertEquals(setOf("I","IV","V","T","É"),tram.map{it.id}.toSet())
        assertEquals(tram.map{it.id}.toSet(),axes.filter{it.an==1925&&it.tram.isNotEmpty()}.map{it.tram}.toSet())
        assertTrue(axes.none{it.dates().comparer})
        val trams=axes.filter{it.titre.startsWith("Tramway")}
        assertEquals(setOf(1900,1925,2010),trams.map{it.an}.toSet())
        assertTrue(trams.all{if(it.an==1900||it.an==1925)it.tram.isNotEmpty() else "chantier" in it.titre})
    }
}
