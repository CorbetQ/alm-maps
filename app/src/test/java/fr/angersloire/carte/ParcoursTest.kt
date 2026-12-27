package fr.angersloire.carte

import java.io.File
import java.time.ZonedDateTime
import kotlin.math.cos
import org.junit.Assert.*
import org.junit.Test

/**
 * Tests JVM sans accès Android ni réseau. Les coordonnées synthétiques sont
 * définies en mètres autour d'Angers. Les essais d'intégration relisent les
 * fichiers binaires du répertoire que l'APK embarque.
 */
class ParcoursTest {
    private companion object {
        val assets = File("src/main/assets")
        val routes by lazy { Routes(File(assets, "routes.bin").inputStream()) }
        val irigo by lazy { Irigo(File(assets, "irigo.bin").inputStream()) }
        val places by lazy { Places(File(assets, "lieux.bin").inputStream()) }
        val gare = Geo(47.46445, -.55685)
        val chateau = Geo(47.469986, -.559805)
        val t = ZonedDateTime.parse("2027-01-12T08:00:00+01:00[Europe/Paris]")
    }

    private fun pt(x: Double, y: Double): Geo {
        val lat = 47.471
        return Geo(lat + y / 111195.08, -.55 + x / (111195.08 * cos(Math.toRadians(lat))))
    }

    private fun fix(x: Number, y: Number, second: Int = 0, accuracy: Double = 4.0) =
        Fix(pt(x.toDouble(), y.toDouble()), accuracy, null, second * 1000L)

    private fun line() = Guidance(Journey(
        listOf(pt(0.0,0.0), pt(100.0,0.0), pt(100.0,100.0)), 200.0, 153,
        listOf(Step(0,"Départ"), Step(1,"À gauche"), Step(2,"Arrivée"))
    ))

    private fun Guidance.checkOut(f: Fix, mode: Mode) = needsReroute(f, locate(f), mode)

    @Test fun distanceEnMetresEstSymetrique() {
        val a = pt(0.0,0.0)
        val b = pt(300.0,400.0)
        assertEquals(500.0, distance(a,b), .01)
        assertEquals(distance(a,b), distance(b,a), 1e-8)
        assertEquals(0.0, distance(a,a), 0.0)
    }

    @Test fun latitudeLongitudeEtOrdreCartographique() {
        assertTrue(gare.inRegion())
        assertFalse(Geo(gare.lon,gare.lat).inRegion())
        assertEquals(listOf(gare.lon, gare.lat), gare.pair())
        assertFalse(Geo(47.46,Double.NaN).inRegion())
    }

    @Test fun projectionInterieureEtDistanceAuVirage() {
        val p = line().locate(fix(30,8))
        assertEquals(0,p.index)
        assertEquals(1,p.step)
        assertEquals(70.0,p.nextMeters,.02)
        assertEquals(170.0,p.remaining,.02)
        assertEquals(8.0,p.gap,.02)
        assertTrue(distance(p.snapped,pt(30.0,0.0)) < .01)
    }

    @Test fun projectionBorneeAvantDepartEtApresArrivee() {
        val before = line().locate(fix(-18,0))
        val after = line().locate(fix(100,114))
        assertEquals(18.0,before.gap,.01)
        assertEquals(200.0,before.remaining,.01)
        assertEquals(14.0,after.gap,.01)
        assertEquals(0.0,after.remaining,.01)
        assertEquals(0.0,after.nextMeters,.01)
        assertEquals(2,after.step)
    }

    @Test fun laConsigneChangeQuandOnPasseSurLaBrancheSuivante() {
        val g = line()
        assertEquals(1,g.locate(fix(84,0)).step)
        val second = g.locate(fix(99,12,1))
        assertEquals(1,second.index)
        assertEquals(2,second.step)
        assertEquals(88.0,second.remaining,.02)
        assertEquals(88.0,second.nextMeters,.02)
    }

    @Test fun laConsigneResteVisibleJusquaLaManoeuvre() {
        val g = line()
        assertEquals(1,g.locate(fix(96,0)).step)
        assertEquals(1,g.locate(fix(100,0,1)).step)
        assertEquals(2,g.locate(fix(100,5,2)).step)
    }

    @Test fun uneSuiteDeMesuresBruiteesResteSurLeTrottoir() {
        val g = line()
        for ((i,y) in listOf(3,-2,7,-6,1,0,9,-3).withIndex()) {
            val f = fix(5 + i * 10, y, i, 9.0)
            val p = g.locate(f)
            assertFalse(g.needsReroute(f,p,Mode.WALK))
            assertEquals(195.0 - i * 10,p.remaining,.06)
            assertEquals(0,p.index)
        }
    }

    @Test fun deuxChausseesParallelesNeFontPasSauterALaFinDuTrajet() {
        val g = Guidance(Journey(
            listOf(pt(0.0,0.0),pt(300.0,0.0),pt(300.0,10.0),pt(0.0,10.0)),
            610.0,100,listOf(Step(0,"Départ"),Step(3,"Fin"))))
        g.locate(fix(50,0))
        val p = g.locate(fix(57,8,1))
        assertEquals(0,p.index)
        assertEquals(553.0,p.remaining,.1)
        // Après un délai compatible avec le détour, le sens retour devient plausible.
        val q = g.locate(fix(57,10,90))
        assertEquals(2,q.index)
        assertEquals(57.0,q.remaining,.1)
    }

    @Test fun unSegmentDeLongueurNulleResteCalculable() {
        val a = pt(0.0,0.0)
        val g = Guidance(Journey(listOf(a,a,pt(40.0,0.0)),40.0,30,listOf(Step(2,"Fin"))))
        val p = g.locate(fix(10,3))
        assertEquals(30.0,p.remaining,.01)
        assertEquals(3.0,p.gap,.01)
    }

    @Test fun troisEcartsConsecutifsDeclenchentLeRecalculPieton() {
        val g = line()
        assertFalse(g.checkOut(fix(20,30,1), Mode.WALK))
        assertFalse(g.checkOut(fix(20,30,2), Mode.WALK))
        assertTrue(g.checkOut(fix(20,30,3), Mode.WALK))
    }

    @Test fun retourSurLeTraceInterromptLaSerieDecarts() {
        val g = line()
        for ((i,y) in listOf(30,30,2,30,30).withIndex())
            assertFalse(g.checkOut(fix(20,y,i),Mode.BIKE))
        assertTrue(g.checkOut(fix(20,30,5),Mode.BIKE))
    }

    @Test fun mauvaisSignalInterromptLaSerieDecarts() {
        val g = line()
        for ((i,precision) in listOf(3.0,3.0,60.0,3.0,3.0).withIndex())
            assertFalse(g.checkOut(fix(10,88,i,precision),Mode.WALK))
        assertTrue(g.checkOut(fix(10,88,5,3.0),Mode.WALK))
    }

    @Test fun rayonDePrecisionPrendLePasSurLeSeuilFixe() {
        val g = line()
        repeat(5) { assertFalse(g.checkOut(fix(10,39,it,28.0), Mode.BIKE)) }
    }

    @Test fun leSeuilVoitureEstPlusLargeQueLeSeuilPieton() {
        val g = line()
        repeat(4) { assertFalse(g.checkOut(fix(20,30,it), Mode.CAR)) }
        assertFalse(g.checkOut(fix(20,50,5),Mode.CAR))
        assertFalse(g.checkOut(fix(20,50,6),Mode.CAR))
        assertTrue(g.checkOut(fix(20,50,7),Mode.CAR))
    }

    @Test fun unePositionEloigneeDuTramNeRelancePasLeRoutageRoutier() {
        val g = line()
        repeat(6) { assertFalse(g.checkOut(fix(20,95,it),Mode.TRANSIT)) }
    }

    private fun checkPath(j: Journey): Journey {
        assertTrue(j.seconds > 0)
        assertTrue(j.points.size >= 2)
        assertTrue(j.points.all(Geo::inRegion))
        assertEquals(0,j.steps.first().at)
        assertEquals(j.points.lastIndex,j.steps.last().at)
        assertTrue(j.steps.all { it.instruction.isNotBlank() })
        assertTrue(j.steps.zipWithNext().all { it.first.at < it.second.at })
        val length = j.points.zipWithNext().sumOf { (a,b) -> distance(a,b) }
        assertTrue(length > 10)
        assertEquals(length,j.meters,.01)
        val start = Guidance(j).locate(Fix(j.points.first(),5.0,null,0L))
        assertEquals(length,start.remaining,.02)
        return j
    }

    private fun road(a: Geo, b: Geo, mode: Mode) = checkPath(checkNotNull(routes.route(a,b,mode)))

    private fun data() {
        org.junit.Assume.assumeTrue(File(assets, "irigo.bin").isFile)
    }

    @Test fun marcheDeSaintLaudAuChateauInclutDesPassagesPietons() {
        data()
        val j = road(gare,chateau,Mode.WALK)
        assertTrue(j.meters in 750.0..1400.0)
        assertTrue(j.steps.any { "Passage piéton" in it.instruction })
    }

    @Test fun leSensUniqueRueBoisnetAdmetLeVeloEnSensInverse() {
        data()
        val east = Geo(47.47433,-.55268)
        val west = Geo(47.47423,-.55319)
        assertTrue(road(east,west,Mode.CAR).meters in 35.0..46.0)
        assertTrue(road(west,east,Mode.CAR).meters > 200)
        assertTrue(road(west,east,Mode.BIKE).meters in 35.0..46.0)
    }

    @Test fun laRestrictionOsm2603326ImposeUnDetour() {
        data()
        val j = road(Geo(47.473837,-.57567),Geo(47.47386,-.575472),Mode.CAR)
        assertTrue(j.meters > 100)
    }

    @Test fun rattachementHorsTerritoireRefusePourChaqueProfil() {
        data()
        for (m in listOf(Mode.WALK, Mode.CAR, Mode.BIKE))
            assertNull(routes.route(gare,Geo(48.85,2.35),m))
    }

    @Test fun adresseNumeroteeTrouveePuisReutiliseeEnItineraire() {
        data()
        val address = places.search("10 place du Ralliement",gare).first()
        assertTrue(address.id.startsWith("a:"))
        assertEquals(address,places.byId(address.id))
        val j = road(gare,address.point,Mode.WALK)
        assertTrue(distance(j.points.last(),address.point) <= 35)
    }

    @Test fun proximitePuisCalculVersUnRestaurant() {
        data()
        val results = places.search("",gare,"Restaurants",5)
        assertEquals(5,results.size)
        assertTrue(results.all { it.category == "Restaurants" })
        assertTrue(results.zipWithNext().all { distance(gare,it.first.point)<=distance(gare,it.second.point) })
        road(chateau,results.first().point,Mode.BIKE)
    }

    @Test fun tramAUnJourDeSemaineEtDepartAffiche() {
        data()
        val ardenne = Geo(47.511525,-.596008)
        val roseraie = Geo(47.443867,-.554028)
        assertTrue(irigo.nextDepartures(ardenne,t).first().startsWith("08 h 06 · Tram A"))
        val j = checkPath(checkNotNull(irigo.route(ardenne,roseraie,t,routes)))
        assertTrue("24 arrêts" in j.steps.first().instruction)
        val nav = Guidance(j)
        // À quai, lire d’abord le départ et le terminus, puis la descente.
        assertEquals(0,nav.locate(Fix(ardenne,6.0,null,0L)).step)
        assertEquals(2840,j.seconds)
    }

    @Test fun busDepuisTrelaze() {
        data()
        val j = checkPath(checkNotNull(irigo.route(
            Geo(47.458759,-.474445), Geo(47.47019,-.5476), t, routes)))
        assertTrue("Bus 1 ·" in j.note)
    }

    @Test fun correspondanceAvecMarcheDeLiaison() {
        data()
        val j = checkPath(checkNotNull(irigo.route(
            Geo(47.477985,-.603422), Geo(47.496987,-.493407), t, routes)))
        assertTrue(" puis " in j.note)
        assertTrue(j.steps.any { it.instruction.contains("Marcher") })
    }

    @Test fun horairesHorsPeriodeExplicitementSignales() {
        data()
        val j = checkPath(checkNotNull(irigo.route(
            Geo(47.464465,-.555465), Geo(47.471129,-.551664), t.plusYears(3), routes)))
        assertTrue("Exemple hors période" in j.note)
    }
}
